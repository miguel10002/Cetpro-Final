from sqlalchemy import Column, Integer, String, Date, DateTime, Text, func
from sqlalchemy.orm import relationship
from database import Base

class Estudiante(Base):
    __tablename__ = "estudiantes"

    dni = Column(String(15), primary_key=True, index=True)
    tipo_documento = Column(String(20), nullable=False, default="DNI")
    nombres = Column(String(100), nullable=False)
    apellido_paterno = Column(String(80), nullable=False)
    apellido_materno = Column(String(80), nullable=False)
    nombre_completo = Column(String(200), nullable=False)
    fecha_nacimiento = Column(Date, nullable=False, default="2001-05-14")
    edad = Column(Integer, nullable=False, default=24)
    sexo = Column(String(20), nullable=False, default="Masculino")
    estado_civil = Column(String(50), nullable=False, default="Soltero(a)")
    grado_instruccion = Column(String(100), nullable=False, default="Secundaria Completa")
    telefono = Column(String(20), nullable=False)
    email = Column(String(120), nullable=False)
    domicilio = Column(String(200), nullable=False)
    departamento = Column(String(80), nullable=False, default="Ayacucho")
    provincia = Column(String(80), nullable=False, default="Huamanga")
    distrito = Column(String(80), nullable=False, default="Huamanga")
    estado_estudiante = Column(String(20), nullable=False, default="ACTIVO", index=True) # ACTIVO, RETIRADO, ELIMINADO
    motivo_baja = Column(Text, nullable=True)
    fecha_baja = Column(DateTime, nullable=True)
    created_at = Column(DateTime, server_default=func.now())
    updated_at = Column(DateTime, server_default=func.now(), onupdate=func.now())

    matriculas = relationship("Matricula", back_populates="estudiante", cascade="all, delete-orphan")
