import { Component, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import type { Career } from '../../../carreras/carreras.data';
function persistConfigStorage(key: string, data: any): void {
  if (typeof window !== 'undefined' && typeof localStorage !== 'undefined') {
    try {
      localStorage.setItem(key, JSON.stringify(data));
    } catch {}
  }
}
import {
  careersConfigSignal,
  saveCareerConfigToStorage,
} from '../carreras-modulos/carreras-modulos';

export const COSTO_MODULO = 105.0;
export const PAGO_PARCIAL_50 = 52.5;
export const PLAZO_DIAS_MATRICULA = 5;

export interface CostoModuloItem {
  moduloNumero: number;
  nombreModulo: string;
  costoTotal: number;
  pagoParcial50: number;
  activo: boolean;
}

export interface CostoGeneralConfig {
  costoBaseModulo: number;
  porcentajeMinimoAceptacion: number;
  plazoDiasReserva: number;
  permitirPagoParcial: boolean;
  costosPorModulo: CostoModuloItem[];
}

export const DEFAULT_COSTOS_CONFIG: CostoGeneralConfig = {
  costoBaseModulo: 105.0,
  porcentajeMinimoAceptacion: 50,
  plazoDiasReserva: 5,
  permitirPagoParcial: true,
  costosPorModulo: [
    {
      moduloNumero: 1,
      nombreModulo: 'Módulo 1 (Formación Básica / Inicio Regular)',
      costoTotal: 105.0,
      pagoParcial50: 52.5,
      activo: true,
    },
    {
      moduloNumero: 2,
      nombreModulo: 'Módulo 2 (Formación Intermedia)',
      costoTotal: 105.0,
      pagoParcial50: 52.5,
      activo: true,
    },
    {
      moduloNumero: 3,
      nombreModulo: 'Módulo 3 (Especialización Técnica)',
      costoTotal: 105.0,
      pagoParcial50: 52.5,
      activo: true,
    },
    {
      moduloNumero: 4,
      nombreModulo: 'Módulo 4 (Consolidación y Emprendimiento)',
      costoTotal: 105.0,
      pagoParcial50: 52.5,
      activo: true,
    },
  ],
};

export function loadInitialCostosStorage(): CostoGeneralConfig {
  if (typeof window === 'undefined' || typeof localStorage === 'undefined') {
    return DEFAULT_COSTOS_CONFIG;
  }
  try {
    const raw = localStorage.getItem('cetpro_config_costos_2026');
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed.costoBaseModulo === 'number') {
        return parsed;
      }
    }
  } catch {}
  return DEFAULT_COSTOS_CONFIG;
}

export function normalizarYGuardarCostos(config: CostoGeneralConfig): CostoGeneralConfig {
  const base = Math.max(1, Number(config.costoBaseModulo) || 105);
  const normalized: CostoGeneralConfig = {
    ...config,
    costoBaseModulo: base,
    plazoDiasReserva: Math.max(1, Number(config.plazoDiasReserva) || 5),
    permitirPagoParcial: config.permitirPagoParcial !== false,
    costosPorModulo: (config.costosPorModulo || DEFAULT_COSTOS_CONFIG.costosPorModulo).map(
      (m) => ({
        ...m,
        costoTotal: Math.max(1, Number(m.costoTotal) || base),
        pagoParcial50: Number((Math.max(1, Number(m.costoTotal) || base) / 2).toFixed(2)),
      })
    ),
  };
  persistConfigStorage('cetpro_config_costos_2026', normalized);
  return normalized;
}

export function aplicarCostoBaseGlobal(
  currentCostos: CostoGeneralConfig,
  currentCareers: Career[],
  nuevoCostoBase: number
): { nextCostos: CostoGeneralConfig; nextCareers: Career[] } {
  const baseVal = Math.max(1, Number(nuevoCostoBase) || 105);
  const nextCostos: CostoGeneralConfig = {
    ...currentCostos,
    costoBaseModulo: baseVal,
    costosPorModulo: currentCostos.costosPorModulo.map((m) => ({
      ...m,
      costoTotal: baseVal,
      pagoParcial50: Number((baseVal / 2).toFixed(2)),
    })),
  };
  persistConfigStorage('cetpro_config_costos_2026', nextCostos);

  const nextCareers = currentCareers.map((c) => ({
    ...c,
    costoModulo: baseVal,
    modulosConfig: (c.modulosConfig || []).map((m) => ({
      ...m,
      costo: baseVal,
    })),
  }));
  persistConfigStorage('cetpro_config_careers_2026', nextCareers);
  return { nextCostos, nextCareers };
}

// Señal y estado autónomo del componente de costos
export const costosConfigSignal = signal<CostoGeneralConfig>(loadInitialCostosStorage());
export const costoModuloActualSignal = computed(
  () => costosConfigSignal().costoBaseModulo || COSTO_MODULO
);
export const pagoParcialActualSignal = computed(() =>
  Number((costoModuloActualSignal() / 2).toFixed(2))
);
export const plazoDiasActualSignal = computed(
  () => costosConfigSignal().plazoDiasReserva || PLAZO_DIAS_MATRICULA
);
export const permitirPagoParcialActualSignal = computed(
  () => costosConfigSignal().permitirPagoParcial !== false
);

export function saveCostosConfigToStorage(config: CostoGeneralConfig): void {
  costosConfigSignal.set(normalizarYGuardarCostos(config));
}

export function applyCostoBaseToAllModulesStorage(nuevoCostoBase: number): void {
  const { nextCostos, nextCareers } = aplicarCostoBaseGlobal(
    costosConfigSignal(),
    careersConfigSignal(),
    nuevoCostoBase
  );
  costosConfigSignal.set(nextCostos);
  careersConfigSignal.set(nextCareers);
}

export function getCostoForCareerAndModulo(careerName?: string, moduloNumero = 1): number {
  if (careerName) {
    const found = careersConfigSignal().find(
      (c) => c.nombre === careerName || c.id === careerName
    );
    const modCfg = found?.modulosConfig?.find((m) => m.numero === moduloNumero);
    if (modCfg && typeof modCfg.costo === 'number' && modCfg.costo > 0) {
      return modCfg.costo;
    }
    if (found && typeof found.costoModulo === 'number' && found.costoModulo > 0) {
      return found.costoModulo;
    }
  }
  const modItem = costosConfigSignal().costosPorModulo?.find(
    (m) => m.moduloNumero === moduloNumero
  );
  if (modItem && typeof modItem.costoTotal === 'number' && modItem.costoTotal > 0) {
    return modItem.costoTotal;
  }
  return costoModuloActualSignal();
}

@Component({
  selector: 'app-costos-matricula',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './costos-matricula.html',
  styleUrl: './costos-matricula.css',
})
export class CostosMatriculaComponent {
  readonly costosConfig = costosConfigSignal;
  readonly costoModuloActual = costoModuloActualSignal;
  readonly pagoParcialActual = pagoParcialActualSignal;
  readonly plazoDiasActual = plazoDiasActualSignal;
  readonly permitirPagoParcialActual = permitirPagoParcialActualSignal;
  readonly careersConfig = careersConfigSignal;
  readonly svc = this;

  readonly costoBaseInput = signal<number>(this.costosConfig().costoBaseModulo);
  readonly plazoDiasInput = signal<number>(this.costosConfig().plazoDiasReserva);
  readonly permitirParcialInput = signal<boolean>(this.costosConfig().permitirPagoParcial);

  saveCostosConfig(config: CostoGeneralConfig): void {
    saveCostosConfigToStorage(config);
  }

  applyCostoBaseToAllModules(nuevoCosto: number): void {
    applyCostoBaseToAllModulesStorage(nuevoCosto);
  }

  saveCareerConfig(career: Career): void {
    saveCareerConfigToStorage(career);
  }

  showToast(msg: string): void {
    console.log(msg);
  }

  handleSaveGeneralCostos(): void {
    const nuevoCosto = Math.max(1, Number(this.costoBaseInput()) || 105);
    const nuevoPlazo = Math.max(1, Number(this.plazoDiasInput()) || 5);
    const current = this.costosConfig();

    const updated: CostoGeneralConfig = {
      ...current,
      costoBaseModulo: nuevoCosto,
      plazoDiasReserva: nuevoPlazo,
      permitirPagoParcial: this.permitirParcialInput(),
      costosPorModulo: current.costosPorModulo.map((m) => ({
        ...m,
        costoTotal: nuevoCosto,
        pagoParcial50: Number((nuevoCosto / 2).toFixed(2)),
      })),
    };
    this.saveCostosConfig(updated);
    this.applyCostoBaseToAllModules(nuevoCosto);
  }

  updateIndividualModuloCost(moduloNumero: number, nuevoValor: any): void {
    const val = Math.max(1, Number(nuevoValor) || 105);
    const current = this.costosConfig();
    const updated: CostoGeneralConfig = {
      ...current,
      costosPorModulo: current.costosPorModulo.map((m) =>
        m.moduloNumero === moduloNumero
          ? {
              ...m,
              costoTotal: val,
              pagoParcial50: Number((val / 2).toFixed(2)),
            }
          : m
      ),
    };
    this.saveCostosConfig(updated);
  }

  updateCareerSpecificCost(career: Career, nuevoValor: any): void {
    const val = Math.max(1, Number(nuevoValor) || 105);
    const updatedCareer: Career = {
      ...career,
      costoModulo: val,
      modulosConfig: (career.modulosConfig || []).map((m) => ({
        ...m,
        costo: val,
      })),
    };
    this.saveCareerConfig(updatedCareer);
  }
}
