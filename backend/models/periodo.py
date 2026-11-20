from sqlalchemy import Column, Integer, String, Boolean, Date, DateTime, func
from database import Base

class PeriodoAcademico(Base):
    __tablename__ = "periodos_academicos"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    codigo = Column(String(20), unique=True, nullable=False)
    nombre = Column(String(100), nullable=False)
    fecha_inicio = Column(Date, nullable=False)
    fecha_cierre = Column(Date, nullable=False)
    plazo_dias_reserva = Column(Integer, nullable=False, default=5)
    activo = Column(Boolean, nullable=False, default=True)
    created_at = Column(DateTime, server_default=func.now())
