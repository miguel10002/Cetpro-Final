from sqlalchemy import Column, Integer, String, Boolean
from database import Base

class Turno(Base):
    __tablename__ = "turnos"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    nombre = Column(String(50), unique=True, nullable=False)
    horario = Column(String(100), nullable=False)
    activo = Column(Boolean, nullable=False, default=True)
    descripcion = Column(String(150), nullable=True)
