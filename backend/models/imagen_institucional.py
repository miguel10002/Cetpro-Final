from sqlalchemy import Column, LargeBinary, String
from sqlalchemy.dialects.mysql import LONGBLOB

from database import Base


class ImagenInstitucional(Base):
    __tablename__ = "imagenes_institucionales"

    seccion = Column(String(12), primary_key=True)
    clave = Column(String(80), primary_key=True)
    revision = Column(String(64), nullable=True)
    contenido = Column(LargeBinary().with_variant(LONGBLOB(), "mysql", "mariadb"), nullable=True)
    titulo = Column(String(120), nullable=True)
    categoria = Column(String(20), nullable=True)
