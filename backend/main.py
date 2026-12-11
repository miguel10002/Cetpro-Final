import os
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from database import engine, Base
from routers.imagenes import router as imagenes_router
from routers import (
    auth_router,
    matriculas_router,
    prematriculas_router,
    estudiantes_router,
    pagos_router,
    configuracion_router,
    reportes_router
)

# Inicializar aplicación FastAPI limpia y minimalista
app = FastAPI(
    title="CETPRO 'La Libertad' - Sistema de Matrícula API",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc"
)

# Configuración de CORS para permitir conexiones desde Angular y navegadores locales
app.add_middleware(
    CORSMiddleware,
    allow_origins=[x.strip() for x in os.getenv("CORS_ORIGINS", "http://localhost:4200,http://localhost:3000").split(",") if x.strip()],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Registrar los Routers de la aplicación
app.include_router(auth_router)
app.include_router(matriculas_router)
app.include_router(prematriculas_router)
app.include_router(estudiantes_router)
app.include_router(pagos_router)
app.include_router(configuracion_router)
app.include_router(reportes_router)
app.include_router(imagenes_router)

@app.get("/", tags=["🌐 Estado de la API"])
def root():
    return {
        "status": "online",
        "app": "CETPRO La Libertad - Backend API",
        "version": "1.0.0",
        "docs": "/docs",
        "database": "cetpro_la_libertad_db (MySQL)"
    }

@app.get("/api/health", tags=["🌐 Estado de la API"])
def health_check():
    return {"status": "healthy", "service": "fastapi", "port": 8000}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
