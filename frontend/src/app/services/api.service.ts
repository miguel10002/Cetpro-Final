import { Injectable, inject, signal } from '@angular/core';
import { HttpClient, HttpHeaders, HttpErrorResponse } from '@angular/common/http';
import { Observable, catchError, throwError, tap, of, map } from 'rxjs';

export const API_BASE_URL = '/api';

@Injectable({
  providedIn: 'root',
})
export class ApiService {
  private readonly http = inject(HttpClient);
  readonly baseUrl = API_BASE_URL;

  // Estado reactivo de conexión con el backend FastAPI
  readonly backendOnline = signal<boolean>(false);
  readonly lastHealthCheck = signal<string | null>(null);

  constructor() {
    this.checkHealth();
  }

  getHeaders(): HttpHeaders {
    let headers = new HttpHeaders({
      'Content-Type': 'application/json',
      'Accept': 'application/json',
    });

    const token = this.getToken();
    if (token) {
      headers = headers.set('Authorization', `Bearer ${token}`);
    }

    return headers;
  }

  getToken(): string | null {
    if (typeof window === 'undefined' || typeof localStorage === 'undefined') {
      return null;
    }
    return localStorage.getItem('cetpro_auth_token');
  }

  setToken(token: string): void {
    if (typeof window !== 'undefined' && typeof localStorage !== 'undefined') {
      localStorage.setItem('cetpro_auth_token', token);
    }
  }

  clearToken(): void {
    if (typeof window !== 'undefined' && typeof localStorage !== 'undefined') {
      localStorage.removeItem('cetpro_auth_token');
    }
  }

  checkHealth(): Observable<boolean> {
    return this.http.get<{ status: string }>(`${this.baseUrl}/health`).pipe(
      map(() => true),
      tap(() => {
        this.backendOnline.set(true);
        this.lastHealthCheck.set(new Date().toLocaleTimeString());
      }),
      catchError(() => {
        this.backendOnline.set(false);
        return of(false);
      })
    );
  }

  handleError(error: HttpErrorResponse): Observable<never> {
    let errorMessage = 'Error desconocido en el servidor';
    if (error.error instanceof ErrorEvent) {
      // Error del lado del cliente
      errorMessage = `Error de conexión: ${error.error.message}`;
    } else {
      // Error devuelto por FastAPI
      if (error.error?.detail) {
        errorMessage = typeof error.error.detail === 'string'
          ? error.error.detail
          : JSON.stringify(error.error.detail);
      } else if (error.status === 0) {
        errorMessage = 'No se pudo conectar con el servidor Backend (http://localhost:8000). Verifique que FastAPI esté ejecutándose.';
      } else {
        errorMessage = `Error ${error.status}: ${error.statusText || 'Error en la petición'}`;
      }
    }
    console.warn('[ApiService Error]:', errorMessage);
    return throwError(() => new Error(errorMessage));
  }
}
