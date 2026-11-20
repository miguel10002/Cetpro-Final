from sqlalchemy import Column, Integer, String, Boolean, Numeric, DateTime, func
from database import Base

class CostoConfig(Base):
    __tablename__ = "costos_config"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    concepto = Column(String(100), nullable=False, default="Derecho de Matrícula Modular")
    costo_total = Column(Numeric(10, 2), nullable=False, default=105.00)
    pago_parcial_permitido = Column(Boolean, nullable=False, default=True)
    porcentaje_parcial = Column(Numeric(5, 2), nullable=False, default=50.00)
    monto_parcial = Column(Numeric(10, 2), nullable=False, default=52.50)
    moneda = Column(String(10), nullable=False, default="S/")
    activo = Column(Boolean, nullable=False, default=True)
    updated_at = Column(DateTime, server_default=func.now(), onupdate=func.now())
