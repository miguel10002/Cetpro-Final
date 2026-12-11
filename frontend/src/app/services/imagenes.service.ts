import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { tap } from 'rxjs';
import { ApiService } from './api.service';
import type { GalleryItem } from '../pages/galeria/galeria.data';

export type SeccionImagen = 'inicio' | 'nosotros' | 'carreras' | 'galeria';

export interface ImagenInstitucional {
  seccion: SeccionImagen;
  clave: string;
  url: string | null;
  titulo: string | null;
  categoria: GalleryItem['category'] | null;
}

@Injectable({ providedIn: 'root' })
export class ImagenesService {
  private readonly http = inject(HttpClient);
  private readonly api = inject(ApiService);
  private readonly base = this.api.baseUrl + '/imagenes';
  private readonly publicadasPorSeccion = signal<Record<string, ImagenInstitucional>>({});
  private solicitud = 0;

  constructor() {
    this.actualizarPublicadas();
    inject(Router).events.subscribe((event) => {
      if (event instanceof NavigationEnd && /^\/(inicio|nosotros|carreras|galeria)(\/|\?|#|$)/.test(event.urlAfterRedirects)) {
        this.actualizarPublicadas();
      }
    });
  }

  private actualizarPublicadas(): void {
    const solicitudActual = ++this.solicitud;
    this.http.get<ImagenInstitucional[]>(this.base).subscribe({
      next: (fotos) => {
        if (solicitudActual === this.solicitud) {
          this.publicadasPorSeccion.set(
            Object.fromEntries(fotos.map((foto) => [foto.seccion + '/' + foto.clave, foto]))
          );
        }
      },
      error: () => {
        // Conservar la última lista disponible mientras el servidor se recupera.
      },
    });
  }

  url(seccion: SeccionImagen, clave: string, original: string | null): string | null {
    const foto = this.publicadasPorSeccion()[seccion + '/' + clave];
    return foto ? foto.url : original;
  }

  fotosNuevasGaleria(): ImagenInstitucional[] {
    return Object.values(this.publicadasPorSeccion()).filter(
      (foto) => foto.seccion === 'galeria' && foto.titulo && foto.url
    );
  }

  private headersGestion(token: string): HttpHeaders {
    return new HttpHeaders({ Authorization: 'Bearer ' + token });
  }

  listarGestion(token: string) {
    return this.http.get<ImagenInstitucional[]>(this.base + '/gestion', {
      headers: this.headersGestion(token),
    });
  }

  reemplazar(token: string, seccion: SeccionImagen, clave: string, archivo: File) {
    const formulario = new FormData();
    formulario.append('archivo', archivo);
    return this.http.put<ImagenInstitucional>(this.base + '/gestion/' + seccion + '/' + clave, formulario, {
      headers: this.headersGestion(token),
    }).pipe(tap(() => this.actualizarPublicadas()));
  }

  quitar(token: string, seccion: SeccionImagen, clave: string) {
    return this.http.delete<ImagenInstitucional>(this.base + '/gestion/' + seccion + '/' + clave, {
      headers: this.headersGestion(token),
    }).pipe(tap(() => this.actualizarPublicadas()));
  }

  agregarGaleria(token: string, archivo: File, titulo: string, categoria: GalleryItem['category']) {
    const formulario = new FormData();
    formulario.append('archivo', archivo);
    formulario.append('titulo', titulo);
    formulario.append('categoria', categoria);
    return this.http.post<ImagenInstitucional>(this.base + '/gestion/galeria', formulario, {
      headers: this.headersGestion(token),
    }).pipe(tap(() => this.actualizarPublicadas()));
  }
}
