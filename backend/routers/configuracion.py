from services.auth_service import require_roles
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
from decimal import Decimal
import re

from database import get_db
from models.carrera import Carrera
from models.modulo import Modulo
from models.turno import Turno
from models.periodo import PeriodoAcademico
from models.costo import CostoConfig
from schemas.carrera import CarreraCreate, CarreraOut
from schemas.config import TurnoOut, PeriodoOut, CostoOut, CostoUpdate

router = APIRouter(prefix="/api/config", tags=["⚙️ Configuración Institucional (Directorado)"])

# ----------------- CARRERAS Y MÓDULOS -----------------
@router.get("/carreras", response_model=List[CarreraOut])
def listar_carreras(db: Session = Depends(get_db)):
    return db.query(Carrera).order_by(Carrera.numero.asc()).all()

@router.post("/carreras", response_model=CarreraOut, dependencies=[Depends(require_roles('directorado'))])
def crear_carrera(data: CarreraCreate, db: Session = Depends(get_db)):
    if not data.nombre.strip():
        raise HTTPException(status_code=400, detail="El nombre de la carrera es obligatorio.")

    # Generar slug
    slug = re.sub(r"[^a-z0-9]+", "-", data.nombre.lower().strip()).strip("-")
    
    # Calcular siguiente número si no viene
    count = db.query(Carrera).count()
    next_num = data.numero or (count + 1)
    car_id = f"carrera-{next_num}"

    # Crear carrera
    nueva = Carrera(
        id=car_id,
        numero=next_num,
        nombre=data.nombre.strip(),
        route_slug=slug,
        category=data.category,
        badge=data.badge or "Técnico",
        horas=data.horas or "1,020 hrs",
        cupo_total=data.cupo_total or 25,
        costo_modulo=data.costo_modulo or Decimal("105.00"),
        activa=data.activa
    )
    db.add(nueva)
    db.flush()

    # Crear los 4 módulos formativos directamente sin textos innecesarios
    m1_nom = data.modulo1_nombre.strip() if data.modulo1_nombre else f"Fundamentos y Operaciones Básicas en {data.nombre.strip()}"
    m2_nom = data.modulo2_nombre.strip() if data.modulo2_nombre else f"Técnicas Intermedias y Procesos en {data.nombre.strip()}"
    m3_nom = data.modulo3_nombre.strip() if data.modulo3_nombre else f"Especialización Avanzada y Calidad en {data.nombre.strip()}"
    m4_nom = data.modulo4_nombre.strip() if data.modulo4_nombre else f"Gestión Productiva y Titulación en {data.nombre.strip()}"

    modulos = [
        Modulo(carrera_id=car_id, numero=1, nombre=m1_nom, horas=255, costo=data.costo_modulo, activo=True),
        Modulo(carrera_id=car_id, numero=2, nombre=m2_nom, horas=255, costo=data.costo_modulo, activo=True),
        Modulo(carrera_id=car_id, numero=3, nombre=m3_nom, horas=255, costo=data.costo_modulo, activo=True),
        Modulo(carrera_id=car_id, numero=4, nombre=m4_nom, horas=255, costo=data.costo_modulo, activo=True),
    ]
    db.add_all(modulos)
    db.commit()
    db.refresh(nueva)
    return nueva

@router.patch("/carreras/{id}/toggle", dependencies=[Depends(require_roles('directorado'))])
def alternar_estado_carrera(id: str, db: Session = Depends(get_db)):
    car = db.query(Carrera).filter(Carrera.id == id).first()
    if not car:
        raise HTTPException(status_code=404, detail="Carrera no encontrada.")
    car.activa = not car.activa
    db.commit()
    return {"ok": True, "activa": car.activa, "mensaje": f"Carrera '{car.nombre}' {'activada' if car.activa else 'desactivada'}."}

@router.delete("/carreras/{id}", dependencies=[Depends(require_roles('directorado'))])
def eliminar_carrera(id: str, db: Session = Depends(get_db)):
    car = db.query(Carrera).filter(Carrera.id == id).first()
    if not car:
        raise HTTPException(status_code=404, detail="Carrera no encontrada.")
    raise HTTPException(status_code=403, detail="No se permite borrar carreras permanentemente: desactívela para conservar historial")
    db.delete(car)
    db.commit()
    return {"ok": True, "mensaje": f"Carrera '{car.nombre}' eliminada permanentemente."}

# ----------------- TURNOS -----------------
@router.get("/turnos", response_model=List[TurnoOut])
def listar_turnos(db: Session = Depends(get_db)):
    return db.query(Turno).all()

@router.patch("/turnos/{id}/toggle", dependencies=[Depends(require_roles('directorado'))])
def alternar_estado_turno(id: int, db: Session = Depends(get_db)):
    t = db.query(Turno).filter(Turno.id == id).first()
    if not t:
        raise HTTPException(status_code=404, detail="Turno no encontrado.")
    t.activo = not t.activo
    db.commit()
    return {"ok": True, "activo": t.activo, "mensaje": f"Turno '{t.nombre}' {'activado' if t.activo else 'desactivado'}."}

# ----------------- PERIODOS ACADÉMICOS -----------------
@router.get("/periodos", response_model=List[PeriodoOut])
def listar_periodos(db: Session = Depends(get_db)):
    return db.query(PeriodoAcademico).all()

@router.get("/periodo-activo", response_model=PeriodoOut)
def obtener_periodo_activo(db: Session = Depends(get_db)):
    p = db.query(PeriodoAcademico).filter(PeriodoAcademico.activo == True).first()
    if not p:
        raise HTTPException(status_code=404, detail="No hay periodo activo.")
    return p

# ----------------- COSTOS OFICIALES -----------------
@router.get("/costos", response_model=CostoOut)
def obtener_costo_oficial(db: Session = Depends(get_db)):
    c = db.query(CostoConfig).first()
    if not c:
        raise HTTPException(status_code=404, detail="Configuración de costos no encontrada.")
    return c

@router.put("/costos", response_model=CostoOut, dependencies=[Depends(require_roles('directorado'))])
def actualizar_costo_oficial(data: CostoUpdate, db: Session = Depends(get_db)):
    c = db.query(CostoConfig).first()
    if not c:
        c = CostoConfig()
        db.add(c)
    c.costo_total = data.costo_total
    c.pago_parcial_permitido = data.pago_parcial_permitido
    c.porcentaje_parcial = data.porcentaje_parcial
    c.monto_parcial = data.monto_parcial
    db.commit()
    db.refresh(c)
    return c
