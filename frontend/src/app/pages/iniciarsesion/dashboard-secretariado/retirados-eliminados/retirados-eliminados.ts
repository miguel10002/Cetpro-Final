import { Component, inject, computed, signal, input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { COSTO_MODULO } from '../../dashboard-directivo/costos-matricula/costos-matricula';
import { MatriculaRecord } from '../matriculas/matriculas';
import { UnifiedStudent } from '../estudiantes-activos/estudiantes-activos';
import { MatriculaService } from '../../../../services/matricula.service';

export function filterRetiradosEliminados(svc: MatriculaService): UnifiedStudent[] {
  const normalizeText = (str: string): string =>
    (str || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/,/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  const tokens = normalizeText(svc.searchTerm()).split(' ').filter(Boolean);
  const fEstado = svc.filterRetiradosEstado();
  const fCareer = svc.filterCareer();

  return svc.retiredOrDeletedStudents().filter((s) => {
    const matchesEstado = fEstado === 'ALL' || s.estadoEstudiante === fEstado;
    const matchesCareer = fCareer === 'all' || s.carrera === fCareer;
    if (!matchesEstado || !matchesCareer) return false;
    if (tokens.length === 0) return true;

    const matriculasNombres = (s.matriculas || [])
      .map(
        (m) =>
          `${m.id || ''} ${m.nombre || ''} ${m.nombresCompletos || ''} ${m.apellidoPaterno || ''} ${m.apellidoMaterno || ''}`
      )
      .join(' ');
    const searchable = normalizeText(
      `${s.nombres} ${s.apellidoPaterno} ${s.apellidoMaterno} ${s.apellidos} ${s.nombreCompleto} ${s.dni} ${s.codigoPrimeraMatricula} ${s.carrera} ${matriculasNombres}`
    );
    return tokens.every((t) => searchable.includes(t));
  });
}

export function exportRetiradosEliminadosCSV(list: UnifiedStudent[]): void {
  const escapeCsvCell = (val: unknown): string => `"${String(val ?? '').replace(/"/g, '""')}"`;
  const today = new Date().toISOString().split('T')[0];
  const headers = [
    'DNI',
    'Apellidos y Nombres',
    'Teléfono',
    'Código Matrícula',
    'Programa / Carrera',
    'Módulo',
    'Turno',
    'Estado',
    'Fecha Retiro / Eliminación',
    'Motivo',
    'Total Matrículas',
    'Total Abonado (S/)',
  ];
  const rows = list.map((st) => {
    const totalAbonado = st.matriculas.reduce(
      (acc, m) =>
        acc +
        (typeof m.montoPagado === 'number'
          ? m.montoPagado
          : m.estado === 'PAGADO'
          ? m.monto || COSTO_MODULO
          : 0),
      0
    );
    return [
      escapeCsvCell(st.dni),
      escapeCsvCell(st.apellidos ? `${st.apellidos}, ${st.nombres}` : st.nombreCompleto),
      escapeCsvCell(st.telefono),
      escapeCsvCell(st.codigoPrimeraMatricula),
      escapeCsvCell(st.carrera),
      escapeCsvCell(st.ultimoModulo || 'Módulo 1'),
      escapeCsvCell(st.turno),
      escapeCsvCell(st.estadoEstudiante === 'RETIRADO' ? 'Retirado' : 'Eliminado'),
      escapeCsvCell(st.fechaRetiroEliminacion || st.fechaPrimeraMatricula),
      escapeCsvCell(st.motivoRetiroEliminacion || ''),
      escapeCsvCell(st.totalMatriculas),
      escapeCsvCell(totalAbonado.toFixed(2)),
    ];
  });

  const csvBody = [
    headers.map((h) => escapeCsvCell(h)).join(','),
    ...rows.map((r) => r.join(',')),
  ].join('\n');

  const blob = new Blob(['\uFEFF' + csvBody], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', `Retirados_y_Eliminados_CETPRO_${today}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function cambiarEstadoEstudianteLogico(
  arg1: string | MatriculaRecord[],
  arg2: 'ACTIVO' | 'RETIRADO' | 'ELIMINADO' | MatriculaRecord[] | string,
  arg3: MatriculaRecord[] | 'ACTIVO' | 'RETIRADO' | 'ELIMINADO',
  motivo?: string
): MatriculaRecord[] {
  const nowStr = new Date().toISOString().replace('T', ' ').substring(0, 16);
  const matriculas = Array.isArray(arg1)
    ? arg1
    : Array.isArray(arg2)
    ? arg2
    : (arg3 as MatriculaRecord[]);
  const dni = Array.isArray(arg1) ? (arg2 as string) : (arg1 as string);
  const nuevoEstado = (
    Array.isArray(arg1) ? arg3 : Array.isArray(arg2) ? arg3 : arg2
  ) as 'ACTIVO' | 'RETIRADO' | 'ELIMINADO';
  const cleanDni = dni.trim();

  return matriculas.map((m) => {
    if (m.dni.trim() === cleanDni && m.estadoEstudiante !== 'ELIMINADO') {
      return {
        ...m,
        estadoEstudiante: nuevoEstado,
        fechaRetiroEliminacion: nuevoEstado === 'ACTIVO' ? undefined : nowStr,
        motivoRetiroEliminacion:
          nuevoEstado === 'ACTIVO' ? undefined : motivo || m.motivoRetiroEliminacion,
      };
    }
    return m;
  });
}

@Component({
  selector: 'app-retirados-eliminados',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './retirados-eliminados.html',
  styleUrl: './retirados-eliminados.css',
})
export class RetiradosEliminadosComponent {
  readonly modalsOnly = input<boolean>(false);
  readonly svc = inject(MatriculaService);
  readonly motivoRetiroInput = signal<string>('Solicitud voluntaria del estudiante');

  get careers() {
    return this.svc.activeCareersConfig();
  }

  hasStudentPaidOrHistory(st: UnifiedStudent): boolean {
    return this.svc.tienePagoOHistorial(st.matriculas);
  }

  confirmDeleteStudent(): void {
    const st = this.svc.deletingStudent();
    if (!st) return;
    const fueEliminacionLogica = this.svc.deleteStudent(st.dni);
    if (fueEliminacionLogica) {
      this.svc.showToast(
        `Estudiante ${st.nombreCompleto} marcado como ELIMINADO (enviado a Retirados / Eliminados).`
      );
    } else {
      this.svc.showToast(
        `Matrícula sin pago de ${st.nombreCompleto} eliminada definitivamente del sistema.`
      );
    }
    this.svc.deletingStudent.set(null);
  }

  confirmRetireStudent(): void {
    const st = this.svc.retiringStudent();
    if (!st) return;
    this.svc.changeStudentStatus(
      st.dni,
      'RETIRADO',
      this.motivoRetiroInput().trim() || 'Retiro voluntario registrado en Secretaría'
    );
    this.svc.showToast(
      `Estudiante ${st.nombreCompleto} cambiado a estado RETIRADO.`
    );
    this.svc.retiringStudent.set(null);
    this.motivoRetiroInput.set('Solicitud voluntaria del estudiante');
  }

  readonly countRetirados = computed(
    () =>
      this.svc
        .retiredOrDeletedStudents()
        .filter((s) => s.estadoEstudiante === 'RETIRADO').length
  );

  readonly countEliminados = computed(
    () =>
      this.svc
        .retiredOrDeletedStudents()
        .filter((s) => s.estadoEstudiante === 'ELIMINADO').length
  );

  private normalizeText(str: string): string {
    return (str || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/,/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  readonly filteredRetiredOrDeleted = computed(() => {
    const rawTerm = this.svc.searchTerm().trim();
    const tokens = this.normalizeText(rawTerm).split(' ').filter(Boolean);
    const fEstado = this.svc.filterRetiradosEstado();
    const fCareer = this.svc.filterCareer();

    return this.svc.retiredOrDeletedStudents().filter((s) => {
      const matchesEstado = fEstado === 'ALL' || s.estadoEstudiante === fEstado;
      const matchesCareer = fCareer === 'all' || s.carrera === fCareer;
      if (tokens.length === 0) {
        return matchesEstado && matchesCareer;
      }

      const matriculasNombres = (s.matriculas || [])
        .map((m) => `${m.id || ''} ${m.nombre || ''} ${m.nombresCompletos || ''} ${m.apellidoPaterno || ''} ${m.apellidoMaterno || ''}`)
        .join(' ');

      const searchable = this.normalizeText(
        `${s.nombres} ${s.apellidoPaterno} ${s.apellidoMaterno} ${s.apellidos} ${s.nombreCompleto} ${s.dni} ${s.codigoPrimeraMatricula} ${s.carrera} ${matriculasNombres}`
      );

      const matchesSearch = tokens.every((token) => searchable.includes(token));
      return matchesEstado && matchesCareer && matchesSearch;
    });
  });

  clearRetiradosFilters(): void {
    this.svc.searchTerm.set('');
    this.svc.filterRetiradosEstado.set('ALL');
    this.svc.filterCareer.set('all');
  }

  getTotalPagadoEst(st: UnifiedStudent): number {
    return st.matriculas.reduce(
      (acc, m) =>
        acc +
        (typeof m.montoPagado === 'number'
          ? m.montoPagado
          : m.estado === 'PAGADO'
          ? m.monto || m.montoTotalModulo || COSTO_MODULO
          : 0),
      0
    );
  }

  getNumPagosEst(st: UnifiedStudent): number {
    return st.matriculas.reduce(
      (acc, m) =>
        acc +
        (m.pagosHistorial?.length || m.historialPagos?.length || ((m.montoPagado || 0) > 0 ? 1 : 0)),
      0
    );
  }

  exportToCSV(): void {
    exportRetiradosEliminadosCSV(this.filteredRetiredOrDeleted());
    this.svc.showToast('Retirados y Eliminados exportados correctamente en formato CSV');
  }

  confirmRestoreStudent(): void {
    const st = this.svc.restoringStudent();
    if (!st) return;
    this.svc.changeStudentStatus(st.dni, 'ACTIVO');
    this.svc.showToast(
      `Estudiante ${st.nombreCompleto} restaurado exitosamente al padrón de Estudiantes Activos.`
    );
    this.svc.restoringStudent.set(null);
  }
}
