from pydantic import BaseModel, Field
from decimal import Decimal
from typing import Optional
from datetime import datetime

class PagoCreate(BaseModel):
    matricula_id: str
    porcentaje: int = Field(ge=1, le=100) # porcentaje informativo
    monto_abonado: Decimal = Field(gt=0, max_digits=10, decimal_places=2)
    metodo_pago: Optional[str] = "Efectivo en Caja Institucional"
    codigo_comprobante: Optional[str] = None
    cajero_usuario: Optional[str] = "Secretaría Académica Central"

class PagoOut(BaseModel):
    id: int
    codigo_comprobante: str
    matricula_id: str
    dni_estudiante: str
    nombre_estudiante: str
    carrera: str
    modulo_numero: int
    periodo: str
    monto_abonado: Decimal
    porcentaje: int
    saldo_restante: Decimal
    metodo_pago: str
    cajero_usuario: str
    fecha_hora_pago: datetime

    class Config:
        from_attributes = True
