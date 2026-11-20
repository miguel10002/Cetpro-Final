from pydantic import BaseModel
from typing import Optional
from datetime import date, datetime

class EstudianteBase(BaseModel):
    dni: str
    tipo_documento: str = "DNI"
    nombres: str
    apellido_paterno: str
    apellido_materno: str
    nombre_completo: Optional[str] = None
    fecha_nacimiento: date = date(2001, 5, 14)
    edad: int = 24
    sexo: str = "Masculino"
    estado_civil: str = "Soltero(a)"
    grado_instruccion: str = "Secundaria Completa"
    telefono: str
    email: str
    domicilio: str
    departamento: str = "Ayacucho"
    provincia: str = "Huamanga"
    distrito: str = "Huamanga"

class EstudianteUpdate(BaseModel):
    nombres: Optional[str] = None
    apellido_paterno: Optional[str] = None
    apellido_materno: Optional[str] = None
    telefono: Optional[str] = None
    email: Optional[str] = None
    domicilio: Optional[str] = None
    distrito: Optional[str] = None
    provincia: Optional[str] = None
    departamento: Optional[str] = None

class CambiarEstadoEstudianteRequest(BaseModel):
    nuevo_estado: str # 'RETIRADO' o 'ELIMINADO' o 'ACTIVO'
    motivo: Optional[str] = "Solicitud presencial del estudiante / trámite regular"

class EstudianteOut(EstudianteBase):
    estado_estudiante: str
    motivo_baja: Optional[str] = None
    fecha_baja: Optional[datetime] = None
    created_at: Optional[datetime] = None

    class Config:
        from_attributes = True
