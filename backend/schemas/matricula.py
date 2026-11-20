from pydantic import BaseModel
from typing import Optional
from decimal import Decimal
from datetime import date, datetime

class MatriculaCreate(BaseModel):
    # Datos de estudiante
    dni: str
    tipo_documento: str = "DNI"
    nombres: str
    apellido_paterno: str
    apellido_materno: str
    fecha_nacimiento: Optional[date] = date(2001, 5, 14)
    edad: Optional[int] = 24
    sexo: Optional[str] = "Masculino"
    estado_civil: Optional[str] = "Soltero(a)"
    grado_instruccion: Optional[str] = "Secundaria Completa"
    telefono: str
    email: str
    domicilio: str
    departamento: Optional[str] = "Ayacucho"
    provincia: Optional[str] = "Huamanga"
    distrito: Optional[str] = "Huamanga"

    # Datos académicos
    carrera_id: Optional[str] = None
    carrera_nombre: str
    modulo_numero: int = 1
    modulo_nombre: Optional[str] = None
    turno: str = "Mañana"
    periodo: Optional[str] = "2026-I"
    tipo: Optional[str] = "NUEVA MATRICULA" # 'NUEVA MATRICULA' o 'PREMATRICULA'

    # Datos de pago inicial (si es desde Secretaría)
    estado_pago: Optional[str] = "PENDIENTE DE PAGO"
    monto_pagado: Optional[Decimal] = Decimal("0.00")
    metodo_pago: Optional[str] = "Efectivo en Caja Institucional"
    codigo_comprobante: Optional[str] = None

class MatriculaUpdate(BaseModel):
    carrera_nombre: Optional[str] = None
    modulo_numero: Optional[int] = None
    modulo_nombre: Optional[str] = None
    turno: Optional[str] = None
    periodo: Optional[str] = None
    estado: Optional[str] = None
    estado_pago: Optional[str] = None
    telefono: Optional[str] = None
    email: Optional[str] = None
    domicilio: Optional[str] = None

class MatriculaOut(BaseModel):
    id: str
    dni: str
    carrera_id: str
    carrera_nombre: str
    modulo_numero: int
    modulo_nombre: str
    turno: str
    periodo: str
    fecha_registro: date
    fecha_inicio_plazo: str
    fecha_limite_matricula: str
    monto_total: Decimal
    monto_pagado: Decimal
    porcentaje_pagado: int
    saldo_pendiente: Decimal
    estado: str
    estado_pago: str
    metodo_pago: str
    codigo_comprobante: Optional[str] = None
    recibo_caja: Optional[str] = None
    fecha_pago: Optional[str] = None
    fecha_aceptacion: Optional[str] = None
    tipo: str
    estado_matricula: str
    estado_estudiante: str
    motivo_baja: Optional[str] = None
    created_at: Optional[datetime] = None

    # Datos complementarios del estudiante
    nombres: Optional[str] = None
    apellido_paterno: Optional[str] = None
    apellido_materno: Optional[str] = None
    nombre_completo: Optional[str] = None
    telefono: Optional[str] = None
    email: Optional[str] = None

    class Config:
        from_attributes = True
