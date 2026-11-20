import os
from datetime import datetime, timedelta, timezone
from jose import jwt, JWTError
from passlib.context import CryptContext
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.orm import Session
from database import get_db
from models.usuario import Usuario

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
bearer = HTTPBearer(auto_error=True)
ALGORITHM = "HS256"

def _secret():
    key = os.getenv("SECRET_KEY", "")
    if len(key) < 32:
        raise RuntimeError("Configure SECRET_KEY de al menos 32 caracteres")
    return key

def verify_password(plain_password: str, hashed: str) -> bool:
    try:
        return pwd_context.verify(plain_password, hashed)
    except (ValueError, TypeError):
        return False

def get_password_hash(password: str) -> str:
    return pwd_context.hash(password)

def create_access_token(data: dict, expires_delta: timedelta = None) -> str:
    payload = data.copy()
    ttl = expires_delta or timedelta(minutes=int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "60")))
    payload.update({"exp": datetime.now(timezone.utc) + ttl})
    return jwt.encode(payload, _secret(), algorithm=ALGORITHM)

def current_user(credentials: HTTPAuthorizationCredentials = Depends(bearer), db: Session = Depends(get_db)) -> Usuario:
    try:
        payload = jwt.decode(credentials.credentials, _secret(), algorithms=[ALGORITHM])
        uid = int(payload.get("id"))
    except (JWTError, TypeError, ValueError):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Sesión inválida o vencida")
    user = db.query(Usuario).filter(Usuario.id == uid, Usuario.activo.is_(True)).first()
    if not user:
        raise HTTPException(status_code=401, detail="Cuenta desactivada o inexistente")
    return user

def require_roles(*roles):
    def check(user: Usuario = Depends(current_user)) -> Usuario:
        if user.rol not in roles:
            raise HTTPException(status_code=403, detail="No tiene permisos para esta operación")
        return user
    return check
