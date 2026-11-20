from .auth import router as auth_router
from .matriculas import router as matriculas_router
from .prematriculas import router as prematriculas_router
from .estudiantes import router as estudiantes_router
from .pagos import router as pagos_router
from .configuracion import router as configuracion_router
from .reportes import router as reportes_router

__all__ = [
    "auth_router",
    "matriculas_router",
    "prematriculas_router",
    "estudiantes_router",
    "pagos_router",
    "configuracion_router",
    "reportes_router",
]
