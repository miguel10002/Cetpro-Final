import { Component, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { OFFICIAL_CAREERS } from '../../../carreras/carreras.data';
import { COSTO_MODULO } from '../../dashboard-directivo/costos-matricula/costos-matricula';
import {
  MatriculaRecord,
  normalizarTurno,
} from '../matriculas/matriculas';
import { MatriculaService } from '../../../../services/matricula.service';

@Component({
  selector: 'app-reportes',
  imports: [CommonModule, FormsModule],
  templateUrl: './reportes.html',
  styleUrl: './reportes.css',
})
export class ReportesComponent {
  readonly svc = inject(MatriculaService);

  get careers() {
    return this.svc.activeCareersConfig();
  }

  get costoModulo(): number {
    return this.svc.costoModuloActual();
  }

  readonly filterTurno = signal<string>('all');
  readonly selectedCareerDetail = signal<string | null>(null);

  readonly careerOccupancyList = computed(() => {
    const active = this.svc.activeMatriculas();
    const turno = this.filterTurno();

    return this.svc.activeCareersConfig().map((c) => {
      const enrolledList = active
        .filter(
          (m) =>
            m.carrera === c.nombre &&
            (turno === 'all' || normalizarTurno(m.turno) === turno)
        )
        .sort((a, b) => (a.moduloNumero || 1) - (b.moduloNumero || 1));

      const paidList = enrolledList.filter(
        (m) =>
          m.estado === 'PAGADO' ||
          m.estado === 'PAGO PARCIAL' ||
          (m.montoPagado !== undefined && m.montoPagado > 0)
      );
      const count = enrolledList.length;
      const percent = Math.min(100, Math.round((count / c.cupoTotal) * 100));

      return {
        career: c,
        enrolledList,
        paidCount: paidList.length,
        pendingCount: Math.max(0, count - paidList.length),
        count,
        percent,
      };
    });
  });

  readonly selectedCareerEnrolled = computed(() => {
    const selected = this.selectedCareerDetail();
    if (!selected) return [];
    const active = this.svc.activeMatriculas();
    const turno = this.filterTurno();

    return active
      .filter(
        (m) =>
          m.carrera === selected &&
          (turno === 'all' || normalizarTurno(m.turno) === turno)
      )
      .sort((a, b) => (a.moduloNumero || 1) - (b.moduloNumero || 1));
  });

  readonly allCareersWithStudents = computed(() => {
    return this.careerOccupancyList().filter((item) => item.count > 0);
  });

  setTurnoFilter(val: string): void {
    this.filterTurno.set(val);
  }

  selectCareer(careerName: string): void {
    if (this.selectedCareerDetail() === careerName) {
      this.selectedCareerDetail.set(null);
    } else {
      this.selectedCareerDetail.set(careerName);
    }
  }

  getTurno(t?: string): string {
    return normalizarTurno(t);
  }

  getModuloLabel(m: MatriculaRecord): string {
    return m.modulo || `Módulo ${m.moduloNumero || 1}`;
  }
}
