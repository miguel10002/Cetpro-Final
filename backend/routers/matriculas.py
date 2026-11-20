from services.auth_service import require_roles
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from datetime import datetime
from typing import Optional, List
from decimal import Decimal

from database import get_db
from models.matricula import Matricula
from models.estudiante import Estudiante
from models.carrera import Carrera
from models.turno import Turno
from models.periodo import PeriodoAcademico
from models.costo import CostoConfig
from models.pago import PagoCaja
from schemas.matricula import MatriculaCreate, MatriculaUpdate, MatriculaOut
from services.matricula_service import (
    calcular_plazo,
    generar_codigo_matricula,
    generar_codigo_boucher,
    validar_dni_para_matricula,
    purgar_matriculas_vencidas_sin_pago
)

router = APIRouter(prefix="/api/matriculas", tags=["📝 Matrículas Oficiales"])

@router.post("/purgar-vencidas", dependencies=[Depends(require_roles('directorado'))])
def purgar_vencidas_endpoint(db: Session = Depends(get_db)):
    """
    Elimina automáticamente todas las matrículas con más de 5 días de antigüedad
    sin pago registrado (libera vacantes y DNIs de bromistas).
    """
    res = purgar_matriculas_vencidas_sin_pago(db)
    return {
        "status": "success",
        "mensaje": f"Se purgaron y eliminaron {res['purgadas_count']} matrículas vencidas sin pago.",
        "detalle": res
    }

@router.get("", response_model=List[MatriculaOut], dependencies=[Depends(require_roles('directorado', 'secretaria'))])
def listar_matriculas(
    carrera: Optional[str] = Query(None),
    turno: Optional[str] = Query(None),
    periodo: Optional[str] = Query(None),
    estado: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    db: Session = Depends(get_db)
):
    # Ejecutar purga automática antes de responder para mantener la base de datos limpia
    purgar_matriculas_vencidas_sin_pago(db)

    query = db.query(Matricula).join(Estudiante, Matricula.dni == Estudiante.dni)
    
    # Excluir los eliminados de la bandeja activa
    query = query.filter(Matricula.estado_estudiante != "ELIMINADO")

    if carrera and carrera != "all":
        query = query.filter(Matricula.carrera_nombre == carrera)
    if turno and turno != "all":
        query = query.filter(Matricula.turno == turno)
    if periodo and periodo != "all":
        query = query.filter(Matricula.periodo == periodo)
    if estado and estado != "all":
        query = query.filter(Matricula.estado == estado)

    if search:
        s = f"%{search.strip().lower()}%"
        query = query.filter(
            (Matricula.dni.like(s)) |
            (Matricula.id.like(s)) |
            (Estudiante.nombre_completo.like(s)) |
            (Matricula.carrera_nombre.like(s))
        )

    records = query.order_by(Matricula.created_at.desc()).all()

    # Mapear nombres completos del estudiante
    result = []
    for r in records:
        out = MatriculaOut.model_validate(r)
        if r.estudiante:
            out.nombres = r.estudiante.nombres
            out.apellido_paterno = r.estudiante.apellido_paterno
            out.apellido_materno = r.estudiante.apellido_materno
            out.nombre_completo = r.estudiante.nombre_completo
            out.telefono = r.estudiante.telefono
            out.email = r.estudiante.email
        result.append(out)
    return result

@router.get("/{id_o_dni}", dependencies=[Depends(require_roles('directorado', 'secretaria'))])
def obtener_matricula(id_o_dni: str, db: Session = Depends(get_db)):
    clean_val = id_o_dni.strip()
    
    # Buscar por código MAT o por DNI
    rec = db.query(Matricula).filter(
        (Matricula.id == clean_val) | (Matricula.dni == clean_val)
    ).filter(Matricula.estado_estudiante != "ELIMINADO").order_by(Matricula.created_at.desc()).first()

    if not rec:
        raise HTTPException(
            status_code=404,
            detail=f"No se encontró ninguna matrícula activa con el identificador '{clean_val}'."
        )

    out = MatriculaOut.model_validate(rec)
    if rec.estudiante:
        out.nombres = rec.estudiante.nombres
        out.apellido_paterno = rec.estudiante.apellido_paterno
        out.apellido_materno = rec.estudiante.apellido_materno
        out.nombre_completo = rec.estudiante.nombre_completo
        out.telefono = rec.estudiante.telefono
        out.email = rec.estudiante.email
    return out

@router.post("", response_model=MatriculaOut)
def registrar_matricula(data: MatriculaCreate, db: Session = Depends(get_db)):
    # No permitir que el registro público cree pagos ni estados de matrícula confirmados.
    if data.tipo == "PREMATRICULA" or data.modulo_numero != 1:
        raise HTTPException(status_code=403, detail="La prematrícula requiere validación administrativa de historial y deuda")
    # 1. Validar DNI único (bloqueo a retirados, liberación de eliminados)
    val = validar_dni_para_matricula(db, data.dni)
    if not val["valido"]:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=val["mensaje"])

    # 2. Validar que el turno esté activo en la configuración
    turno_obj = db.query(Turno).filter(Turno.nombre == data.turno).first()
    if turno_obj and not turno_obj.activo:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"El turno '{data.turno}' se encuentra desactivado en la configuración institucional."
        )

    # 3. Obtener carrera y módulo
    carrera_obj = None
    if data.carrera_id:
        carrera_obj = db.query(Carrera).filter(Carrera.id == data.carrera_id).first()
    if not carrera_obj:
        carrera_obj = db.query(Carrera).filter(Carrera.nombre == data.carrera_nombre).first()

    if not carrera_obj:
        # Fallback si no encuentra id
        carrera_id = "carrera-1"
        carrera_nom = data.carrera_nombre
    else:
        carrera_id = carrera_obj.id
        carrera_nom = carrera_obj.nombre

    # 4. Obtener periodo activo y plazo de 5 días
    periodo_obj = db.query(PeriodoAcademico).filter(PeriodoAcademico.activo == True).first()
    periodo_cod = data.periodo or (periodo_obj.codigo if periodo_obj else "2026-I")
    plazo_dias = periodo_obj.plazo_dias_reserva if periodo_obj else 5

    plazo = calcular_plazo(datetime.now(), plazo_dias)

    # 5. Obtener costo oficial
    costo_cfg = db.query(CostoConfig).first()
    costo_total = carrera_obj.costo_modulo if carrera_obj else (costo_cfg.costo_total if costo_cfg else Decimal("105.00"))
    
    # 6. Calcular montos y estados de pago
    monto_pagado = Decimal("0.00")  # La inscripción pública nunca registra pagos
    is_full = monto_pagado >= costo_total
    is_partial = not is_full and monto_pagado > 0

    if is_full:
        estado_calc = "PAGADO"
        estado_pago = "PAGADO"
        pct_pagado = 100
        saldo_pendiente = Decimal("0.00")
    elif is_partial:
        estado_calc = "PAGO PARCIAL"
        estado_pago = "PAGO PARCIAL"
        pct_pagado = 50
        saldo_pendiente = costo_total - monto_pagado
    else:
        estado_calc = "PENDIENTE DE PAGO"
        estado_pago = "PENDIENTE DE PAGO"
        pct_pagado = 0
        saldo_pendiente = costo_total

    # 7. Crear o actualizar Estudiante
    nombre_formateado = f"{data.nombres.strip()} {data.apellido_paterno.strip()} {data.apellido_materno.strip()}".upper()
    est = db.query(Estudiante).filter(Estudiante.dni == data.dni.strip()).first()
    if not est:
        est = Estudiante(
            dni=data.dni.strip(),
            tipo_documento=data.tipo_documento,
            nombres=data.nombres.strip(),
            apellido_paterno=data.apellido_paterno.strip(),
            apellido_materno=data.apellido_materno.strip(),
            nombre_completo=nombre_formateado,
            fecha_nacimiento=data.fecha_nacimiento,
            edad=data.edad,
            sexo=data.sexo,
            estado_civil=data.estado_civil,
            grado_instruccion=data.grado_instruccion,
            telefono=data.telefono.strip(),
            email=data.email.strip(),
            domicilio=data.domicilio.strip(),
            departamento=data.departamento,
            provincia=data.provincia,
            distrito=data.distrito,
            estado_estudiante="ACTIVO"
        )
        db.add(est)
    else:
        # Si estaba eliminado y vuelve a matricularse, se reactiva a ACTIVO
        est.nombres = data.nombres.strip()
        est.apellido_paterno = data.apellido_paterno.strip()
        est.apellido_materno = data.apellido_materno.strip()
        est.nombre_completo = nombre_formateado
        est.telefono = data.telefono.strip()
        est.email = data.email.strip()
        est.domicilio = data.domicilio.strip()
        est.estado_estudiante = "ACTIVO"
        est.motivo_baja = None
        est.fecha_baja = None

    db.flush()

    # 8. Generar código correlativo de matrícula
    codigo_mat = generar_codigo_matricula(data.tipo or "NUEVA MATRICULA", data.modulo_numero, periodo_cod)

    # 9. Manejar comprobante si hubo pago inmediato en caja
    comprobante_code = None
    fecha_pago_str = None
    if monto_pagado > 0:
        comprobante_code = data.codigo_comprobante or generar_codigo_boucher(periodo_cod)
        fecha_pago_str = plazo["inicio_str"]

    modulo_label = data.modulo_nombre or f"Módulo {data.modulo_numero}"

    # 10. Crear Registro de Matrícula
    nueva_mat = Matricula(
        id=codigo_mat,
        dni=est.dni,
        carrera_id=carrera_id,
        carrera_nombre=carrera_nom,
        modulo_numero=data.modulo_numero,
        modulo_nombre=modulo_label,
        turno=data.turno,
        periodo=periodo_cod,
        fecha_registro=plazo["inicio_date"],
        fecha_inicio_plazo=plazo["inicio_str"],
        fecha_limite_matricula=plazo["limite_str"],
        monto_total=costo_total,
        monto_pagado=monto_pagado,
        porcentaje_pagado=pct_pagado,
        saldo_pendiente=saldo_pendiente,
        estado=estado_calc,
        estado_pago=estado_pago,
        metodo_pago=data.metodo_pago or "Efectivo en Caja Institucional",
        codigo_comprobante=comprobante_code,
        recibo_caja=comprobante_code,
        fecha_pago=fecha_pago_str,
        fecha_aceptacion=fecha_pago_str if is_full else None,
        tipo=data.tipo or "NUEVA MATRICULA",
        estado_matricula="MATRICULADO" if is_full or is_partial else "PENDIENTE DE CONVALIDACIÓN",
        estado_estudiante="ACTIVO"
    )
    db.add(nueva_mat)

    # 11. Si hubo pago, registrar en pagos_caja
    if monto_pagado > 0 and comprobante_code:
        pago_rec = PagoCaja(
            codigo_comprobante=comprobante_code,
            matricula_id=codigo_mat,
            dni_estudiante=est.dni,
            nombre_estudiante=nombre_formateado,
            carrera=carrera_nom,
            modulo_numero=data.modulo_numero,
            periodo=periodo_cod,
            monto_abonado=monto_pagado,
            porcentaje=pct_pagado,
            saldo_restante=saldo_pendiente,
            metodo_pago=data.metodo_pago or "Efectivo en Caja Institucional",
            cajero_usuario="Secretaría Académica Central"
        )
        db.add(pago_rec)

    db.commit()
    db.refresh(nueva_mat)

    out = MatriculaOut.model_validate(nueva_mat)
    out.nombres = est.nombres
    out.apellido_paterno = est.apellido_paterno
    out.apellido_materno = est.apellido_materno
    out.nombre_completo = est.nombre_completo
    out.telefono = est.telefono
    out.email = est.email
    return out

@router.put("/{id}", response_model=MatriculaOut, dependencies=[Depends(require_roles('directorado', 'secretaria'))])
def actualizar_matricula(id: str, data: MatriculaUpdate, db: Session = Depends(get_db)):
    mat = db.query(Matricula).filter(Matricula.id == id).first()
    if not mat:
        raise HTTPException(status_code=404, detail=f"No se encontró la matrícula '{id}'.")

    if data.carrera_nombre:
        mat.carrera_nombre = data.carrera_nombre
    if data.modulo_numero:
        mat.modulo_numero = data.modulo_numero
    if data.modulo_nombre:
        mat.modulo_nombre = data.modulo_nombre
    if data.turno:
        mat.turno = data.turno
    if data.periodo:
        mat.periodo = data.periodo
    # Los estados financieros solo se actualizan desde Caja, no desde edición general.

    # Actualizar datos de contacto si vinieron
    if mat.estudiante:
        if data.telefono:
            mat.estudiante.telefono = data.telefono
        if data.email:
            mat.estudiante.email = data.email
        if data.domicilio:
            mat.estudiante.domicilio = data.domicilio

    db.commit()
    db.refresh(mat)

    out = MatriculaOut.model_validate(mat)
    if mat.estudiante:
        out.nombres = mat.estudiante.nombres
        out.apellido_paterno = mat.estudiante.apellido_paterno
        out.apellido_materno = mat.estudiante.apellido_materno
        out.nombre_completo = mat.estudiante.nombre_completo
        out.telefono = mat.estudiante.telefono
        out.email = mat.estudiante.email
    return out

@router.delete("/{id}", dependencies=[Depends(require_roles('directorado', 'secretaria'))])
def eliminar_matricula(id: str, db: Session = Depends(get_db)):
    mat = db.query(Matricula).filter(Matricula.id == id).first()
    if not mat:
        raise HTTPException(status_code=404, detail=f"No se encontró la matrícula '{id}'.")

    dni = mat.dni
    # Marcar como ELIMINADO para conservar historial pero liberar DNI
    mat.estado_estudiante = "ELIMINADO"
    mat.motivo_baja = "Anulación / eliminación de matrícula solicitada"
    mat.fecha_baja = datetime.now().strftime("%Y-%m-%d %H:%M")

    # Si el estudiante no tiene otras matrículas activas, también marcar como ELIMINADO
    otras = db.query(Matricula).filter(Matricula.dni == dni, Matricula.id != id, Matricula.estado_estudiante != "ELIMINADO").count()
    if otras == 0 and mat.estudiante:
        mat.estudiante.estado_estudiante = "ELIMINADO"
        mat.estudiante.motivo_baja = "Matrícula anulada"
        mat.estudiante.fecha_baja = datetime.now()

    db.commit()
    return {"ok": True, "mensaje": f"Matrícula {id} eliminada correctamente. El DNI {dni} queda liberado para nuevo registro."}
