from services.auth_service import require_roles
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from datetime import datetime
from database import get_db
from models.usuario import Usuario
from schemas.auth import LoginRequest, TokenResponse, UsuarioOut
from services.auth_service import verify_password, create_access_token

router = APIRouter(prefix="/api/auth", tags=["🔐 Autenticación & Usuarios"])

@router.post("/login", response_model=TokenResponse)
def login(creds: LoginRequest, db: Session = Depends(get_db)):
    identifier = creds.username_or_email.strip()
    
    # Buscar por email o username
    user = db.query(Usuario).filter(
        (Usuario.email == identifier) | (Usuario.username == identifier)
    ).first()

    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Credenciales incorrectas: Usuario o correo no registrado."
        )

    if not verify_password(creds.password, user.password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Credenciales incorrectas: Contraseña no válida."
        )

    if not user.activo:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Cuenta desactivada: Comuníquese con la Dirección General del CETPRO."
        )

    # Actualizar fecha de último acceso
    user.ultimo_acceso = datetime.now()
    db.commit()

    # Generar Token JWT
    token_data = {
        "sub": user.username,
        "email": user.email,
        "rol": user.rol,
        "id": user.id
    }
    access_token = create_access_token(data=token_data)

    return TokenResponse(
        access_token=access_token,
        token_type="bearer",
        rol=user.rol,
        nombre_completo=user.nombre_completo,
        username=user.username,
        email=user.email
    )

@router.get("/usuarios", response_model=list[UsuarioOut], dependencies=[Depends(require_roles('directorado'))])
def listar_usuarios(db: Session = Depends(get_db)):
    return db.query(Usuario).all()
