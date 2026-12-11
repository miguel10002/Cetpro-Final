import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, Injector, afterNextRender, computed, inject, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Observable, finalize } from 'rxjs';
import { ImagenesService, type ImagenInstitucional, type SeccionImagen } from '../../../../services/imagenes.service';
import { AuthApiService } from '../../../../services/auth-api.service';
import { OFFICIAL_CAREERS } from '../../../carreras/carreras.data';
import { CATEGORIAS_GALERIA, GALLERY_ITEMS, type CategoriaGaleria } from '../../../galeria/galeria.data';
import { HERO_SLIDES } from '../../../inicio/slides.data';
import { DIRECTOR_DATA, DOCENTES_LIST, SECRETARIADO_LIST } from '../../../nosotros/team.data';

interface EspacioImagen {
  clave: string;
  titulo: string;
  url: string | null;
}

interface GrupoImagenes {
  titulo: string;
  categoria?: CategoriaGaleria;
  espacios: EspacioImagen[];
}

const ESPACIOS: Record<SeccionImagen, GrupoImagenes[]> = {
  inicio: [{
    titulo: 'Carrusel de Inicio',
    espacios: HERO_SLIDES.map(({ id, kicker, image }) => ({ clave: id, titulo: kicker, url: image })),
  }],
  nosotros: [
    { titulo: 'Dirección', espacios: [{ clave: DIRECTOR_DATA.id, titulo: DIRECTOR_DATA.nombre, url: DIRECTOR_DATA.fotoUrl }] },
    { titulo: 'Secretariado', espacios: SECRETARIADO_LIST.map(({ id, cargo, fotoUrl }) => ({ clave: id, titulo: cargo, url: fotoUrl })) },
    { titulo: 'Docentes', espacios: DOCENTES_LIST.map(({ id, nombre, fotoUrl }) => ({ clave: id, titulo: nombre, url: fotoUrl })) },
  ],
  carreras: [{
    titulo: 'Programas de estudio',
    espacios: OFFICIAL_CAREERS.map(({ id, nombre, imagen }) => ({ clave: id, titulo: nombre, url: imagen })),
  }],
  galeria: (Object.keys(CATEGORIAS_GALERIA) as CategoriaGaleria[]).map((categoria) => ({
    titulo: CATEGORIAS_GALERIA[categoria],
    categoria,
    espacios: GALLERY_ITEMS.filter((foto) => foto.category === categoria)
      .map(({ id, title, image }) => ({ clave: id, titulo: title, url: image })),
  })),
};

@Component({
  selector: 'app-imagenes-institucionales',
  templateUrl: './imagenes.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ImagenesInstitucionalesComponent {
  private readonly servicio = inject(ImagenesService);
  private readonly auth = inject(AuthApiService);
  private token: string | null = null;
  private readonly destroyRef = inject(DestroyRef);
  private readonly injector = inject(Injector);
  private readonly panelAccion = viewChild<ElementRef<HTMLElement>>('panelAccion');
  private readonly registros = signal<ImagenInstitucional[]>([]);

  readonly secciones: { id: SeccionImagen; titulo: string }[] = [
    { id: 'inicio', titulo: 'Inicio' },
    { id: 'nosotros', titulo: 'Nosotros' },
    { id: 'carreras', titulo: 'Carreras' },
    { id: 'galeria', titulo: 'Galería' },
  ];
  readonly categorias = Object.entries(CATEGORIAS_GALERIA);
  readonly seccion = signal<SeccionImagen>('inicio');
  readonly estado = signal<'acceso' | 'cargando' | 'listo' | 'error'>('acceso');
  readonly ocupado = signal(false);
  readonly error = signal('');
  readonly aviso = signal('');
  readonly editor = signal<EspacioImagen | 'nueva' | null>(null);
  readonly porQuitar = signal<EspacioImagen | null>(null);
  readonly archivo = signal<File | null>(null);
  readonly vistaPrevia = signal<string | null>(null);
  readonly grupos = computed(() => {
    const seccion = this.seccion();
    const registros = this.registros().filter((fila) => fila.seccion === seccion);
    return ESPACIOS[seccion].map((grupo) => {
      const existentes = grupo.espacios.map((espacio) => {
        const fila = registros.find(({ clave }) => clave === espacio.clave);
        return fila ? { ...espacio, url: fila.url } : espacio;
      });
      const nuevas = grupo.categoria
        ? registros.flatMap((fila) => fila.titulo && fila.categoria === grupo.categoria
          ? [{ clave: fila.clave, titulo: fila.titulo, url: fila.url }]
          : [])
        : [];
      return { ...grupo, espacios: [...existentes, ...nuevas] };
    }).filter((grupo) => grupo.espacios.length > 0);
  });

  constructor() {
    this.destroyRef.onDestroy(() => this.limpiarArchivo());
  }

  acceder(usuario: string, clave: string): void {
    if (this.ocupado() || !usuario.trim() || !clave) return;
    this.error.set('');
    this.ocupado.set(true);
    this.auth.solicitarToken(usuario, clave).pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => this.ocupado.set(false))
    ).subscribe({
      next: (sesion) => {
        if (sesion.rol !== 'directorado') {
          this.error.set('Usa una cuenta de Dirección para gestionar las imágenes.');
          return;
        }
        this.token = sesion.access_token;
        this.cargar();
      },
      error: (error: HttpErrorResponse) => {
        this.error.set(error.status === 401 || error.status === 403
          ? 'No se pudo verificar la cuenta de Dirección.'
          : this.mensajeError(error));
      },
    });
  }

  cerrarAcceso(): void {
    this.token = null;
    this.registros.set([]);
    this.estado.set('acceso');
    this.aviso.set('');
    this.cancelar();
  }

  cargar(): void {
    if (!this.token) return;
    this.estado.set('cargando');
    this.error.set('');
    this.servicio.listarGestion(this.token).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (registros) => {
        this.registros.set(registros);
        this.estado.set('listo');
      },
      error: (error: HttpErrorResponse) => {
        this.estado.set('error');
        this.manejarErrorGestion(error);
      },
    });
  }

  cambiarSeccion(seccion: SeccionImagen): void {
    this.cancelar();
    this.aviso.set('');
    this.seccion.set(seccion);
  }

  editar(espacio: EspacioImagen | 'nueva'): void {
    this.cancelar();
    this.aviso.set('');
    this.editor.set(espacio);
    this.enfocarAccion();
  }

  confirmarQuitar(espacio: EspacioImagen): void {
    this.cancelar();
    this.aviso.set('');
    this.porQuitar.set(espacio);
    this.enfocarAccion();
  }

  seleccionarArchivo(evento: Event): void {
    const control = evento.target as HTMLInputElement;
    this.limpiarArchivo();
    this.error.set('');
    const archivo = control.files?.[0];
    if (!archivo) return;
    if (archivo.size > 5 * 1024 * 1024) {
      this.error.set('La imagen debe pesar como máximo 5 MB.');
      control.value = '';
      return;
    }
    this.archivo.set(archivo);
    this.vistaPrevia.set(URL.createObjectURL(archivo));
  }

  guardar(titulo = '', categoria = ''): void {
    const archivo = this.archivo();
    const editor = this.editor();
    if (!this.token || !archivo || !editor || this.ocupado()) return;
    const seccion = this.seccion();
    if (editor === 'nueva') {
      if (!titulo.trim() || !Object.hasOwn(CATEGORIAS_GALERIA, categoria)) {
        this.error.set('Escribe un título y selecciona una categoría.');
        return;
      }
      this.ejecutar(this.servicio.agregarGaleria(this.token, archivo, titulo.trim(), categoria as CategoriaGaleria), 'Foto agregada a la galería.');
      return;
    }
    this.ejecutar(this.servicio.reemplazar(this.token, seccion, editor.clave, archivo), 'Imagen guardada.');
  }

  quitar(): void {
    const espacio = this.porQuitar();
    if (!this.token || !espacio || this.ocupado()) return;
    this.ejecutar(this.servicio.quitar(this.token, this.seccion(), espacio.clave), 'Imagen retirada del sitio público.');
  }

  cancelar(): void {
    this.editor.set(null);
    this.porQuitar.set(null);
    this.error.set('');
    this.limpiarArchivo();
  }

  private mensajeError(error: HttpErrorResponse): string {
    const detalle = error.error?.detail;
    return typeof detalle === 'string'
      ? detalle
      : 'No se pudo procesar la solicitud. Comprueba la conexión con el servidor e inténtalo de nuevo.';
  }

  private manejarErrorGestion(error: HttpErrorResponse): void {
    if (error.status === 401 || error.status === 403) {
      this.cerrarAcceso();
      this.error.set('El acceso de Dirección venció o ya no está autorizado. Vuelve a verificar tu cuenta.');
      return;
    }
    this.error.set(this.mensajeError(error));
  }

  private enfocarAccion(): void {
    afterNextRender(() => this.panelAccion()?.nativeElement.focus(), { injector: this.injector });
  }

  private limpiarArchivo(): void {
    const vista = this.vistaPrevia();
    if (vista) URL.revokeObjectURL(vista);
    this.vistaPrevia.set(null);
    this.archivo.set(null);
  }

  private ejecutar(operacion: Observable<ImagenInstitucional>, aviso: string): void {
    this.ocupado.set(true);
    this.error.set('');
    operacion.pipe(takeUntilDestroyed(this.destroyRef), finalize(() => this.ocupado.set(false))).subscribe({
      next: (fila) => {
        this.registros.update((registros) => [
          ...registros.filter((r) => r.seccion !== fila.seccion || r.clave !== fila.clave),
          fila,
        ]);
        this.cancelar();
        this.aviso.set(aviso);
      },
      error: (error: HttpErrorResponse) => this.manejarErrorGestion(error),
    });
  }
}
