import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterOutlet } from '@angular/router';
import { HeaderComponent } from './components/header/header';
import { FooterComponent } from './components/footer/footer';
import { FloatingbuttonsComponent } from './components/floatingbuttons/floatingbuttons';
import { MatriculaService } from './services/matricula.service';

@Component({
  selector: 'app-root',
  imports: [
    CommonModule,
    RouterOutlet,
    HeaderComponent,
    FooterComponent,
    FloatingbuttonsComponent,
  ],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  readonly svc = inject(MatriculaService);
  private readonly router = inject(Router);

  isDashboardRoute(): boolean {
    return this.router.url.startsWith('/iniciarsesion/dashboard');
  }

  isAuthOrDashboardRoute(): boolean {
    return this.router.url.startsWith('/iniciarsesion');
  }

  getViewportContainerClass(): string {
    const mode = this.svc.deviceWidth();
    if (mode === 'desktop') {
      return 'max-w-[1440px] mx-auto shadow-2xl border-x border-[#bec9c5]/40';
    }
    if (mode === 'tablet') {
      return 'max-w-[768px] mx-auto shadow-2xl border-x-4 border-[#00433b]/30 my-4 rounded-2xl overflow-hidden';
    }
    if (mode === 'mobile') {
      return 'max-w-[390px] mx-auto shadow-2xl border-x-4 border-[#00433b]/40 my-4 rounded-3xl overflow-hidden';
    }
    return 'w-full';
  }
}
