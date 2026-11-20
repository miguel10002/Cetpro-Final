from services.auth_service import require_roles
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import List, Optional
from database import get_db
from models.matricula import Matricula
from models.estudiante import Estudiante
from schemas.matricula import MatriculaCreate, MatriculaOut
from services.matricula_service import purgar_matriculas_vencidas_sin_pago

router = APIRouter(prefix="/api/prematriculas", tags=["🎓 Prematrículas Modulares"])

class ValidarPrematriculaRequest(BaseModel):
    dni: str

@router.post("/validar")
def validar_acceso_prematricula(req: ValidarPrematriculaRequest, db: Session = Depends(get_db)):
    purgar_matriculas_vencidas_sin_pago(db)
    clean_dni = req.dni.strip()
    if len(clean_dni) < 8:
        return {
            "autorizado": False,
            "bloqueado": True,
            "motivo": "ERROR_DNI",
            "mensaje": "Por favor ingrese un número de DNI válido de 8 dígitos."
        }

    # 1. Verificar si el estudiante está registrado
    est = db.query(Estudiante).filter(Estudiante.dni == clean_dni).first()
    historial = db.query(Matricula).filter(Matricula.dni == clean_dni).order_by(Matricula.modulo_numero.asc()).all()

    if not est and len(historial) == 0:
        return {
            "autorizado": False,
            "bloqueado": True,
            "motivo": "NO_EXISTE",
            "mensaje": f"No se encontraron matrículas previas registradas con el DNI {clean_dni}. Si es tu primera vez en CETPRO La Libertad, debes registrarte en 'Matrícula Regular'."
        }

    # 2. Bloqueo estricto para estudiantes RETIRADOS
    es_retirado = (est and est.estado_estudiante == "RETIRADO") or any(m.estado_estudiante == "RETIRADO" for m in historial)
    if es_retirado:
        return {
            "autorizado": False,
            "bloqueado": True,
            "motivo": "RETIRADO",
            "mensaje": f"Estudiante en condición de RETIRADO: El DNI {clean_dni} registra un retiro formal del CETPRO La Libertad. Su documento no está habilitado para volver a matricularse ni realizar prematrícula. Para solicitar reincorporación debe apersonarse a Secretaría Académica."
        }

    # 3. Orientar a estudiantes ELIMINADOS hacia matrícula regular
    activos = [m for m in historial if m.estado_estudiante != "ELIMINADO"]
    if len(activos) == 0:
        return {
            "autorizado": False,
            "bloqueado": True,
            "motivo": "ELIMINADO_PREVIO",
            "mensaje": f"El registro anterior del DNI {clean_dni} fue eliminado del sistema. Su documento está habilitado para ingresar normalmente mediante 'Matrícula Regular' (Módulo 1)."
        }

    # 4. Verificar pagos de módulos anteriores
    ult_matricula = max(activos, key=lambda m: (m.created_at or __import__("datetime").datetime.min, m.modulo_numero))
    deuda = any(m.saldo_pendiente > 0 for m in activos)
    if deuda:
        return {
            "autorizado": False,
            "bloqueado": True,
            "motivo": "DEUDA_PENDIENTE",
            "mensaje": f"Su matrícula en {ult_matricula.modulo_nombre} se encuentra con pago pendiente o parcial. Debe cancelar el 100% en Caja Institucional antes de reservar el siguiente módulo."
        }

    # 5. Todo conforme: autorizar el siguiente módulo formativo
    siguiente_mod = ult_matricula.modulo_numero + 1
    if siguiente_mod > 4:
        return {
            "autorizado": False,
            "bloqueado": True,
            "motivo": "COMPLETADO",
            "mensaje": f"El estudiante ya completó los 4 módulos formativos oficiales de {ult_matricula.carrera_nombre} y se encuentra en etapa de titulación técnica."
        }

    return {
        "autorizado": True,
        "bloqueado": False,
        "estudiante": {
            "dni": est.dni if est else ult_matricula.dni,
            "nombre": est.nombre_completo if est else ult_matricula.dni,
            "carrera": ult_matricula.carrera_nombre,
            "carrera_id": ult_matricula.carrera_id,
            "turno": ult_matricula.turno,
            "ultimo_modulo": ult_matricula.modulo_numero,
            "siguiente_modulo": siguiente_mod,
            "telefono": "",
            "email": ""
        }
    }

@router.get("", response_model=List[MatriculaOut], dependencies=[Depends(require_roles('directorado', 'secretaria'))])
def listar_prematriculas(db: Session = Depends(get_db)):
    records = db.query(Matricula).filter(
        Matricula.tipo == "PREMATRICULA",
        Matricula.estado_estudiante != "ELIMINADO"
    ).order_by(Matricula.created_at.desc()).all()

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
