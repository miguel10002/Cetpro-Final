import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { MatriculaService } from '../../services/matricula.service';

export const INSTITUTIONAL_LOGO = '/imagenes/institucion/logo-cetpro.png';

@Component({
  selector: 'app-header',
  imports: [CommonModule],
  templateUrl: './header.html',
  styleUrl: './header.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(window:scroll)': 'onWindowScroll()',
  },
})
export class HeaderComponent {
  private readonly router = inject(Router);
  readonly matriculaService = inject(MatriculaService);
  readonly logo = INSTITUTIONAL_LOGO;
  readonly mobileMenuOpen = signal(false);
  readonly isScrolled = signal(false);

  onWindowScroll(): void {
    if (typeof window !== 'undefined') {
      this.isScrolled.set(window.scrollY > 16);
    }
  }

  isRouteActive(segment: string): boolean {
    const url = this.router.url.split('?')[0];
    if (segment === 'inicio') {
      return url === '/' || url === '/inicio';
    }
    if (segment === 'carreras') {
      return url.startsWith('/carreras');
    }
    if (segment === 'matricula') {
      return url.startsWith('/matricula');
    }
    if (segment === 'iniciarsesion') {
      return url.startsWith('/iniciarsesion');
    }
    return url === `/${segment}`;
  }

  toggleMobileMenu(): void {
    this.mobileMenuOpen.update((v) => !v);
  }

  handleNav(path: string): void {
    this.mobileMenuOpen.set(false);
    this.router.navigate([path]);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }
}
