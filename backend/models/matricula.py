from sqlalchemy import Column, Integer, String, Date, DateTime, Numeric, Text, ForeignKey, func
from sqlalchemy.orm import relationship
from database import Base

class Matricula(Base):
    __tablename__ = "matriculas"

    id = Column(String(30), primary_key=True, index=True) # Ej: MAT-2026-1024, PRE-2026-5082
    dni = Column(String(15), ForeignKey("estudiantes.dni", ondelete="CASCADE"), nullable=False, index=True)
    carrera_id = Column(String(50), ForeignKey("carreras.id"), nullable=False)
    carrera_nombre = Column(String(150), nullable=False)
    modulo_numero = Column(Integer, nullable=False, default=1)
    modulo_nombre = Column(String(200), nullable=False)
    turno = Column(String(50), nullable=False, default="Mañana")
    periodo = Column(String(20), nullable=False, default="2026-I", index=True)
    fecha_registro = Column(Date, nullable=False)
    fecha_inicio_plazo = Column(String(50), nullable=False)
    fecha_limite_matricula = Column(String(50), nullable=False)
    monto_total = Column(Numeric(10, 2), nullable=False, default=105.00)
    monto_pagado = Column(Numeric(10, 2), nullable=False, default=0.00)
    porcentaje_pagado = Column(Integer, nullable=False, default=0)
    saldo_pendiente = Column(Numeric(10, 2), nullable=False, default=105.00)
    estado = Column(String(30), nullable=False, default="PENDIENTE DE PAGO", index=True) # PAGADO, PAGO PARCIAL, PENDIENTE DE PAGO, VENCIDA, RECHAZADO
    estado_pago = Column(String(50), nullable=False, default="PENDIENTE DE PAGO")
    metodo_pago = Column(String(100), nullable=False, default="Efectivo en Caja Institucional")
    codigo_comprobante = Column(String(50), nullable=True)
    recibo_caja = Column(String(50), nullable=True)
    fecha_pago = Column(String(50), nullable=True)
    fecha_aceptacion = Column(String(50), nullable=True)
    tipo = Column(String(30), nullable=False, default="NUEVA MATRICULA") # NUEVA MATRICULA, PREMATRICULA
    estado_matricula = Column(String(50), nullable=False, default="PENDIENTE DE CONVALIDACIÓN")
    estado_estudiante = Column(String(20), nullable=False, default="ACTIVO")
    motivo_baja = Column(Text, nullable=True)
    fecha_baja = Column(String(50), nullable=True)
    created_at = Column(DateTime, server_default=func.now())

    estudiante = relationship("Estudiante", back_populates="matriculas")
    carrera = relationship("Carrera")
    pagos = relationship("PagoCaja", back_populates="matricula", )
