import { Component, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { INSTITUTIONAL_LOGO } from '../../../components/header/header';
import { esMatriculaAceptada } from '../dashboard-secretariado/matriculas/matriculas';
import { MatriculaService } from '../../../services/matricula.service';
import { PeriodosMatriculaComponent } from './periodos-matricula/periodos-matricula';
import { CarrerasModulosComponent } from './carreras-modulos/carreras-modulos';
import { TurnosComponent } from './turnos/turnos';
import { CostosMatriculaComponent } from './costos-matricula/costos-matricula';
import { UsuariosAdministrativosComponent } from './usuarios-administrativos/usuarios-administrativos';

import { ImagenesInstitucionalesComponent } from './imagenes/imagenes';

export type ConfigSection = 'periodos' | 'carreras' | 'turnos' | 'costos' | 'usuarios' | 'imagenes';

@Component({
  selector: 'app-dashboard-directivo',
  standalone: true,
  imports: [
    CommonModule,
    PeriodosMatriculaComponent,
    CarrerasModulosComponent,
    TurnosComponent,
    CostosMatriculaComponent,
    UsuariosAdministrativosComponent,
    ImagenesInstitucionalesComponent,
  ],
  templateUrl: './dashboard-directivo.html',
  styleUrl: './dashboard-directivo.css',
})
export class DashboardDirectivoComponent {
  readonly svc = inject(MatriculaService);
  private readonly router = inject(Router);
  readonly logo = INSTITUTIONAL_LOGO;

  readonly activeSection = signal<ConfigSection>('periodos');

  readonly totalMatriculas = computed(
    () => this.svc.activeMatriculas().filter((r) => (r.moduloNumero || 1) === 1).length
  );
  readonly totalPagadas = computed(
    () => this.svc.activeMatriculas().filter((r) => esMatriculaAceptada(r)).length
  );
  readonly totalEstudiantesActivos = computed(() => this.svc.uniqueStudents().length);
  readonly totalRetirados = computed(() => this.svc.retiredOrDeletedStudents().length);
  readonly totalPrematriculas = computed(
    () =>
      this.svc
        .activeMatriculas()
        .filter((r) => r.esPrematricula || r.tipo === 'PREMATRICULA' || (r.moduloNumero || 1) >= 2).length
  );

  setSection(sec: ConfigSection): void {
    this.activeSection.set(sec);
  }

  irAConfiguraciones(section: ConfigSection = 'periodos'): void {
    this.activeSection.set(section);
    this.svc.directoradoViewMode.set('configuracion');
  }

  volverAlMenuDirectorado(): void {
    this.svc.directoradoViewMode.set('menu');
  }

  irASistemaMatricula(): void {
    this.svc.directoradoViewMode.set('sistema-matricula');
    this.router.navigate(['/iniciarsesion/dashboard-secretariado/matriculas']);
  }

  logout(): void {
    this.svc.logout();
    this.router.navigate(['/inicio']);
  }
}
