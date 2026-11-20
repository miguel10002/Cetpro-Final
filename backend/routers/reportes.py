from services.auth_service import require_roles
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func
from decimal import Decimal

from database import get_db
from models.matricula import Matricula
from models.estudiante import Estudiante
from models.pago import PagoCaja

router = APIRouter(prefix="/api/reportes", tags=["📊 Reportes & Estadísticas"])

@router.get("/resumen-dashboard", dependencies=[Depends(require_roles('directorado', 'secretaria'))])
def resumen_dashboard(db: Session = Depends(get_db)):
    # 1. Conteo de Matrículas Activas
    mats_activas = db.query(Matricula).filter(Matricula.estado_estudiante != "ELIMINADO").all()
    total_matriculas = len(mats_activas)
    
    pagadas = sum(1 for m in mats_activas if m.estado == "PAGADO")
    parciales = sum(1 for m in mats_activas if m.estado == "PAGO PARCIAL")
    pendientes = sum(1 for m in mats_activas if m.estado == "PENDIENTE DE PAGO")
    vencidas = sum(1 for m in mats_activas if m.estado == "VENCIDA")

    # 2. Conteo de Estudiantes
    total_estudiantes_activos = db.query(Estudiante).filter(Estudiante.estado_estudiante == "ACTIVO").count()
    total_retirados = db.query(Estudiante).filter(Estudiante.estado_estudiante == "RETIRADO").count()
    total_eliminados = db.query(Estudiante).filter(Estudiante.estado_estudiante == "ELIMINADO").count()

    # 3. Recaudación en Caja
    recaudado = db.query(func.sum(PagoCaja.monto_abonado)).scalar() or Decimal("0.00")

    # 4. Conteo por Turno
    turnos_resumen = {}
    for m in mats_activas:
        t = m.turno or "Mañana"
        turnos_resumen[t] = turnos_resumen.get(t, 0) + 1

    return {
        "total_matriculas": total_matriculas,
        "matriculas_pagadas": pagadas,
        "matriculas_parciales": parciales,
        "matriculas_pendientes": pendientes,
        "matriculas_vencidas": vencidas,
        "total_estudiantes_activos": total_estudiantes_activos,
        "total_retirados": total_retirados,
        "total_eliminados": total_eliminados,
        "total_recaudado": float(recaudado),
        "distribucion_turnos": turnos_resumen
    }
