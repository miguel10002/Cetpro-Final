import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap, catchError } from 'rxjs';
import { ApiService } from './api.service';

export interface LoginResponse {
  access_token: string;
  token_type: string;
  rol: 'directorado' | 'secretaria';
  nombre_completo: string;
  username: string;
  email: string;
}

export interface UsuarioInfo {
  id: number;
  username: string;
  email: string;
  nombre_completo: string;
  cargo: string;
  rol: string;
  activo: boolean;
}

@Injectable({
  providedIn: 'root',
})
export class AuthApiService {
  private readonly http = inject(HttpClient);
  private readonly api = inject(ApiService);

  readonly currentUser = signal<LoginResponse | null>(this.loadStoredUser());
  readonly isAuthenticated = signal<boolean>(!!this.loadStoredUser());

  private loadStoredUser(): LoginResponse | null {
    if (typeof window === 'undefined' || typeof localStorage === 'undefined') {
      return null;
    }
    try {
      const data = localStorage.getItem('cetpro_auth_user_data');
      return data ? JSON.parse(data) : null;
    } catch {
      return null;
    }
  }

  login(usernameOrEmail: string, password: string): Observable<LoginResponse> {
    const payload = {
      username_or_email: usernameOrEmail.trim(),
      password: password.trim(),
    };

    return this.http
      .post<LoginResponse>(`${this.api.baseUrl}/auth/login`, payload, {
        headers: this.api.getHeaders(),
      })
      .pipe(
        tap((res) => {
          this.api.setToken(res.access_token);
          this.currentUser.set(res);
          this.isAuthenticated.set(true);

          if (typeof window !== 'undefined' && typeof localStorage !== 'undefined') {
            localStorage.setItem('cetpro_auth_user_data', JSON.stringify(res));
            localStorage.setItem('cetpro_auth_session', 'true');
            localStorage.setItem('cetpro_auth_role', res.rol);
          }
        }),
        catchError((err) => this.api.handleError(err))
      );
  }

  logout(): void {
    this.api.clearToken();
    this.currentUser.set(null);
    this.isAuthenticated.set(false);

    if (typeof window !== 'undefined' && typeof localStorage !== 'undefined') {
      localStorage.removeItem('cetpro_auth_user_data');
      localStorage.removeItem('cetpro_auth_session');
      localStorage.removeItem('cetpro_auth_role');
    }
  }

  listarUsuarios(): Observable<UsuarioInfo[]> {
    return this.http
      .get<UsuarioInfo[]>(`${this.api.baseUrl}/auth/usuarios`, {
        headers: this.api.getHeaders(),
      })
      .pipe(catchError((err) => this.api.handleError(err)));
  }
}
