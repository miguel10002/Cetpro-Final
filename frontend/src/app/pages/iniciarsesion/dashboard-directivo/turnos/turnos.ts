import { Component, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
function persistConfigStorage(key: string, data: any): void {
  if (typeof window !== 'undefined' && typeof localStorage !== 'undefined') {
    try {
      localStorage.setItem(key, JSON.stringify(data));
    } catch {}
  }
}

export interface TurnoConfig {
  id: string;
  nombre: string;
  horario: string;
  modalidad: string;
  cupoMaximo: number;
  activo: boolean;
}

export const DEFAULT_TURNOS_CONFIG: TurnoConfig[] = [
  {
    id: 'turno-manana',
    nombre: 'Mañana',
    horario: '08:00 am - 12:30 pm',
    modalidad: 'Lunes a Viernes • Presencial',
    cupoMaximo: 25,
    activo: true,
  },
  {
    id: 'turno-tarde',
    nombre: 'Tarde',
    horario: '02:00 pm - 06:30 pm',
    modalidad: 'Lunes a Viernes • Presencial',
    cupoMaximo: 25,
    activo: true,
  },
  {
    id: 'turno-noche',
    nombre: 'Noche',
    horario: '06:30 pm - 09:45 pm',
    modalidad: 'Lunes a Viernes • Presencial',
    cupoMaximo: 25,
    activo: true,
  },
];

export function loadInitialTurnosStorage(): TurnoConfig[] {
  if (typeof window !== 'undefined' && typeof localStorage !== 'undefined') {
    try {
      const raw = localStorage.getItem('cetpro_config_turnos_2026');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {}
  }
  return DEFAULT_TURNOS_CONFIG;
}

export function actualizarListaTurnos(
  list: TurnoConfig[],
  turno: TurnoConfig
): TurnoConfig[] {
  const exists = list.some((t) => t.id === turno.id);
  const next = exists
    ? list.map((t) => (t.id === turno.id ? { ...turno } : t))
    : [...list, { ...turno }];
  persistConfigStorage('cetpro_config_turnos_2026', next);
  return next;
}

export function alternarTurnoActivoEnLista(
  list: TurnoConfig[],
  id: string
): TurnoConfig[] {
  const next = list.map((t) => (t.id === id ? { ...t, activo: !t.activo } : t));
  persistConfigStorage('cetpro_config_turnos_2026', next);
  return next;
}

export function eliminarTurnoDeLista(
  list: TurnoConfig[],
  id: string
): TurnoConfig[] {
  const next = list.filter((t) => t.id !== id);
  persistConfigStorage('cetpro_config_turnos_2026', next);
  return next;
}

// Señal y estado autónomo del componente de turnos
export const turnosConfigSignal = signal<TurnoConfig[]>(loadInitialTurnosStorage());
export const activeTurnosConfigSignal = computed(() =>
  turnosConfigSignal().filter((t) => t.activo)
);

export function saveTurnoConfigToStorage(turno: TurnoConfig): void {
  turnosConfigSignal.set(actualizarListaTurnos(turnosConfigSignal(), turno));
}

export function toggleTurnoActivoInStorage(id: string): void {
  turnosConfigSignal.set(alternarTurnoActivoEnLista(turnosConfigSignal(), id));
}

export function deleteTurnoConfigFromStorage(id: string): void {
  turnosConfigSignal.set(eliminarTurnoDeLista(turnosConfigSignal(), id));
}

@Component({
  selector: 'app-turnos',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './turnos.html',
  styleUrl: './turnos.css',
})
export class TurnosComponent {
  readonly turnosConfig = turnosConfigSignal;
  readonly activeTurnosConfig = activeTurnosConfigSignal;
  readonly svc = this;

  readonly showTurnoModal = signal<boolean>(false);
  readonly isEditingTurno = signal<boolean>(false);
  readonly turnoForm = signal<TurnoConfig>({
    id: '',
    nombre: 'Mañana',
    horario: '08:00 am - 12:30 pm',
    modalidad: 'Lunes a Viernes • Presencial',
    cupoMaximo: 25,
    activo: true,
  });

  saveTurnoConfig(turno: TurnoConfig): void {
    saveTurnoConfigToStorage(turno);
  }

  toggleTurnoActivo(id: string): void {
    toggleTurnoActivoInStorage(id);
  }

  deleteTurnoConfig(id: string): void {
    deleteTurnoConfigFromStorage(id);
  }

  showToast(msg: string): void {
    console.log(msg);
  }

  openNewTurnoModal(): void {
    this.isEditingTurno.set(false);
    this.turnoForm.set({
      id: `turno-${Date.now()}`,
      nombre: '',
      horario: '06:30 pm - 09:30 pm',
      modalidad: 'Lunes a Viernes • Presencial',
      cupoMaximo: 25,
      activo: true,
    });
    this.showTurnoModal.set(true);
  }

  openEditTurnoModal(t: TurnoConfig): void {
    this.isEditingTurno.set(true);
    this.turnoForm.set({ ...t });
    this.showTurnoModal.set(true);
  }

  updateTurnoField(field: keyof TurnoConfig, value: any): void {
    this.turnoForm.update((prev) => ({ ...prev, [field]: value }));
  }

  saveTurno(event: Event): void {
    event.preventDefault();
    const t = this.turnoForm();
    if (!t.nombre.trim() || !t.horario.trim()) return;
    this.saveTurnoConfig({
      ...t,
      nombre: t.nombre.trim(),
      horario: t.horario.trim(),
      modalidad: t.modalidad.trim() || 'Lunes a Viernes • Presencial',
      cupoMaximo: Math.max(1, Number(t.cupoMaximo) || 25),
    });
    this.showTurnoModal.set(false);
  }

  toggleTurnoStatus(t: TurnoConfig): void {
    this.toggleTurnoActivo(t.id);
  }

  deleteTurno(t: TurnoConfig): void {
    if (this.turnosConfig().length <= 1) {
      return;
    }
    this.deleteTurnoConfig(t.id);
  }
}
