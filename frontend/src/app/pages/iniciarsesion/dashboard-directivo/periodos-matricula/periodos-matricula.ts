import { Component, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
export const PLAZO_DIAS_MATRICULA = 5;
import type { MatriculaRecord } from '../../dashboard-secretariado/matriculas/matriculas';

export function calcularPlazoCincoDias(
  fechaInicioInput?: string,
  diasPlazo: number = PLAZO_DIAS_MATRICULA
): {
  fechaHoraInicio: string;
  fechaInicioStr: string;
  fechaLimiteMatricula: string;
} {
  let startMs = Date.now();
  if (fechaInicioInput) {
    const parsed = new Date(
      fechaInicioInput.includes(' ') ? fechaInicioInput.replace(' ', 'T') : fechaInicioInput
    ).getTime();
    if (!isNaN(parsed)) startMs = parsed;
  }
  const effectiveDays = Math.max(1, Number(diasPlazo) || PLAZO_DIAS_MATRICULA);
  const limitMs = startMs + effectiveDays * 24 * 60 * 60 * 1000;

  const formatStr = (ms: number) => {
    const d = new Date(ms);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    const hh = String(d.getHours()).padStart(2, '0');
    const min = String(d.getMinutes()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd} ${hh}:${min}`;
  };

  const inicioStr =
    fechaInicioInput && fechaInicioInput.length >= 10 ? fechaInicioInput : formatStr(startMs);
  return {
    fechaHoraInicio: inicioStr,
    fechaInicioStr: inicioStr,
    fechaLimiteMatricula: formatStr(limitMs),
  };
}

export function obtenerInfoPlazoMatricula(m: MatriculaRecord): {
  fechaHoraInicio: string;
  fechaInicioDisplay: string;
  fechaLimiteMatricula: string;
  fechaLimiteDisplay: string;
  diasPlazo: number;
  diasRestantes: number;
  estaVencida: boolean;
  estadoBadge: string;
} {
  const { fechaHoraInicio, fechaLimiteMatricula } = m.fechaLimiteMatricula
    ? {
        fechaHoraInicio: m.fechaHoraInicio || m.fecha,
        fechaLimiteMatricula: m.fechaLimiteMatricula,
      }
    : calcularPlazoCincoDias(m.fechaHoraInicio || m.fecha);

  const startMs = new Date(fechaHoraInicio.replace(' ', 'T')).getTime();
  const limitMs = new Date(fechaLimiteMatricula.replace(' ', 'T')).getTime();
  const calculatedDiasPlazo =
    !isNaN(startMs) && !isNaN(limitMs) && limitMs > startMs
      ? Math.max(1, Math.round((limitMs - startMs) / (24 * 60 * 60 * 1000)))
      : PLAZO_DIAS_MATRICULA;

  const isPaidOrPartial =
    m.estado === 'PAGADO' ||
    m.estadoPago === 'PAGADO' ||
    m.estado === 'PAGO PARCIAL' ||
    m.estado === 'PAGO PARCIAL (50%)' ||
    m.estadoPago === 'PAGO PARCIAL' ||
    m.estadoPago === 'PAGO PARCIAL (50%)' ||
    (m.montoPagado || 0) > 0;

  if (isPaidOrPartial) {
    return {
      fechaHoraInicio,
      fechaInicioDisplay: fechaHoraInicio,
      fechaLimiteMatricula,
      fechaLimiteDisplay: fechaLimiteMatricula,
      diasPlazo: calculatedDiasPlazo,
      diasRestantes: calculatedDiasPlazo,
      estaVencida: false,
      estadoBadge: 'Validado / Pagado',
    };
  }

  const nowMs = Date.now();
  const diffMs = limitMs - nowMs;
  const diasRestantes = Math.ceil(diffMs / (24 * 60 * 60 * 1000));
  const estaVencida = diffMs <= 0 || m.estado === 'VENCIDA';

  return {
    fechaHoraInicio,
    fechaInicioDisplay: fechaHoraInicio,
    fechaLimiteMatricula,
    fechaLimiteDisplay: fechaLimiteMatricula,
    diasPlazo: calculatedDiasPlazo,
    diasRestantes: Math.max(0, diasRestantes),
    estaVencida,
    estadoBadge: estaVencida
      ? 'Plazo Vencido'
      : diasRestantes === 0
      ? 'Vence hoy'
      : `${diasRestantes} día(s) restante(s)`,
  };
}

export interface PeriodoMatriculaConfig {
  id: string;
  codigo: string;
  nombre: string;
  fechaInicio: string;
  fechaCierre: string;
  plazoDiasValidacion: number;
  activo: boolean;
  observaciones?: string;
}

export const DEFAULT_PERIODOS_CONFIG: PeriodoMatriculaConfig[] = [
  {
    id: 'per-2026-1',
    codigo: '2026-I',
    nombre: 'Periodo Lectivo Regular 2026 - Semestre I',
    fechaInicio: '2026-02-15',
    fechaCierre: '2026-04-30',
    plazoDiasValidacion: 5,
    activo: true,
    observaciones: 'Convocatoria abierta para los 10 programas de estudio técnicos.',
  },
  {
    id: 'per-2026-2',
    codigo: '2026-II',
    nombre: 'Periodo Lectivo Regular 2026 - Semestre II',
    fechaInicio: '2026-08-01',
    fechaCierre: '2026-09-30',
    plazoDiasValidacion: 5,
    activo: false,
    observaciones: 'Segunda convocatoria anual para módulos técnicos continuadores.',
  },
];

export function persistConfigStorage(key: string, data: any): void {
  if (typeof window !== 'undefined' && typeof localStorage !== 'undefined') {
    try {
      localStorage.setItem(key, JSON.stringify(data));
    } catch (e) {
      console.error(`Error saving config key: ${key}`, e);
    }
  }
}

export function loadInitialPeriodosStorage(): PeriodoMatriculaConfig[] {
  if (typeof window === 'undefined' || typeof localStorage === 'undefined') {
    return DEFAULT_PERIODOS_CONFIG;
  }
  try {
    const saved = localStorage.getItem('cetpro_config_periodos_2026');
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {}
  return DEFAULT_PERIODOS_CONFIG;
}

export function actualizarListaPeriodos(
  list: PeriodoMatriculaConfig[],
  periodo: PeriodoMatriculaConfig
): PeriodoMatriculaConfig[] {
  const exists = list.some((p) => p.id === periodo.id);
  let next = exists
    ? list.map((p) => (p.id === periodo.id ? { ...periodo } : p))
    : [...list, { ...periodo }];

  if (periodo.activo) {
    next = next.map((p) => ({
      ...p,
      activo: p.id === periodo.id,
    }));
  } else if (!next.some((p) => p.activo) && next.length > 0) {
    next[0].activo = true;
  }
  persistConfigStorage('cetpro_config_periodos_2026', next);
  return next;
}

export function alternarPeriodoActivoEnLista(
  list: PeriodoMatriculaConfig[],
  id: string
): PeriodoMatriculaConfig[] {
  const next = list.map((p) => ({
    ...p,
    activo: p.id === id,
  }));
  persistConfigStorage('cetpro_config_periodos_2026', next);
  return next;
}

export function eliminarPeriodoDeLista(
  list: PeriodoMatriculaConfig[],
  id: string
): PeriodoMatriculaConfig[] {
  const next = list.filter((p) => p.id !== id);
  if (next.length > 0 && !next.some((p) => p.activo)) {
    next[0].activo = true;
  }
  persistConfigStorage('cetpro_config_periodos_2026', next);
  return next;
}

// Señal y estado autónomo del componente de periodos
export const periodosConfigSignal = signal<PeriodoMatriculaConfig[]>(loadInitialPeriodosStorage());
export const periodoActivoSignal = computed(
  () => periodosConfigSignal().find((p) => p.activo) || periodosConfigSignal()[0]
);

export function savePeriodoConfigToStorage(periodo: PeriodoMatriculaConfig): void {
  periodosConfigSignal.set(actualizarListaPeriodos(periodosConfigSignal(), periodo));
}

export function togglePeriodoActivoInStorage(id: string): void {
  periodosConfigSignal.set(alternarPeriodoActivoEnLista(periodosConfigSignal(), id));
}

export function deletePeriodoConfigFromStorage(id: string): void {
  periodosConfigSignal.set(eliminarPeriodoDeLista(periodosConfigSignal(), id));
}

@Component({
  selector: 'app-periodos-matricula',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './periodos-matricula.html',
  styleUrl: './periodos-matricula.css',
})
export class PeriodosMatriculaComponent {
  readonly periodosConfig = periodosConfigSignal;
  readonly periodoActivo = periodoActivoSignal;
  readonly svc = this;

  readonly showPeriodoModal = signal<boolean>(false);
  readonly isEditingPeriodo = signal<boolean>(false);
  readonly periodoForm = signal<PeriodoMatriculaConfig>({
    id: '',
    codigo: '2026-I',
    nombre: '',
    fechaInicio: '2026-03-01',
    fechaCierre: '2026-04-30',
    plazoDiasValidacion: 5,
    activo: true,
    observaciones: '',
  });

  savePeriodoConfig(periodo: PeriodoMatriculaConfig): void {
    savePeriodoConfigToStorage(periodo);
  }

  togglePeriodoActivo(id: string): void {
    togglePeriodoActivoInStorage(id);
  }

  deletePeriodoConfig(id: string): void {
    deletePeriodoConfigFromStorage(id);
  }

  showToast(msg: string): void {
    console.log(msg);
  }

  openNewPeriodoModal(): void {
    this.isEditingPeriodo.set(false);
    this.periodoForm.set({
      id: `per-${Date.now()}`,
      codigo: '2026-II',
      nombre: 'Nuevo Periodo de Matrícula 2026',
      fechaInicio: '2026-08-01',
      fechaCierre: '2026-09-30',
      plazoDiasValidacion: 5,
      activo: false,
      observaciones: '',
    });
    this.showPeriodoModal.set(true);
  }

  openEditPeriodoModal(p: PeriodoMatriculaConfig): void {
    this.isEditingPeriodo.set(true);
    this.periodoForm.set({ ...p });
    this.showPeriodoModal.set(true);
  }

  updatePeriodoField(field: keyof PeriodoMatriculaConfig, value: any): void {
    this.periodoForm.update((prev) => ({ ...prev, [field]: value }));
  }

  savePeriodo(event: Event): void {
    event.preventDefault();
    const form = this.periodoForm();
    if (!form.codigo.trim() || !form.nombre.trim() || !form.fechaInicio || !form.fechaCierre) {
      return;
    }
    this.savePeriodoConfig({
      ...form,
      codigo: form.codigo.trim().toUpperCase(),
      nombre: form.nombre.trim(),
      plazoDiasValidacion: Math.max(1, Number(form.plazoDiasValidacion) || 5),
    });
    this.showPeriodoModal.set(false);
  }

  togglePeriodoStatus(p: PeriodoMatriculaConfig): void {
    this.togglePeriodoActivo(p.id);
  }

  deletePeriodo(p: PeriodoMatriculaConfig): void {
    if (this.periodosConfig().length <= 1) {
      return;
    }
    this.deletePeriodoConfig(p.id);
  }
}
