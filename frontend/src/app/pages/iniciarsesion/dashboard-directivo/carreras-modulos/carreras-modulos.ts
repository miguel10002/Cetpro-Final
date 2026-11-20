import { Component, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Career, OFFICIAL_CAREERS } from '../../../carreras/carreras.data';
function persistConfigStorage(key: string, data: any): void {
  if (typeof window !== 'undefined' && typeof localStorage !== 'undefined') {
    try {
      localStorage.setItem(key, JSON.stringify(data));
    } catch {}
  }
}

export interface ModuloConfig {
  numero: number;
  nombre: string;
  competencia: string;
  horas: number;
  costo: number;
  activo: boolean;
}

export function obtenerModulosDeCarrera(
  careerName: string
): { numero: number; nombre: string }[] {
  return [
    { numero: 1, nombre: `Fundamentos y Operaciones Básicas en ${careerName}` },
    { numero: 2, nombre: `Técnicas Intermedias y Procesos en ${careerName}` },
    { numero: 3, nombre: `Especialización Avanzada y Control de Calidad` },
    { numero: 4, nombre: `Gestión Productiva, Emprendimiento y Titulación` },
  ];
}

export function enrichCareerWithDefaultModulos(c: Career): Career {
  const officialMatch = OFFICIAL_CAREERS.find((oc) => oc.id === c.id);
  const fixedImagen =
    (!c.imagen || c.imagen.startsWith('https://lh3.googleusercontent.com/aida-public/')) && officialMatch
      ? officialMatch.imagen
      : c.imagen;
  const defaultMods = obtenerModulosDeCarrera(c.nombre);
  const modulosConfig: ModuloConfig[] =
    c.modulosConfig && c.modulosConfig.length > 0
      ? c.modulosConfig
      : defaultMods.map((dm, idx) => ({
          numero: dm.numero,
          nombre: dm.nombre,
          competencia: dm.nombre,
          horas: 255,
          costo: c.costoModulo || 105,
          activo: idx < 3,
        }));

  return {
    ...c,
    imagen: fixedImagen,
    activa: c.activa !== false,
    costoModulo: c.costoModulo || 105,
    modulosConfig,
  };
}

export function loadInitialCareersStorage(): Career[] {
  if (typeof window === 'undefined' || typeof localStorage === 'undefined') {
    return OFFICIAL_CAREERS.map(enrichCareerWithDefaultModulos);
  }
  try {
    const raw = localStorage.getItem('cetpro_config_careers_2026');
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed.map(enrichCareerWithDefaultModulos);
      }
    }
  } catch {}
  return OFFICIAL_CAREERS.map(enrichCareerWithDefaultModulos);
}

export function actualizarListaCarreras(list: Career[], career: Career): Career[] {
  const exists = list.some((c) => c.id === career.id);
  const enriched = enrichCareerWithDefaultModulos(career);
  const next = exists
    ? list.map((c) => (c.id === career.id ? enriched : c))
    : [...list, enriched];
  persistConfigStorage('cetpro_config_careers_2026', next);
  return next;
}

export function alternarCarreraActivaEnLista(list: Career[], careerId: string): Career[] {
  const next = list.map((c) => (c.id === careerId ? { ...c, activa: !c.activa } : c));
  persistConfigStorage('cetpro_config_careers_2026', next);
  return next;
}

export function eliminarCarreraDeLista(list: Career[], careerId: string): Career[] {
  const next = list.filter((c) => c.id !== careerId);
  persistConfigStorage('cetpro_config_careers_2026', next);
  return next;
}

export function actualizarModuloEnCarrera(
  list: Career[],
  careerId: string,
  modulo: ModuloConfig
): Career[] {
  const next = list.map((c) => {
    if (c.id !== careerId) return c;
    const currentMods = c.modulosConfig || [];
    const exists = currentMods.some((m) => m.numero === modulo.numero);
    const updatedMods = exists
      ? currentMods.map((m) => (m.numero === modulo.numero ? modulo : m))
      : [...currentMods, modulo];
    return {
      ...c,
      modulosConfig: updatedMods.sort((a, b) => a.numero - b.numero),
    };
  });
  persistConfigStorage('cetpro_config_careers_2026', next);
  return next;
}

export function alternarModuloActivoEnCarrera(
  list: Career[],
  careerId: string,
  moduloNumero: number
): Career[] {
  const next = list.map((c) => {
    if (c.id !== careerId) return c;
    const currentMods = c.modulosConfig || [];
    const updatedMods = currentMods.map((m) =>
      m.numero === moduloNumero ? { ...m, activo: !m.activo } : m
    );
    return {
      ...c,
      modulosConfig: updatedMods,
    };
  });
  persistConfigStorage('cetpro_config_careers_2026', next);
  return next;
}

export function eliminarModuloDeCarreraEnLista(
  list: Career[],
  careerId: string,
  moduloNumero: number
): Career[] {
  const next = list.map((c) => {
    if (c.id !== careerId) return c;
    const currentMods = c.modulosConfig || [];
    return {
      ...c,
      modulosConfig: currentMods.filter((m) => m.numero !== moduloNumero),
    };
  });
  persistConfigStorage('cetpro_config_careers_2026', next);
  return next;
}

// Señal y estado autónomo del componente de carreras y módulos
export const careersConfigSignal = signal<Career[]>(loadInitialCareersStorage());
export const activeCareersConfigSignal = computed(() =>
  careersConfigSignal().filter((c) => c.activa !== false)
);

export function saveCareerConfigToStorage(career: Career): void {
  careersConfigSignal.set(actualizarListaCarreras(careersConfigSignal(), career));
}

export function toggleCareerActivaInStorage(careerId: string): void {
  careersConfigSignal.set(alternarCarreraActivaEnLista(careersConfigSignal(), careerId));
}

export function deleteCareerConfigFromStorage(careerId: string): void {
  careersConfigSignal.set(eliminarCarreraDeLista(careersConfigSignal(), careerId));
}

export function saveModuloForCareerInStorage(careerId: string, modulo: ModuloConfig): void {
  careersConfigSignal.set(actualizarModuloEnCarrera(careersConfigSignal(), careerId, modulo));
}

export function toggleModuloActivoInStorage(careerId: string, moduloNumero: number): void {
  careersConfigSignal.set(
    alternarModuloActivoEnCarrera(careersConfigSignal(), careerId, moduloNumero)
  );
}

export function deleteModuloFromCareerInStorage(careerId: string, moduloNumero: number): void {
  careersConfigSignal.set(
    eliminarModuloDeCarreraEnLista(careersConfigSignal(), careerId, moduloNumero)
  );
}

export function getModulosByCareerName(careerName: string): ModuloConfig[] {
  const found = careersConfigSignal().find(
    (c) => c.nombre === careerName || c.id === careerName
  );
  if (found && found.modulosConfig && found.modulosConfig.length > 0) {
    return found.modulosConfig.filter((m) => m.activo);
  }
  return obtenerModulosDeCarrera(careerName).map((m) => ({
    numero: m.numero,
    nombre: m.nombre,
    competencia: m.nombre,
    horas: 255,
    costo: 105,
    activo: true,
  }));
}

@Component({
  selector: 'app-carreras-modulos',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './carreras-modulos.html',
  styleUrl: './carreras-modulos.css',
})
export class CarrerasModulosComponent {
  readonly careersConfig = careersConfigSignal;
  readonly activeCareersConfig = activeCareersConfigSignal;
  readonly svc = this;

  readonly searchCareerConfig = signal<string>('');
  readonly selectedCareerForModulos = signal<Career | null>(null);

  readonly showCareerModal = signal<boolean>(false);
  readonly isEditingCareer = signal<boolean>(false);
  readonly careerForm = signal<{
    id: string;
    numero: number;
    nombre: string;
    category: string;
    badge: string;
    horas: string;
    cupoTotal: number;
    costoModulo: number;
    imagen: string;
    summary: string;
    laboral: string;
    activa: boolean;
  }>({
    id: '',
    numero: 11,
    nombre: '',
    category: 'computacion',
    badge: 'Tecnología',
    horas: '1,020 hrs',
    cupoTotal: 25,
    costoModulo: 105,
    imagen: '/imagenes/carreras/nueva-carrera.jpg',
    summary: '',
    laboral: '',
    activa: true,
  });

  readonly showModuloModal = signal<boolean>(false);
  readonly isEditingModulo = signal<boolean>(false);
  readonly moduloForm = signal<ModuloConfig>({
    numero: 1,
    nombre: '',
    competencia: '',
    horas: 255,
    costo: 105,
    activo: true,
  });

  costoModuloActual(): number {
    return 105;
  }

  saveCareerConfig(career: Career): void {
    saveCareerConfigToStorage(career);
  }

  toggleCareerActiva(careerId: string): void {
    toggleCareerActivaInStorage(careerId);
  }

  deleteCareerConfig(careerId: string): void {
    deleteCareerConfigFromStorage(careerId);
  }

  saveModuloForCareer(careerId: string, modulo: ModuloConfig): void {
    saveModuloForCareerInStorage(careerId, modulo);
  }

  toggleModuloActivo(careerId: string, moduloNumero: number): void {
    toggleModuloActivoInStorage(careerId, moduloNumero);
  }

  deleteModuloFromCareer(careerId: string, moduloNumero: number): void {
    deleteModuloFromCareerInStorage(careerId, moduloNumero);
  }

  showToast(msg: string): void {
    console.log(msg);
  }

  readonly filteredCareers = computed(() => {
    const q = this.searchCareerConfig().toLowerCase().trim();
    const list = this.careersConfig();
    if (!q) return list;
    return list.filter(
      (c) =>
        c.nombre.toLowerCase().includes(q) ||
        c.badge.toLowerCase().includes(q) ||
        c.category.toLowerCase().includes(q)
    );
  });

  readonly activeCareerModulosObj = computed(() => {
    const sel = this.selectedCareerForModulos();
    if (!sel) return null;
    return this.careersConfig().find((c) => c.id === sel.id) || null;
  });

  openNewCareerModal(): void {
    const nextNum = this.careersConfig().length + 1;
    this.isEditingCareer.set(false);
    this.careerForm.set({
      id: `carrera-${Date.now()}`,
      numero: nextNum,
      nombre: '',
      category: 'computacion',
      badge: 'Tecnología',
      horas: '1,020 hrs',
      cupoTotal: 25,
      costoModulo: 105,
      imagen:
        'https://lh3.googleusercontent.com/aida-public/AB6AXuCmU87OV7-a652aa0U3IodjacKDaJbss67SFtAFy_DpL7kc8xtWFT0meBnmuLz6Oaupw5FDVhut2rTJcvlwGYTYD31m405nkGu-H2Kx9eT4-MhbaNZNe6idzlUByvr14Tk8jqFfFMrL1oKg16U7qGcz8KQqc3lKtPwXfNbRkgwupLQdS8SL2cxCs_XFDwj99huePSraWRRxxxmUZtxN7dzae7VSAIkM63_jYtrGLmL0DMghETkYfxY3og',
      summary: '',
      laboral: '',
      activa: true,
    });
    this.showCareerModal.set(true);
  }

  openEditCareerModal(c: Career): void {
    this.isEditingCareer.set(true);
    this.careerForm.set({
      id: c.id,
      numero: c.numero || 1,
      nombre: c.nombre,
      category: c.category || 'computacion',
      badge: c.badge || 'Técnico',
      horas: c.horas || '1,020 hrs',
      cupoTotal: c.cupoTotal || 25,
      costoModulo: c.costoModulo || 105,
      imagen: c.imagen,
      summary: c.summary || '',
      laboral: c.laboral || '',
      activa: c.activa !== false,
    });
    this.showCareerModal.set(true);
  }

  updateCareerField(field: string, value: any): void {
    this.careerForm.update((prev) => ({ ...prev, [field]: value }));
  }

  saveCareer(event: Event): void {
    event.preventDefault();
    const cf = this.careerForm();
    if (!cf.nombre.trim()) return;

    const existingCareer = this.careersConfig().find((c) => c.id === (cf.id || ''));
    const baseCareer: Career = {
      id: cf.id || `carrera-${Date.now()}`,
      routeSlug: existingCareer?.routeSlug || `carrera-${cf.numero}`,
      icono: existingCareer?.icono || 'school',
      materialIcon: existingCareer?.materialIcon || 'school',
      modules: existingCareer?.modules || ['Módulo 1', 'Módulo 2', 'Módulo 3', 'Módulo 4'],
      numero: cf.numero,
      nombre: cf.nombre.trim(),
      category: cf.category as Career['category'],
      badge: cf.badge.trim() || 'Técnico',
      horas: cf.horas.trim() || '1,020 hrs',
      cupoTotal: Math.max(1, Number(cf.cupoTotal) || 25),
      costoModulo: Math.max(1, Number(cf.costoModulo) || 105),
      imagen: cf.imagen,
      summary: cf.summary.trim(),
      laboral: cf.laboral.trim(),
      activa: cf.activa,
    };

    if (existingCareer && existingCareer.modulosConfig) {
      baseCareer.modulosConfig = existingCareer.modulosConfig;
    }

    this.saveCareerConfig(baseCareer);
    this.showCareerModal.set(false);
  }

  toggleCareerStatus(c: Career): void {
    this.toggleCareerActiva(c.id);
  }

  deleteCareer(c: Career): void {
    if (this.careersConfig().length <= 1) {
      return;
    }
    if (this.selectedCareerForModulos()?.id === c.id) {
      this.selectedCareerForModulos.set(null);
    }
    this.deleteCareerConfig(c.id);
  }

  openModulosManager(c: Career): void {
    this.selectedCareerForModulos.set(c);
  }

  openNewModuloModal(c: Career): void {
    const mods = c.modulosConfig || [];
    const nextNum = mods.length > 0 ? Math.max(...mods.map((m) => m.numero)) + 1 : 1;
    this.isEditingModulo.set(false);
    this.moduloForm.set({
      numero: nextNum,
      nombre: `Módulo ${nextNum}: Nuevo Módulo Formativo`,
      competencia: '',
      horas: 255,
      costo: c.costoModulo ?? 105,
      activo: true,
    });
    this.showModuloModal.set(true);
  }

  openEditModuloModal(mod: ModuloConfig): void {
    this.isEditingModulo.set(true);
    this.moduloForm.set({ ...mod });
    this.showModuloModal.set(true);
  }

  updateModuloField(field: keyof ModuloConfig, value: any): void {
    this.moduloForm.update((prev) => ({ ...prev, [field]: value }));
  }

  saveModulo(event: Event): void {
    event.preventDefault();
    const career = this.activeCareerModulosObj();
    if (!career) return;
    const m = this.moduloForm();
    if (!m.nombre.trim()) return;

    this.saveModuloForCareer(career.id, {
      numero: Math.max(1, Number(m.numero) || 1),
      nombre: m.nombre.trim(),
      competencia: m.competencia.trim() || m.nombre.trim(),
      horas: Math.max(10, Number(m.horas) || 255),
      costo: Math.max(1, Number(m.costo) || 105),
      activo: m.activo,
    });
    this.showModuloModal.set(false);
  }

  toggleModuloStatus(careerId: string, mod: ModuloConfig): void {
    this.toggleModuloActivo(careerId, mod.numero);
  }

  deleteModulo(careerId: string, mod: ModuloConfig): void {
    this.deleteModuloFromCareer(careerId, mod.numero);
  }
}
