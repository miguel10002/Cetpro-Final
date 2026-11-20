# CETPRO La Libertad - Ayacucho (Angular 21)

Sistema Académico, Portal Institucional, Ficha de Matrícula, Prematrícula y Dashboard Administrativo del **CETPRO "La Libertad" - Huamanga, Ayacucho**, migrado íntegramente a **Angular 21** utilizando **Standalone Components**, **Tailwind CSS** y **jsPDF**.

## Requisitos e Instalación

```bash
npm install
ng serve
```

La aplicación estará disponible en `http://localhost:4200/` (o `http://localhost:3000/` mediante `npm run dev`).

## Estructura del Proyecto

- `src/app/components/header`: Navegación institucional fija y menú móvil.
- `src/app/components/footer`: Pie de página institucional con enlaces rápidos y acreditación MINEDU.
- `src/app/components/floatingbuttons`: Botones flotantes oficiales de WhatsApp (908911594) y Facebook.
- `src/app/pages/inicio`: Portada principal, métricas, pilares institucionales, programas destacados, cronograma y mapa interactivo.
- `src/app/pages/nosotros`: Reseña histórica (R.M. N° 2837 - 1968), misión, visión y valores institucionales.
- `src/app/pages/carreras`: Catálogo filtrable de las 10 carreras oficiales y sus 10 sub-rutas de especialidades (`carrera-1` a `carrera-10`).
- `src/app/pages/galeria`: Galería interactiva de talleres con visor Lightbox y navegación por teclado.
- `src/app/pages/matricula`: Formulario paso a paso de matrícula regular con validación de documento único y descarga de PDFs (`jsPDF`).
- `src/app/pages/prematricula`: Verificación estricta de continuidad modular por DNI y generación de prematrícula.
- `src/app/pages/iniciarsesion`: Inicio de sesión por rol (`Secretaría` / `Directorado`) y panel `dashboard` con sub-rutas (`matriculas`, `matriculas-pagadas`, `estudiantes-activos`, `retirados-eliminados`, `prematriculas`, `reportes`).
