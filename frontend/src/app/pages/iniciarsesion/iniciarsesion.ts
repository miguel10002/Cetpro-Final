import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { INSTITUTIONAL_LOGO } from '../../components/header/header';
import {
  AdminUserAccount,
  UserRole,
  validarCredencialesLogin,
} from './dashboard-directivo/usuarios-administrativos/usuarios-administrativos';
import { MatriculaService } from '../../services/matricula.service';

export { validarCredencialesLogin };

@Component({
  selector: 'app-iniciarsesion',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './iniciarsesion.html',
  styleUrl: './iniciarsesion.css',
})
export class IniciarsesionComponent {
  private readonly router = inject(Router);
  readonly matriculaService = inject(MatriculaService);

  readonly logo = INSTITUTIONAL_LOGO;
  readonly role = signal<UserRole>('secretaria');
  email = 'secretaria';
  password = '••••••••••••';
  readonly showPassword = signal<boolean>(false);
  rememberMe = true;
  readonly loading = signal<boolean>(false);
  readonly loginError = signal<string | null>(null);

  selectRole(newRole: UserRole): void {
    this.role.set(newRole);
    this.loginError.set(null);
    if (newRole === 'directorado') {
      this.email = 'director@cetprolalibertad.edu.pe';
      this.password = '••••••••••••';
    } else {
      this.email = 'secretaria';
      this.password = '••••••••••••';
    }
  }

  togglePassword(): void {
    this.showPassword.update((v) => !v);
  }

  handleLogin(): void {
    this.loginError.set(null);
    this.loading.set(true);

    const auth = this.matriculaService.authenticateUser(
      this.role(),
      this.email,
      this.password
    );

    this.loading.set(false);

    if (!auth.ok) {
      this.loginError.set(auth.error || 'Credenciales inválidas.');
      return;
    }

    if (this.role() === 'directorado') {
      this.matriculaService.directoradoViewMode.set('menu');
      this.router.navigate(['/iniciarsesion/dashboard-directivo']);
    } else {
      this.matriculaService.directoradoViewMode.set('sistema');
      this.router.navigate(['/iniciarsesion/dashboard-secretariado/matriculas']);
    }

    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  handleGoogleLogin(): void {
    this.handleLogin();
  }

  navigateTo(path: string): void {
    this.router.navigate([path]);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }
}
