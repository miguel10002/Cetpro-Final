from sqlalchemy import Column, Integer, String, Numeric, DateTime, ForeignKey, func
from sqlalchemy.orm import relationship
from database import Base

class PagoCaja(Base):
    __tablename__ = "pagos_caja"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    codigo_comprobante = Column(String(50), unique=True, nullable=False) # BOU-2026-1049
    matricula_id = Column(String(30), ForeignKey("matriculas.id", ondelete="RESTRICT"), nullable=False)
    dni_estudiante = Column(String(15), nullable=False)
    nombre_estudiante = Column(String(200), nullable=False)
    carrera = Column(String(150), nullable=False)
    modulo_numero = Column(Integer, nullable=False, default=1)
    periodo = Column(String(20), nullable=False, default="2026-I")
    monto_abonado = Column(Numeric(10, 2), nullable=False)
    porcentaje = Column(Integer, nullable=False) # 50 o 100
    saldo_restante = Column(Numeric(10, 2), nullable=False, default=0.00)
    metodo_pago = Column(String(100), nullable=False, default="Efectivo en Caja Institucional")
    cajero_usuario = Column(String(100), nullable=False, default="Secretaría Académica Central")
    fecha_hora_pago = Column(DateTime, server_default=func.now())

    matricula = relationship("Matricula", back_populates="pagos")
