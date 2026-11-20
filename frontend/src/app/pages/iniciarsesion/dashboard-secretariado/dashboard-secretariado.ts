import { Component, inject, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterOutlet } from '@angular/router';
import { INSTITUTIONAL_LOGO } from '../../../components/header/header';
import { MatriculaService } from '../../../services/matricula.service';
export { MatriculaService } from '../../../services/matricula.service';

import {
  MatriculasComponent,
  exportMatriculasCSV,
  filterMatriculaRecords,
  normalizarTurno,
} from './matriculas/matriculas';
import {
  MatriculasPagadasComponent,
  exportMatriculasPagadasCSV,
} from './matriculas-pagadas/matriculas-pagadas';
import {
  EstudiantesActivosComponent,
  exportEstudiantesActivosCSV,
  filterEstudiantesActivos,
} from './estudiantes-activos/estudiantes-activos';
import {
  RetiradosEliminadosComponent,
  exportRetiradosEliminadosCSV,
  filterRetiradosEliminados,
} from './retirados-eliminados/retirados-eliminados';
import { exportPrematriculasCSV } from './prematriculas/prematriculas';

@Component({
  selector: 'app-dashboard-secretariado',
  imports: [
    CommonModule,
    FormsModule,
    RouterOutlet,
    MatriculasComponent,
    EstudiantesActivosComponent,
    MatriculasPagadasComponent,
    RetiradosEliminadosComponent,
  ],
  templateUrl: './dashboard-secretariado.html',
  styleUrl: './dashboard-secretariado.css',
})
export class DashboardSecretariadoComponent {
  readonly svc = inject(MatriculaService);
  private readonly router = inject(Router);

  readonly logo = INSTITUTIONAL_LOGO;
  get careers() {
    return this.svc.activeCareersConfig();
  }
  get costoModulo(): number {
    return this.svc.costoModuloActual();
  }
  get pagoParcial50(): number {
    return this.svc.pagoParcialActual();
  }

  readonly activeMatriculasFiltered = computed(() => {
    const fCareer = this.svc.filterCareer();
    const fTurno = this.svc.filterTurno();
    const fModulo = this.svc.filterModulo();
    const fPeriodo = this.svc.filterPeriodo();
    return this.svc.activeMatriculas().filter((m) => {
      const matchesCareer = fCareer === 'all' || m.carrera === fCareer;
      const matchesTurno = fTurno === 'all' || normalizarTurno(m.turno) === fTurno;
      const matchesModulo =
        fModulo === 'all' ||
        m.modulo === fModulo ||
        `Módulo ${m.moduloNumero || 1}` === fModulo ||
        String(m.moduloNumero) === fModulo;
      const matchesPeriodo =
        fPeriodo === 'all' || (m.periodo || '2026-I') === fPeriodo;
      return matchesCareer && matchesTurno && matchesModulo && matchesPeriodo;
    });
  });

  // Computed counts for KPI cards and horizontal tabs
  readonly totalMatriculas = computed(
    () => this.activeMatriculasFiltered().length
  );
  readonly totalPagadas = computed(
    () =>
      this.activeMatriculasFiltered().filter((m) => m.estado === 'PAGADO')
        .length
  );
  readonly totalParciales = computed(
    () =>
      this.activeMatriculasFiltered().filter(
        (m) =>
          m.estado === 'PAGO PARCIAL' ||
          (m.estado !== 'PAGADO' &&
            m.montoPagado !== undefined &&
            m.montoPagado > 0)
      ).length
  );
  readonly totalPendientes = computed(
    () =>
      this.activeMatriculasFiltered().filter(
        (m) =>
          m.estado === 'PENDIENTE DE PAGO' ||
          m.estado === 'PENDIENTE' ||
          m.estado === 'PAGO PARCIAL' ||
          m.estado === 'VENCIDA'
      ).length
  );
  readonly totalRecaudado = computed(() =>
    this.activeMatriculasFiltered().reduce(
      (acc, curr) =>
        acc +
        (typeof curr.montoPagado === 'number'
          ? curr.montoPagado
          : curr.estado === 'PAGADO'
          ? curr.monto || this.svc.getCostoForCareerAndModulo(curr.carrera, curr.moduloNumero)
          : 0),
      0
    )
  );
  readonly totalPrematriculas = computed(
    () =>
      this.activeMatriculasFiltered().filter(
        (m) =>
          m.esPrematricula ||
          m.tipo === 'PREMATRICULA' ||
          (m.moduloNumero !== undefined && m.moduloNumero > 1)
      ).length
  );
  readonly totalEstudiantesActivos = computed(() => {
    const fCareer = this.svc.filterCareer();
    const fModulo = this.svc.filterModulo();
    const fTurno = this.svc.filterTurno();
    return this.svc.uniqueStudents().filter((s) => {
      const matchesCareer = fCareer === 'all' || s.carrera === fCareer;
      const matchesModulo =
        fModulo === 'all' ||
        s.ultimoModulo === fModulo ||
        `Módulo ${s.ultimoModuloNumero || 1}` === fModulo ||
        (s.matriculas || []).some(
          (m) =>
            m.modulo === fModulo ||
            `Módulo ${m.moduloNumero || 1}` === fModulo ||
            (m.modulo || '').startsWith(fModulo)
        );
      const matchesTurno =
        fTurno === 'all' ||
        normalizarTurno(s.turno) === fTurno ||
        (s.matriculas || []).some((m) => normalizarTurno(m.turno) === fTurno);
      return matchesCareer && matchesModulo && matchesTurno;
    }).length;
  });
  readonly totalRetirados = computed(
    () => this.svc.retiredOrDeletedStudents().length
  );

  isTabActive(segment: string): boolean {
    const url = this.router.url.split('?')[0];
    if (segment === 'matriculas') {
      return (
        url === '/iniciarsesion/dashboard-secretariado' ||
        url === '/iniciarsesion/dashboard-secretariado/matriculas' ||
        url === '/iniciarsesion/dashboard' ||
        url === '/iniciarsesion/dashboard/matriculas'
      );
    }
    return (
      url === `/iniciarsesion/dashboard-secretariado/${segment}` ||
      url === `/iniciarsesion/dashboard/${segment}`
    );
  }

  selectTab(segment: string, statusFilter = 'all'): void {
    this.svc.filterStatus.set(statusFilter);
    if (segment === 'configuracion') {
      this.svc.directoradoViewMode.set('configuracion');
      this.router.navigate(['/iniciarsesion/dashboard-directivo']);
      return;
    }
    if (this.svc.currentUserRole() === 'directorado') {
      this.svc.directoradoViewMode.set('sistema');
    }
    this.router.navigate([`/iniciarsesion/dashboard-secretariado/${segment}`]);
  }

  irAConfiguracionDirectorado(): void {
    this.svc.directoradoViewMode.set('configuracion');
    this.router.navigate(['/iniciarsesion/dashboard-directivo']);
  }

  irASistemaMatriculaDirectorado(segment = 'matriculas'): void {
    this.svc.directoradoViewMode.set('sistema');
    this.router.navigate([`/iniciarsesion/dashboard-secretariado/${segment}`]);
  }

  volverAlMenuDirectorado(): void {
    this.svc.directoradoViewMode.set('menu');
    this.router.navigate(['/iniciarsesion/dashboard-directivo']);
  }

  toggleAdminRole(): void {
    const nextRole =
      this.svc.currentUserRole() === 'directorado' ? 'secretaria' : 'directorado';
    this.svc.loginSuccess(nextRole);
    if (nextRole === 'secretaria') {
      this.router.navigate(['/iniciarsesion/dashboard-secretariado/matriculas']);
    } else {
      this.router.navigate(['/iniciarsesion/dashboard-directivo']);
    }
    this.svc.showToast(
      `Vista cambiada a Rol: ${
        nextRole === 'directorado' ? 'DIRECTIVO' : 'SECRETARÍA'
      }`
    );
  }

  goToPrematricula(): void {
    this.router.navigate(['/prematricula']);
  }

  abrirRegistroManual(): void {
    this.router.navigate(['/iniciarsesion/dashboard-secretariado/matriculas']).then(() => {
      this.svc.showAddModal.set(true);
    });
  }

  exportCSV(): void {
    if (this.isTabActive('estudiantes-activos')) {
      exportEstudiantesActivosCSV(filterEstudiantesActivos(this.svc));
      this.svc.showToast('Estudiantes Activos exportados correctamente en formato CSV');
      return;
    }

    if (this.isTabActive('retirados-eliminados')) {
      exportRetiradosEliminadosCSV(filterRetiradosEliminados(this.svc));
      this.svc.showToast('Retirados y Eliminados exportados correctamente en formato CSV');
      return;
    }

    if (this.isTabActive('matriculas-pagadas')) {
      const paidBase = this.svc
        .activeMatriculas()
        .filter(
          (m) =>
            m.estado === 'PAGADO' ||
            m.estado === 'PAGO PARCIAL' ||
            (m.montoPagado !== undefined && m.montoPagado > 0)
        );
      exportMatriculasPagadasCSV(filterMatriculaRecords(paidBase, this.svc, false));
      this.svc.showToast('Matrículas Pagadas exportadas correctamente en formato CSV');
      return;
    }

    if (this.isTabActive('prematriculas')) {
      const preBase = this.svc
        .activeMatriculas()
        .filter(
          (m) =>
            m.esPrematricula ||
            m.tipo === 'PREMATRICULA' ||
            (m.moduloNumero !== undefined && m.moduloNumero > 1)
        );
      exportPrematriculasCSV(filterMatriculaRecords(preBase, this.svc, true));
      this.svc.showToast('Prematrículas exportadas correctamente en formato CSV');
      return;
    }

    exportMatriculasCSV(filterMatriculaRecords(this.svc.activeMatriculas(), this.svc, true));
    this.svc.showToast('Matrículas exportadas correctamente en formato CSV');
  }

  goToPublicHome(): void {
    this.router.navigate(['/inicio']);
  }

  logout(): void {
    this.svc.logout();
    this.svc.showToast('Sesión cerrada correctamente');
    this.router.navigate(['/inicio']);
  }

  resetDemoData(): void {
    this.svc.resetData();
    this.svc.showToast('Padrón restaurado a los valores originales');
  }
}

export { DashboardSecretariadoComponent as DashboardComponent };
