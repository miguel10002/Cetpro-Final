from sqlalchemy import Column, Integer, String, Boolean, Numeric, DateTime, func
from sqlalchemy.orm import relationship
from database import Base

class Carrera(Base):
    __tablename__ = "carreras"

    id = Column(String(50), primary_key=True, index=True)
    numero = Column(Integer, unique=True, nullable=False)
    nombre = Column(String(150), unique=True, nullable=False)
    route_slug = Column(String(100), unique=True, nullable=False)
    category = Column(String(50), nullable=False, default="servicios")
    badge = Column(String(50), nullable=False, default="Técnico")
    horas = Column(String(50), nullable=False, default="1,020 hrs")
    cupo_total = Column(Integer, nullable=False, default=25)
    costo_modulo = Column(Numeric(10, 2), nullable=False, default=105.00)
    activa = Column(Boolean, nullable=False, default=True)
    created_at = Column(DateTime, server_default=func.now())

    modulos = relationship("Modulo", back_populates="carrera", cascade="all, delete-orphan")
