import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, catchError } from 'rxjs';
import { ApiService } from './api.service';

export interface TurnoItem {
  id: number;
  nombre: string;
  horario: string;
  activo: boolean;
  descripcion?: string;
}

export interface PeriodoItem {
  id: number;
  codigo: string;
  nombre: string;
  fecha_inicio: string;
  fecha_cierre: string;
  plazo_dias_reserva: number;
  activo: boolean;
}

export interface CostoItem {
  id: number;
  concepto: string;
  costo_total: number;
  pago_parcial_permitido: boolean;
  porcentaje_parcial: number;
  monto_parcial: number;
  moneda: string;
  activo: boolean;
}

@Injectable({
  providedIn: 'root',
})
export class ConfiguracionApiService {
  private readonly http = inject(HttpClient);
  private readonly api = inject(ApiService);

  listarTurnos(): Observable<TurnoItem[]> {
    return this.http
      .get<TurnoItem[]>(`${this.api.baseUrl}/config/turnos`, {
        headers: this.api.getHeaders(),
      })
      .pipe(catchError((err) => this.api.handleError(err)));
  }

  toggleTurno(id: number): Observable<TurnoItem> {
    return this.http
      .patch<TurnoItem>(`${this.api.baseUrl}/config/turnos/${id}/toggle`, {}, {
        headers: this.api.getHeaders(),
      })
      .pipe(catchError((err) => this.api.handleError(err)));
  }

  listarPeriodos(): Observable<PeriodoItem[]> {
    return this.http
      .get<PeriodoItem[]>(`${this.api.baseUrl}/config/periodos`, {
        headers: this.api.getHeaders(),
      })
      .pipe(catchError((err) => this.api.handleError(err)));
  }

  obtenerCostos(): Observable<CostoItem> {
    return this.http
      .get<CostoItem>(`${this.api.baseUrl}/config/costos`, {
        headers: this.api.getHeaders(),
      })
      .pipe(catchError((err) => this.api.handleError(err)));
  }

  actualizarCostos(payload: { costo_total: number; plazo_dias_reserva?: number; pago_parcial_permitido?: boolean }): Observable<CostoItem> {
    return this.http
      .put<CostoItem>(`${this.api.baseUrl}/config/costos`, payload, {
        headers: this.api.getHeaders(),
      })
      .pipe(catchError((err) => this.api.handleError(err)));
  }

  listarCarreras(): Observable<any[]> {
    return this.http
      .get<any[]>(`${this.api.baseUrl}/config/carreras`, {
        headers: this.api.getHeaders(),
      })
      .pipe(catchError((err) => this.api.handleError(err)));
  }
}
