# CETPRO La Libertad V2 — versión de trabajo

**NO APTO PARA PRODUCCIÓN SIN PRUEBAS E INTEGRACIÓN.**

Este paquete conserva el backend FastAPI y el esquema SQL del repositorio original, incorpora el frontend más reciente del prototipo AI Studio y realiza una primera ronda de mitigaciones de seguridad. La nueva interfaz **todavía utiliza localStorage** para parte de su funcionamiento: los servicios HTTP del proyecto anterior están disponibles en `frontend/src/app/services/`, pero **no están integrados en todas las pantallas**.

## Prioridad de implementación
1. Revocar credenciales publicadas en el GitHub original; no basta con borrar `.env` del ZIP.
2. Configurar `backend/.env` a partir de `.env.example`, con claves NUEVAS y seguras.
3. Crear y probar migraciones de la base de datos en una copia.
4. Completar la integración de todas las pantallas Angular con API y retirar persistencia de estudiantes, pagos y usuarios en `localStorage`.
5. Implementar una transacción robusta para pagos concurrentes, comprobantes únicos y auditoría.
6. Implementar alta/baja administrativa, revocación de sesiones, MFA, backups cifrados y pruebas de restauración.
7. Ejecutar pruebas automatizadas y manuales con datos ficticios.

## Ejecutar backend local
```bash
cd backend
python -m venv .venv
# activar entorno virtual
pip install -r requirements.txt
# copiar .env.example a .env y configurar credenciales seguras
uvicorn main:app --reload
```

## Frontend
```bash
cd frontend
npm install
npm start
```

La URL de API se define como `/api`, por lo que en desarrollo se necesita un proxy Angular o servir frontend y backend bajo el mismo origen.

## Seguridad
El `.env` original fue excluido de este paquete. **No subir secretos al nuevo repositorio.**

## Imágenes del sitio institucional

1. En la base MySQL que usa FastAPI, ejecuta `database/migrations/003_imagenes_institucionales.sql`. Esta migración crea la tabla de imágenes y se puede ejecutar sobre una base existente.
2. Actualiza las dependencias de `backend/requirements.txt` y reinicia el backend. Angular incluye el proxy local de `/api` a `127.0.0.1:8000`. En el servidor, dirige `/api` a FastAPI desde el mismo origen que sirve Angular.
3. En el panel de Directorado abre **Configuración institucional → Imágenes del sitio** y verifica una cuenta activa de Dirección registrada en la tabla `usuarios` con el rol `directorado`. El acceso del prototipo por sí solo no habilita la edición de fotos públicas.
4. Elige **Inicio**, **Nosotros**, **Carreras** o **Galería**. Puedes reemplazar o retirar imágenes en las cuatro secciones y agregar fotos con título y categoría en Galería.

Las imágenes subidas se guardan optimizadas en MySQL y se incluyen al respaldar la base. Se aceptan JPG, PNG y WebP de hasta 5 MB y 24 megapíxeles. Al quitar una foto del personal o de una carrera se conserva la ficha.
