import random
from datetime import datetime, timedelta
from sqlalchemy.orm import Session
from models.matricula import Matricula
from models.estudiante import Estudiante

def calcular_plazo(fecha_base: datetime = None, dias: int = 5):
    inicio = fecha_base or datetime.now()
    fin = inicio + timedelta(days=dias)
    return {
        "inicio_str": inicio.strftime("%Y-%m-%d %H:%M"),
        "limite_str": fin.strftime("%Y-%m-%d %H:%M"),
        "inicio_date": inicio.date(),
        "limite_date": fin.date(),
    }

def generar_codigo_matricula(tipo: str = "NUEVA MATRICULA", modulo_num: int = 1, periodo: str = "2026-I") -> str:
    prefijo = "PRE" if (modulo_num > 1 or tipo == "PREMATRICULA") else "MAT"
    year = "2026"
    if periodo and any(char.isdigit() for char in periodo):
        import re
        match = re.search(r"(\d{4})", periodo)
        if match:
            year = match.group(1)
    random_num = random.randint(1000, 9999)
    return f"{prefijo}-{year}-{random_num}"

def generar_codigo_boucher(periodo: str = "2026-I") -> str:
    year = "2026"
    if periodo:
        import re
        match = re.search(r"(\d{4})", periodo)
        if match:
            year = match.group(1)
    random_num = random.randint(1000, 9999)
    return f"BOU-{year}-{random_num}"

def validar_dni_para_matricula(db: Session, dni: str, exclude_id: str = None):
    clean_dni = dni.strip()
    
    # 1. Verificar si existe en estudiantes y su condición
    est = db.query(Estudiante).filter(Estudiante.dni == clean_dni).first()
    if est:
        if est.estado_estudiante == "RETIRADO":
            return {
                "valido": False,
                "motivo": "RETIRADO",
                "mensaje": "Estudiante en condición de RETIRADO: Este número de documento registra un retiro formal del CETPRO La Libertad y su DNI no está habilitado para volver a matricularse ni realizar prematrícula. Para solicitar reincorporación debe apersonarse a Secretaría Académica."
            }
    # 0. Primero purgar matrículas vencidas sin pago para liberar vacantes y DNIs falsos
    purgar_matriculas_vencidas_sin_pago(db)

    # 1. Verificar si existe en estudiantes y su condición
    est = db.query(Estudiante).filter(Estudiante.dni == clean_dni).first()
    if est:
        if est.estado_estudiante == "RETIRADO":
            return {
                "valido": False,
                "motivo": "RETIRADO",
                "mensaje": "Estudiante en condición de RETIRADO: Su DNI no está habilitado para volver a matricularse ni realizar prematrícula."
            }
        # Si está ELIMINADO, el DNI está liberado y se le permite volver a registrarse
    
    # 2. Verificar si tiene alguna matrícula activa
    query = db.query(Matricula).filter(Matricula.dni == clean_dni)
    if exclude_id:
        query = query.filter(Matricula.id != exclude_id)
    
    matricula_existente = query.filter(Matricula.estado_estudiante != "ELIMINADO").first()
    if matricula_existente:
        if matricula_existente.estado_estudiante == "RETIRADO":
            return {
                "valido": False,
                "motivo": "RETIRADO",
                "mensaje": "Estudiante en condición de RETIRADO: Su DNI no está habilitado para volver a matricularse ni realizar prematrícula."
            }
        return {
            "valido": False,
            "motivo": "YA_REGISTRADO",
            "mensaje": f"Documento ya registrado: El DNI {clean_dni} ya cuenta con un expediente de matrícula activo ({matricula_existente.id})."
        }

    return {"valido": True}

def purgar_matriculas_vencidas_sin_pago(db: Session, dias_limite: int = 5) -> dict:
    """Marcar como vencidas sin borrar matrículas, estudiantes ni pagos."""
    from datetime import datetime, timedelta
    ahora = datetime.now()
    corte = ahora.date() - timedelta(days=dias_limite)
    candidatas = db.query(Matricula).filter(
        Matricula.monto_pagado == 0,
        Matricula.estado == "PENDIENTE DE PAGO",
        Matricula.fecha_registro < corte
    ).all()
    for mat in candidatas:
        mat.estado = "VENCIDA"
        mat.estado_pago = "VENCIDA"
    if candidatas:
        db.commit()
    return {"purgadas_count": 0, "vencidas_count": len(candidatas), "eliminadas": [],
            "fecha_ejecucion": ahora.strftime("%Y-%m-%d %H:%M:%S")}
