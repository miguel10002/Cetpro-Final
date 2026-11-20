from services.auth_service import require_roles
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from datetime import datetime
from typing import List, Optional

from database import get_db
from models.estudiante import Estudiante
from models.matricula import Matricula
from schemas.estudiante import EstudianteOut, EstudianteUpdate, CambiarEstadoEstudianteRequest

router = APIRouter(prefix="/api/estudiantes", tags=["👥 Estudiantes"])

@router.get("/activos", dependencies=[Depends(require_roles('directorado', 'secretaria'))])
def listar_estudiantes_activos(
    carrera: Optional[str] = Query(None),
    turno: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    db: Session = Depends(get_db)
):
    query = db.query(Estudiante).filter(Estudiante.estado_estudiante == "ACTIVO")

    if search:
        s = f"%{search.strip().lower()}%"
        query = query.filter(
            (Estudiante.dni.like(s)) |
            (Estudiante.nombre_completo.like(s))
        )

    estudiantes = query.order_by(Estudiante.nombre_completo.asc()).all()

    result = []
    for e in estudiantes:
        # Obtener su última matrícula activa
        mats = db.query(Matricula).filter(
            Matricula.dni == e.dni,
            Matricula.estado_estudiante == "ACTIVO"
        ).order_by(Matricula.modulo_numero.desc()).all()

        if mats:
            ult = mats[0]
            if carrera and carrera != "all" and ult.carrera_nombre != carrera:
                continue
            if turno and turno != "all" and ult.turno != turno:
                continue

            result.append({
                "dni": e.dni,
                "nombres": e.nombres,
                "apellidos": f"{e.apellido_paterno} {e.apellido_materno}".strip(),
                "apellido_paterno": e.apellido_paterno,
                "apellido_materno": e.apellido_materno,
                "nombre_completo": e.nombre_completo,
                "telefono": e.telefono,
                "email": e.email,
                "domicilio": e.domicilio,
                "departamento": e.departamento,
                "provincia": e.provincia,
                "distrito": e.distrito,
                "fecha_nacimiento": str(e.fecha_nacimiento),
                "edad": e.edad,
                "sexo": e.sexo,
                "estado_civil": e.estado_civil,
                "grado_instruccion": e.grado_instruccion,
                "carrera": ult.carrera_nombre,
                "ultimo_modulo": f"Módulo {ult.modulo_numero}",
                "modulo_numero": ult.modulo_numero,
                "turno": ult.turno,
                "periodo": ult.periodo,
                "total_modulos": len(mats),
                "estado_estudiante": e.estado_estudiante
            })
    return result

@router.get("/{dni}/historial", dependencies=[Depends(require_roles('directorado', 'secretaria'))])
def historial_estudiante(dni: str, db: Session = Depends(get_db)):
    clean_dni = dni.strip()
    est = db.query(Estudiante).filter(Estudiante.dni == clean_dni).first()
    if not est:
        raise HTTPException(status_code=404, detail=f"No se encontró el estudiante con DNI '{clean_dni}'.")

    matriculas = db.query(Matricula).filter(
        Matricula.dni == clean_dni
    ).order_by(Matricula.modulo_numero.asc()).all()

    return {
        "estudiante": {
            "dni": est.dni,
            "nombre_completo": est.nombre_completo,
            "estado": est.estado_estudiante,
            "telefono": est.telefono,
            "email": est.email
        },
        "matriculas": matriculas
    }

@router.put("/{dni}", dependencies=[Depends(require_roles('directorado', 'secretaria'))])
def actualizar_estudiante(dni: str, data: EstudianteUpdate, db: Session = Depends(get_db)):
    clean_dni = dni.strip()
    est = db.query(Estudiante).filter(Estudiante.dni == clean_dni).first()
    if not est:
        raise HTTPException(status_code=404, detail=f"No se encontró el estudiante con DNI '{clean_dni}'.")

    if data.nombres:
        est.nombres = data.nombres.strip()
    if data.apellido_paterno:
        est.apellido_paterno = data.apellido_paterno.strip()
    if data.apellido_materno:
        est.apellido_materno = data.apellido_materno.strip()
    
    est.nombre_completo = f"{est.nombres} {est.apellido_paterno} {est.apellido_materno}".upper()
    
    if data.telefono:
        est.telefono = data.telefono.strip()
    if data.email:
        est.email = data.email.strip()
    if data.domicilio:
        est.domicilio = data.domicilio.strip()
    if data.distrito:
        est.distrito = data.distrito.strip()
    if data.provincia:
        est.provincia = data.provincia.strip()
    if data.departamento:
        est.departamento = data.departamento.strip()

    db.commit()
    return {"ok": True, "mensaje": f"Datos del estudiante {est.nombre_completo} actualizados con éxito."}

@router.post("/{dni}/cambiar-estado", dependencies=[Depends(require_roles('directorado', 'secretaria'))])
def cambiar_estado_estudiante(dni: str, req: CambiarEstadoEstudianteRequest, db: Session = Depends(get_db)):
    clean_dni = dni.strip()
    est = db.query(Estudiante).filter(Estudiante.dni == clean_dni).first()
    if not est:
        raise HTTPException(status_code=404, detail=f"No se encontró el estudiante con DNI '{clean_dni}'.")

    nuevo = req.nuevo_estado.upper()
    if nuevo not in ["ACTIVO", "RETIRADO", "ELIMINADO"]:
        raise HTTPException(status_code=400, detail="El estado debe ser ACTIVO, RETIRADO o ELIMINADO.")

    est.estado_estudiante = nuevo
    est.motivo_baja = req.motivo if nuevo != "ACTIVO" else None
    est.fecha_baja = datetime.now() if nuevo != "ACTIVO" else None

    # Replicar en sus matrículas
    matriculas = db.query(Matricula).filter(Matricula.dni == clean_dni).all()
    for m in matriculas:
        m.estado_estudiante = nuevo
        m.motivo_baja = req.motivo if nuevo != "ACTIVO" else None
        m.fecha_baja = datetime.now().strftime("%Y-%m-%d %H:%M") if nuevo != "ACTIVO" else None

    db.commit()
    return {
        "ok": True,
        "mensaje": f"Estudiante {est.nombre_completo} actualizado a condición '{nuevo}' correctamente."
    }

@router.get("/retirados-eliminados", dependencies=[Depends(require_roles('directorado', 'secretaria'))])
def listar_retirados_eliminados(db: Session = Depends(get_db)):
    bajas = db.query(Estudiante).filter(
        Estudiante.estado_estudiante.in_(["RETIRADO", "ELIMINADO"])
    ).order_by(Estudiante.fecha_baja.desc()).all()

    result = []
    for b in bajas:
        ult_mat = db.query(Matricula).filter(Matricula.dni == b.dni).order_by(Matricula.created_at.desc()).first()
        result.append({
            "dni": b.dni,
            "nombre": b.nombre_completo,
            "carrera": ult_mat.carrera_nombre if ult_mat else "Sin carrera",
            "ultimo_modulo": f"Módulo {ult_mat.modulo_numero}" if ult_mat else "Módulo 1",
            "turno": ult_mat.turno if ult_mat else "Mañana",
            "estado": b.estado_estudiante,
            "motivo": b.motivo_baja or "Trámite de baja administrativa",
            "fecha_baja": b.fecha_baja.strftime("%Y-%m-%d %H:%M") if b.fecha_baja else "—"
        })
    return result

@router.post("/{dni}/restaurar", dependencies=[Depends(require_roles('directorado', 'secretaria'))])
def restaurar_estudiante(dni: str, db: Session = Depends(get_db)):
    clean_dni = dni.strip()
    est = db.query(Estudiante).filter(Estudiante.dni == clean_dni).first()
    if not est:
        raise HTTPException(status_code=404, detail="Estudiante no encontrado.")

    est.estado_estudiante = "ACTIVO"
    est.motivo_baja = None
    est.fecha_baja = None

    for m in db.query(Matricula).filter(Matricula.dni == clean_dni).all():
        m.estado_estudiante = "ACTIVO"
        m.motivo_baja = None
        m.fecha_baja = None

    db.commit()
    return {"ok": True, "mensaje": f"Estudiante {est.nombre_completo} restaurado al padrón de activos."}

@router.delete("/{dni}/permanente", dependencies=[Depends(require_roles('directorado'))])
def eliminar_estudiante_permanente(dni: str, db: Session = Depends(get_db)):
    clean_dni = dni.strip()
    est = db.query(Estudiante).filter(Estudiante.dni == clean_dni).first()
    if not est:
        raise HTTPException(status_code=404, detail="Estudiante no encontrado.")

    raise HTTPException(status_code=403, detail="Borrado permanente deshabilitado: conservar historial académico y financiero")
    # Eliminar matrículas y pagos asociados
    from models.pago import PagoCaja
    matriculas = db.query(Matricula).filter(Matricula.dni == clean_dni).all()
    for m in matriculas:
        db.query(PagoCaja).filter(PagoCaja.matricula_id == m.id).delete()
        db.delete(m)

    nombre = est.nombre_completo
    db.delete(est)
    db.commit()
    return {"ok": True, "mensaje": f"Estudiante {nombre} (DNI: {clean_dni}) y todos sus registros han sido eliminados definitivamente del sistema."}

@router.post("/vaciar-papelera", dependencies=[Depends(require_roles('directorado'))])
def vaciar_papelera_eliminados(db: Session = Depends(get_db)):
    raise HTTPException(status_code=403, detail="Borrado masivo deshabilitado para proteger historial")
    bajas = db.query(Estudiante).filter(Estudiante.estado_estudiante.in_(["RETIRADO", "ELIMINADO"])).all()
    from models.pago import PagoCaja
    total = len(bajas)
    for b in bajas:
        mats = db.query(Matricula).filter(Matricula.dni == b.dni).all()
        for m in mats:
            db.query(PagoCaja).filter(PagoCaja.matricula_id == m.id).delete()
            db.delete(m)
        db.delete(b)
    db.commit()
    return {"ok": True, "eliminados": total, "mensaje": f"Se eliminaron definitivamente {total} estudiantes del archivo histórico."}

