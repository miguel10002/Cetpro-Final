from hashlib import sha256
from io import BytesIO
from typing import Annotated, Literal
from uuid import uuid4

from fastapi import APIRouter, Depends, File, Form, HTTPException, Path, Response, UploadFile
from PIL import Image, ImageOps, UnidentifiedImageError
from sqlalchemy import select, update
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from database import get_db
from models.imagen_institucional import ImagenInstitucional
from services.auth_service import require_roles

router = APIRouter(prefix="/api/imagenes", tags=["Imágenes institucionales"])
directorado = Depends(require_roles("directorado"))
SessionDB = Annotated[Session, Depends(get_db)]
Seccion = Literal["inicio", "nosotros", "carreras", "galeria"]
Categoria = Literal["gastronomia", "informatica", "textil", "estilismo", "electronica", "cuidados", "festival", "institucional"]
Clave = Annotated[str, Path(pattern=r"^[a-z0-9-]{1,80}$")]
MAX_BYTES = 5 * 1024 * 1024
MAX_PIXELS = 24_000_000


def preparar_imagen(archivo: UploadFile) -> bytes:
    datos = archivo.file.read(MAX_BYTES + 1)
    if len(datos) > MAX_BYTES:
        raise HTTPException(413, "La imagen debe pesar como máximo 5 MB.")
    try:
        with Image.open(BytesIO(datos), formats=["JPEG", "PNG", "WEBP"]) as original:
            if original.width * original.height > MAX_PIXELS:
                raise HTTPException(422, "La imagen supera los 24 megapíxeles.")
            imagen = ImageOps.exif_transpose(original)
            imagen.thumbnail((1920, 1920))
            destino = BytesIO()
            imagen.convert("RGBA" if "A" in imagen.mode or "transparency" in imagen.info else "RGB").save(
                destino, format="WEBP", quality=85
            )
            return destino.getvalue()
    except (UnidentifiedImageError, OSError, ValueError, Image.DecompressionBombError) as error:
        raise HTTPException(422, "Selecciona una imagen JPG, PNG o WebP válida.") from error


def ficha(seccion, clave, revision, titulo=None, categoria=None):
    return {
        "seccion": seccion,
        "clave": clave,
        "url": f"/api/imagenes/archivo/{seccion}/{clave}/{revision}" if revision else None,
        "titulo": titulo,
        "categoria": categoria,
    }


def listar(db: Session, incluir_ocultas: bool):
    imagen = ImagenInstitucional
    consulta = select(imagen.seccion, imagen.clave, imagen.revision, imagen.titulo, imagen.categoria)
    if not incluir_ocultas:
        # Las entradas originales ocultas se comunican sin URL para suprimir la imagen anterior.
        consulta = consulta.where(imagen.titulo.is_(None) | imagen.revision.is_not(None))
    return [ficha(*fila) for fila in db.execute(consulta.order_by(imagen.seccion, imagen.clave))]


@router.get("")
def imagenes_publicas(response: Response, db: SessionDB):
    response.headers["Cache-Control"] = "no-store"
    return listar(db, incluir_ocultas=False)


@router.get("/gestion", dependencies=[directorado])
def imagenes_para_gestion(response: Response, db: SessionDB):
    response.headers["Cache-Control"] = "no-store"
    return listar(db, incluir_ocultas=True)


@router.get("/archivo/{seccion}/{clave}/{revision}")
def descargar_imagen(seccion: Seccion, clave: Clave, revision: Annotated[str, Path(pattern=r"^[a-f0-9]{64}$")], db: SessionDB):
    imagen = ImagenInstitucional
    contenido = db.scalar(select(imagen.contenido).where(
        imagen.seccion == seccion, imagen.clave == clave, imagen.revision == revision
    ))
    if contenido is None:
        raise HTTPException(404, "Imagen no encontrada.")
    return Response(
        content=contenido, media_type="image/webp",
        headers={"Cache-Control": "no-store", "X-Content-Type-Options": "nosniff"},
    )


def guardar(db: Session, seccion: Seccion, clave: str, contenido: bytes | None):
    imagen = ImagenInstitucional
    revision = sha256(contenido).hexdigest() if contenido else None
    if not clave.startswith("nueva-"):
        try:
            with db.begin_nested():
                db.add(imagen(seccion=seccion, clave=clave, revision=revision, contenido=contenido))
                db.flush()
        except IntegrityError:
            # Una edición anterior o concurrente ya creó esta posición.
            pass
        else:
            db.commit()
            return ficha(seccion, clave, revision)
    posicion = (imagen.seccion == seccion, imagen.clave == clave)
    resultado = db.execute(update(imagen).where(*posicion).values(revision=revision, contenido=contenido))
    if not resultado.rowcount:
        raise HTTPException(404, "La imagen no existe.")
    titulo, categoria = db.execute(select(imagen.titulo, imagen.categoria).where(*posicion)).one()
    db.commit()
    return ficha(seccion, clave, revision, titulo, categoria)


@router.put("/gestion/{seccion}/{clave}", dependencies=[directorado])
def reemplazar_imagen(seccion: Seccion, clave: Clave, archivo: Annotated[UploadFile, File()], db: SessionDB):
    return guardar(db, seccion, clave, preparar_imagen(archivo))


@router.delete("/gestion/{seccion}/{clave}", dependencies=[directorado])
def quitar_imagen(seccion: Seccion, clave: Clave, db: SessionDB):
    return guardar(db, seccion, clave, None)


@router.post("/gestion/galeria", status_code=201, dependencies=[directorado])
def agregar_foto(
    archivo: Annotated[UploadFile, File()],
    titulo: Annotated[str, Form(min_length=1, max_length=120)],
    categoria: Annotated[Categoria, Form()],
    db: SessionDB,
):
    titulo = titulo.strip()
    if not titulo:
        raise HTTPException(422, "Escribe un título para la foto.")
    contenido = preparar_imagen(archivo)
    clave = f"nueva-{uuid4().hex}"
    revision = sha256(contenido).hexdigest()
    db.add(ImagenInstitucional(
        seccion="galeria", clave=clave, revision=revision, contenido=contenido,
        titulo=titulo, categoria=categoria,
    ))
    db.commit()
    return ficha("galeria", clave, revision, titulo, categoria)
