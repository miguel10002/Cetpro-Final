import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, catchError } from 'rxjs';
import { ApiService } from './api.service';

export interface PagoCreatePayload {
  matricula_id: string;
  monto_abonado: number;
  porcentaje: number;
  codigo_comprobante?: string;
  metodo_pago?: string;
  cajero_usuario?: string;
}

export interface PagoResponse {
  id: number;
  codigo_comprobante: string;
  matricula_id: string;
  dni_estudiante: string;
  nombre_estudiante: string;
  carrera: string;
  modulo_numero: number;
  periodo: string;
  monto_abonado: number;
  porcentaje: number;
  saldo_restante: number;
  metodo_pago: string;
  cajero_usuario: string;
  fecha_hora_pago?: string;
}

@Injectable({
  providedIn: 'root',
})
export class CajaApiService {
  private readonly http = inject(HttpClient);
  private readonly api = inject(ApiService);

  registrarPago(payload: PagoCreatePayload): Observable<PagoResponse> {
    return this.http
      .post<PagoResponse>(`${this.api.baseUrl}/pagos/registrar`, payload, {
        headers: this.api.getHeaders(),
      })
      .pipe(catchError((err) => this.api.handleError(err)));
  }

  listarPagos(): Observable<PagoResponse[]> {
    return this.http
      .get<PagoResponse[]>(`${this.api.baseUrl}/pagos`, {
        headers: this.api.getHeaders(),
      })
      .pipe(catchError((err) => this.api.handleError(err)));
  }
}
