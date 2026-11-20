import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, catchError } from 'rxjs';
import { ApiService } from './api.service';

export interface EstudianteItem {
  dni: string;
  nombres: string;
  apellidos: string;
  apellido_paterno: string;
  apellido_materno: string;
  nombre_completo: string;
  telefono: string;
  email: string;
  domicilio: string;
  departamento?: string;
  provincia?: string;
  distrito?: string;
  carrera?: string;
  turno?: string;
  modulo_numero?: number;
  periodo?: string;
  estado_pago?: string;
  monto_total?: number;
  monto_pagado?: number;
  saldo_pendiente?: number;
  codigo_matricula?: string;
}

export interface CambiarEstadoRequest {
  nuevo_estado: 'ACTIVO' | 'RETIRADO' | 'ELIMINADO';
  motivo: string;
}

@Injectable({
  providedIn: 'root',
})
export class EstudiantesApiService {
  private readonly http = inject(HttpClient);
  private readonly api = inject(ApiService);

  listarActivos(filtros?: { carrera?: string; turno?: string; search?: string }): Observable<EstudianteItem[]> {
    let params = new HttpParams();
    if (filtros) {
      if (filtros.carrera && filtros.carrera !== 'all') params = params.set('carrera', filtros.carrera);
      if (filtros.turno && filtros.turno !== 'all') params = params.set('turno', filtros.turno);
      if (filtros.search) params = params.set('search', filtros.search);
    }

    return this.http
      .get<EstudianteItem[]>(`${this.api.baseUrl}/estudiantes/activos`, {
        headers: this.api.getHeaders(),
        params,
      })
      .pipe(catchError((err) => this.api.handleError(err)));
  }

  obtenerHistorial(dni: string): Observable<any> {
    return this.http
      .get<any>(`${this.api.baseUrl}/estudiantes/${encodeURIComponent(dni.trim())}/historial`, {
        headers: this.api.getHeaders(),
      })
      .pipe(catchError((err) => this.api.handleError(err)));
  }

  cambiarEstado(dni: string, req: CambiarEstadoRequest): Observable<any> {
    return this.http
      .post<any>(`${this.api.baseUrl}/estudiantes/${encodeURIComponent(dni.trim())}/cambiar-estado`, req, {
        headers: this.api.getHeaders(),
      })
      .pipe(catchError((err) => this.api.handleError(err)));
  }

  listarRetiradosEliminados(): Observable<any[]> {
    return this.http
      .get<any[]>(`${this.api.baseUrl}/estudiantes/retirados-eliminados`, {
        headers: this.api.getHeaders(),
      })
      .pipe(catchError((err) => this.api.handleError(err)));
  }

  restaurar(dni: string): Observable<any> {
    return this.http
      .post<any>(`${this.api.baseUrl}/estudiantes/${encodeURIComponent(dni.trim())}/restaurar`, {}, {
        headers: this.api.getHeaders(),
      })
      .pipe(catchError((err) => this.api.handleError(err)));
  }

  eliminarPermanente(dni: string): Observable<any> {
    return this.http
      .delete<any>(`${this.api.baseUrl}/estudiantes/${encodeURIComponent(dni.trim())}/permanente`, {
        headers: this.api.getHeaders(),
      })
      .pipe(catchError((err) => this.api.handleError(err)));
  }

  vaciarPapelera(): Observable<any> {
    return this.http
      .post<any>(`${this.api.baseUrl}/estudiantes/vaciar-papelera`, {}, {
        headers: this.api.getHeaders(),
      })
      .pipe(catchError((err) => this.api.handleError(err)));
  }
}
