from pydantic import BaseModel
from decimal import Decimal
from typing import Optional
from datetime import date

class TurnoOut(BaseModel):
    id: int
    nombre: str
    horario: str
    activo: bool
    descripcion: Optional[str] = None

    class Config:
        from_attributes = True

class TurnoCreate(BaseModel):
    nombre: str
    horario: str
    activo: bool = True
    descripcion: Optional[str] = None

class PeriodoOut(BaseModel):
    id: int
    codigo: str
    nombre: str
    fecha_inicio: date
    fecha_cierre: date
    plazo_dias_reserva: int
    activo: bool

    class Config:
        from_attributes = True

class CostoOut(BaseModel):
    id: int
    concepto: str
    costo_total: Decimal
    pago_parcial_permitido: bool
    porcentaje_parcial: Decimal
    monto_parcial: Decimal
    moneda: str
    activo: bool

    class Config:
        from_attributes = True

class CostoUpdate(BaseModel):
    costo_total: Decimal
    pago_parcial_permitido: bool = True
    porcentaje_parcial: Decimal = Decimal("50.00")
    monto_parcial: Decimal = Decimal("52.50")
