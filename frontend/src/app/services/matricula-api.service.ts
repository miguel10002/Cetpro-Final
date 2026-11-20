import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, catchError } from 'rxjs';
import { ApiService } from './api.service';

export interface MatriculaPayload {
  dni: string;
  tipo_documento?: string;
  nombres: string;
  apellido_paterno: string;
  apellido_materno: string;
  fecha_nacimiento?: string;
  edad?: number;
  sexo?: string;
  estado_civil?: string;
  grado_instruccion?: string;
  telefono: string;
  email: string;
  domicilio: string;
  departamento?: string;
  provincia?: string;
  distrito?: string;
  carrera_id?: string;
  carrera_nombre: string;
  modulo_numero?: number;
  modulo_nombre?: string;
  turno: string;
  periodo?: string;
  tipo?: string;
  estado_pago?: string;
  monto_pagado?: number;
  metodo_pago?: string;
  codigo_comprobante?: string;
}

export interface MatriculaResponse {
  id: string;
  dni: string;
  carrera_id: string;
  carrera_nombre: string;
  modulo_numero: number;
  modulo_nombre: string;
  turno: string;
  periodo: string;
  fecha_registro: string;
  fecha_inicio_plazo: string;
  fecha_limite_matricula: string;
  monto_total: number;
  monto_pagado: number;
  porcentaje_pagado: number;
  saldo_pendiente: number;
  estado: string;
  estado_pago: string;
  metodo_pago: string;
  codigo_comprobante?: string;
  recibo_caja?: string;
  fecha_pago?: string;
  fecha_aceptacion?: string;
  tipo: string;
  estado_matricula: string;
  estado_estudiante: string;
  motivo_baja?: string;
  nombres?: string;
  apellido_paterno?: string;
  apellido_materno?: string;
  nombre_completo?: string;
  telefono?: string;
  email?: string;
}

export interface PurgaResponse {
  status: string;
  mensaje: string;
  detalle: {
    purgadas_count: number;
    eliminadas: Array<{ id: string; dni: string }>;
    fecha_ejecucion: string;
  };
}

@Injectable({
  providedIn: 'root',
})
export class MatriculaApiService {
  private readonly http = inject(HttpClient);
  private readonly api = inject(ApiService);

  listar(filtros?: {
    carrera?: string;
    turno?: string;
    periodo?: string;
    estado?: string;
    search?: string;
  }): Observable<MatriculaResponse[]> {
    let params = new HttpParams();
    if (filtros) {
      if (filtros.carrera && filtros.carrera !== 'all') params = params.set('carrera', filtros.carrera);
      if (filtros.turno && filtros.turno !== 'all') params = params.set('turno', filtros.turno);
      if (filtros.periodo && filtros.periodo !== 'all') params = params.set('periodo', filtros.periodo);
      if (filtros.estado && filtros.estado !== 'all') params = params.set('estado', filtros.estado);
      if (filtros.search) params = params.set('search', filtros.search);
    }

    return this.http
      .get<MatriculaResponse[]>(`${this.api.baseUrl}/matriculas`, {
        headers: this.api.getHeaders(),
        params,
      })
      .pipe(catchError((err) => this.api.handleError(err)));
  }

  obtenerPorIdODni(idODni: string): Observable<MatriculaResponse> {
    return this.http
      .get<MatriculaResponse>(`${this.api.baseUrl}/matriculas/${encodeURIComponent(idODni.trim())}`, {
        headers: this.api.getHeaders(),
      })
      .pipe(catchError((err) => this.api.handleError(err)));
  }

  registrar(data: MatriculaPayload): Observable<MatriculaResponse> {
    return this.http
      .post<MatriculaResponse>(`${this.api.baseUrl}/matriculas`, data, {
        headers: this.api.getHeaders(),
      })
      .pipe(catchError((err) => this.api.handleError(err)));
  }

  actualizar(id: string, data: Partial<MatriculaPayload>): Observable<MatriculaResponse> {
    return this.http
      .put<MatriculaResponse>(`${this.api.baseUrl}/matriculas/${encodeURIComponent(id)}`, data, {
        headers: this.api.getHeaders(),
      })
      .pipe(catchError((err) => this.api.handleError(err)));
  }

  eliminar(id: string): Observable<{ status: string; message: string }> {
    return this.http
      .delete<{ status: string; message: string }>(`${this.api.baseUrl}/matriculas/${encodeURIComponent(id)}`, {
        headers: this.api.getHeaders(),
      })
      .pipe(catchError((err) => this.api.handleError(err)));
  }

  purgarVencidas(): Observable<PurgaResponse> {
    return this.http
      .post<PurgaResponse>(`${this.api.baseUrl}/matriculas/purgar-vencidas`, {}, {
        headers: this.api.getHeaders(),
      })
      .pipe(catchError((err) => this.api.handleError(err)));
  }

  validarPrematricula(dni: string): Observable<any> {
    return this.http
      .post<any>(`${this.api.baseUrl}/prematriculas/validar`, { dni: dni.trim() }, {
        headers: this.api.getHeaders(),
      })
      .pipe(catchError((err) => this.api.handleError(err)));
  }
}
