from sqlalchemy import Column, Integer, String, Boolean, DateTime, func
from database import Base

class Usuario(Base):
    __tablename__ = "usuarios"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    username = Column(String(50), unique=True, nullable=False, index=True)
    email = Column(String(100), unique=True, nullable=False, index=True)
    password = Column(String(255), nullable=False)
    nombre_completo = Column(String(150), nullable=False)
    cargo = Column(String(100), default="Directivo Institucional")
    rol = Column(String(20), nullable=False, default="directorado") # 'directorado' o 'secretaria'
    activo = Column(Boolean, nullable=False, default=True)
    ultimo_acceso = Column(DateTime, nullable=True)
    created_at = Column(DateTime, server_default=func.now())
    updated_at = Column(DateTime, server_default=func.now(), onupdate=func.now())
