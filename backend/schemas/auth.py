from pydantic import BaseModel, EmailStr
from typing import Optional

class LoginRequest(BaseModel):
    username_or_email: str
    password: str

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    rol: str
    nombre_completo: str
    username: str
    email: str

class UsuarioOut(BaseModel):
    id: int
    username: str
    email: str
    nombre_completo: str
    cargo: str
    rol: str
    activo: bool

    class Config:
        from_attributes = True
