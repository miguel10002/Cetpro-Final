from sqlalchemy import Column, Integer, String, Boolean, Numeric, ForeignKey
from sqlalchemy.orm import relationship
from database import Base

class Modulo(Base):
    __tablename__ = "modulos"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    carrera_id = Column(String(50), ForeignKey("carreras.id", ondelete="CASCADE"), nullable=False)
    numero = Column(Integer, nullable=False)
    nombre = Column(String(200), nullable=False)
    horas = Column(Integer, nullable=False, default=255)
    costo = Column(Numeric(10, 2), nullable=False, default=105.00)
    activo = Column(Boolean, nullable=False, default=True)

    carrera = relationship("Carrera", back_populates="modulos")
