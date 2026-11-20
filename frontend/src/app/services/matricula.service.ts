import { Injectable, signal, computed } from '@angular/core';
import type { Career } from '../pages/carreras/carreras';
import {
  COSTO_MODULO,
  CostoGeneralConfig,
  aplicarCostoBaseGlobal,
  loadInitialCostosStorage,
  normalizarYGuardarCostos,
} from '../pages/iniciarsesion/dashboard-directivo/costos-matricula/costos-matricula';
import {
  PeriodoMatriculaConfig,
  actualizarListaPeriodos,
  alternarPeriodoActivoEnLista,
  eliminarPeriodoDeLista,
  loadInitialPeriodosStorage,
} from '../pages/iniciarsesion/dashboard-directivo/periodos-matricula/periodos-matricula';
import {
  ModuloConfig,
  actualizarListaCarreras,
  actualizarModuloEnCarrera,
  alternarCarreraActivaEnLista,
  alternarModuloActivoEnCarrera,
  eliminarCarreraDeLista,
  eliminarModuloDeCarreraEnLista,
  loadInitialCareersStorage,
  obtenerModulosDeCarrera,
} from '../pages/iniciarsesion/dashboard-directivo/carreras-modulos/carreras-modulos';
import {
  TurnoConfig,
  actualizarListaTurnos,
  alternarTurnoActivoEnLista,
  eliminarTurnoDeLista,
  loadInitialTurnosStorage,
} from '../pages/iniciarsesion/dashboard-directivo/turnos/turnos';
import {
  AdminUserAccount,
  UserRole,
  actualizarListaAdminUsers,
  alternarAdminUserActivoEnLista,
  eliminarAdminUserDeLista,
  loadInitialAdminUsersStorage,
  validarCredencialesLogin,
} from '../pages/iniciarsesion/dashboard-directivo/usuarios-administrativos/usuarios-administrativos';
import { createDefaultDraftMatriculaForm } from '../pages/matricula/matricula';
import {
  INITIAL_MATRICULAS,
  MatriculaRecord,
  normalizarMatriculaRecord,
} from '../pages/iniciarsesion/dashboard-secretariado/matriculas/matriculas';
import {
  UnifiedStudent,
  buildUnifiedStudents,
} from '../pages/iniciarsesion/dashboard-secretariado/estudiantes-activos/estudiantes-activos';
import {
  cambiarEstadoEstudianteLogico,
} from '../pages/iniciarsesion/dashboard-secretariado/retirados-eliminados/retirados-eliminados';

@Injectable({
  providedIn: 'root',
})
export class MatriculaService {
  readonly matriculas = signal<MatriculaRecord[]>(this.loadInitialMatriculas());
  readonly isAuthenticated = signal<boolean>(this.loadInitialAuth());
  readonly currentUserRole = signal<UserRole>(this.loadInitialRole());
  readonly directoradoViewMode = signal<'menu' | 'configuracion' | 'sistema' | 'sistema-matricula'>('menu');
  readonly currentAdminUser = signal<AdminUserAccount | null>(null);
  readonly selectedCareerParam = signal<string | undefined>(undefined);
  readonly deviceWidth = signal<'fluid' | 'desktop' | 'tablet' | 'mobile'>('fluid');
  readonly toastMessage = signal<string | null>(null);
  readonly submittedMatriculaRecord = signal<MatriculaRecord | null>(null);

  draftMatriculaForm = createDefaultDraftMatriculaForm();

  resetDraftMatriculaForm(): void {
    this.submittedMatriculaRecord.set(null);
    this.draftMatriculaForm = createDefaultDraftMatriculaForm();
  }

  readonly periodosConfig = signal<PeriodoMatriculaConfig[]>(loadInitialPeriodosStorage());
  readonly careersConfig = signal<Career[]>(loadInitialCareersStorage());
  readonly turnosConfig = signal<TurnoConfig[]>(loadInitialTurnosStorage());
  readonly costosConfig = signal<CostoGeneralConfig>(loadInitialCostosStorage());
  readonly adminUsers = signal<AdminUserAccount[]>(loadInitialAdminUsersStorage());

  readonly periodoActivo = computed(
    () => this.periodosConfig().find((p) => p.activo) || this.periodosConfig()[0]
  );
  readonly activeCareersConfig = computed(() =>
    this.careersConfig().filter((c) => c.activa !== false)
  );
  readonly activeTurnosConfig = computed(() =>
    this.turnosConfig().filter((t) => t.activo)
  );
  readonly costoModuloActual = computed(
    () => this.costosConfig().costoBaseModulo || COSTO_MODULO
  );
  readonly pagoParcialActual = computed(() =>
    Number((this.costoModuloActual() / 2).toFixed(2))
  );
  readonly plazoDiasActual = computed(
    () =>
      this.periodoActivo()?.plazoDiasValidacion ||
      this.costosConfig().plazoDiasReserva ||
      5
  );
  readonly permitirPagoParcialActual = computed(
    () => this.costosConfig().permitirPagoParcial !== false
  );
  readonly secretariaAccounts = computed(() =>
    this.adminUsers().filter((u) => u.rol === 'secretaria')
  );

  getCostoForCareerAndModulo(careerName?: string, moduloNumero = 1): number {
    if (careerName) {
      const found = this.careersConfig().find(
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
    const modItem = this.costosConfig().costosPorModulo?.find(
      (m) => m.moduloNumero === moduloNumero
    );
    if (modItem && typeof modItem.costoTotal === 'number' && modItem.costoTotal > 0) {
      return modItem.costoTotal;
    }
    return this.costoModuloActual();
  }

  readonly viewingRecord = signal<MatriculaRecord | null>(null);
  readonly editingRecord = signal<MatriculaRecord | null>(null);
  readonly confirmPaymentRecord = signal<MatriculaRecord | null>(null);
  readonly studentHistoryDni = signal<string | null>(null);
  readonly showAddModal = signal<boolean>(false);
  readonly viewingStudent = signal<UnifiedStudent | null>(null);
  readonly editingStudent = signal<UnifiedStudent | null>(null);
  readonly deletingStudent = signal<UnifiedStudent | null>(null);
  readonly retiringStudent = signal<UnifiedStudent | null>(null);
  readonly restoringStudent = signal<UnifiedStudent | null>(null);

  readonly searchTerm = signal<string>('');
  readonly filterCareer = signal<string>('all');
  readonly filterModulo = signal<string>('all');
  readonly filterTurno = signal<string>('all');
  readonly filterPeriodo = signal<string>('all');
  readonly filterStatus = signal<string>('all');
  readonly filterRetiradosEstado = signal<'ALL' | 'RETIRADO' | 'ELIMINADO'>('ALL');

  readonly activeMatriculas = computed(() =>
    this.matriculas().filter(
      (m) => m.estadoEstudiante !== 'RETIRADO' && m.estadoEstudiante !== 'ELIMINADO'
    )
  );

  readonly allUniqueStudents = computed(() => buildUnifiedStudents(this.matriculas()));
  readonly uniqueStudents = computed(() =>
    this.allUniqueStudents().filter((s) => s.estadoEstudiante === 'ACTIVO')
  );
  readonly retiredOrDeletedStudents = computed(() =>
    this.allUniqueStudents().filter(
      (s) =>
        s.estadoEstudiante === 'RETIRADO' || s.estadoEstudiante === 'ELIMINADO'
    )
  );

  tienePagoOHistorial(records: MatriculaRecord[]): boolean {
    return (records || []).some(
      (m) =>
        (m.montoPagado || 0) > 0 ||
        m.estado === 'PAGADO' ||
        m.estado === 'PAGO PARCIAL' ||
        (m.moduloNumero || 1) > 1 ||
        (m.pagosHistorial?.length || m.historialPagos?.length || 0) > 0
    );
  }

  private loadInitialMatriculas(): MatriculaRecord[] {
    if (typeof window === 'undefined' || typeof localStorage === 'undefined') {
      return INITIAL_MATRICULAS.map((m) => normalizarMatriculaRecord(m));
    }
    try {
      localStorage.removeItem('cetpro_matriculas_2026');
      localStorage.removeItem('cetpro_matriculas_clean_2026');
      const saved = localStorage.getItem('cetpro_matriculas_v2_2026');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          const normalized = parsed.map((m) => normalizarMatriculaRecord(m));
          return normalized;
        }
      }
    } catch (e) {
      console.error('Error reading from localStorage', e);
    }
    return INITIAL_MATRICULAS.map((m) => normalizarMatriculaRecord(m));
  }

  private loadInitialAuth(): boolean {
    if (typeof window === 'undefined' || typeof localStorage === 'undefined') return false;
    try {
      return localStorage.getItem('cetpro_auth_session') === 'true';
    } catch {
      return false;
    }
  }

  private loadInitialRole(): UserRole {
    if (typeof window === 'undefined' || typeof localStorage === 'undefined') return 'directorado';
    try {
      const savedRole = localStorage.getItem('cetpro_auth_role');
      if (savedRole === 'secretaria' || savedRole === 'directorado') {
        return savedRole;
      }
    } catch {}
    return 'directorado';
  }

  savePeriodoConfig(periodo: PeriodoMatriculaConfig): void {
    this.periodosConfig.set(actualizarListaPeriodos(this.periodosConfig(), periodo));
  }

  togglePeriodoActivo(id: string): void {
    this.periodosConfig.set(alternarPeriodoActivoEnLista(this.periodosConfig(), id));
  }

  deletePeriodoConfig(id: string): void {
    this.periodosConfig.set(eliminarPeriodoDeLista(this.periodosConfig(), id));
  }

  saveCareerConfig(career: Career): void {
    this.careersConfig.set(actualizarListaCarreras(this.careersConfig(), career));
  }

  toggleCareerActiva(careerId: string): void {
    this.careersConfig.set(alternarCarreraActivaEnLista(this.careersConfig(), careerId));
  }

  deleteCareerConfig(careerId: string): void {
    this.careersConfig.set(eliminarCarreraDeLista(this.careersConfig(), careerId));
  }

  saveModuloForCareer(careerId: string, modulo: ModuloConfig): void {
    this.careersConfig.set(actualizarModuloEnCarrera(this.careersConfig(), careerId, modulo));
  }

  toggleModuloActivo(careerId: string, moduloNumero: number): void {
    this.careersConfig.set(
      alternarModuloActivoEnCarrera(this.careersConfig(), careerId, moduloNumero)
    );
  }

  deleteModuloFromCareer(careerId: string, moduloNumero: number): void {
    this.careersConfig.set(
      eliminarModuloDeCarreraEnLista(this.careersConfig(), careerId, moduloNumero)
    );
  }

  getModulosByCareerName(careerName: string): ModuloConfig[] {
    const found = this.careersConfig().find(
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
      costo: this.costoModuloActual(),
      activo: true,
    }));
  }

  saveTurnoConfig(turno: TurnoConfig): void {
    this.turnosConfig.set(actualizarListaTurnos(this.turnosConfig(), turno));
  }

  toggleTurnoActivo(id: string): void {
    this.turnosConfig.set(alternarTurnoActivoEnLista(this.turnosConfig(), id));
  }

  deleteTurnoConfig(id: string): void {
    this.turnosConfig.set(eliminarTurnoDeLista(this.turnosConfig(), id));
  }

  saveCostosConfig(config: CostoGeneralConfig): void {
    this.costosConfig.set(normalizarYGuardarCostos(config));
  }

  applyCostoBaseToAllModules(nuevoCostoBase: number): void {
    const { nextCostos, nextCareers } = aplicarCostoBaseGlobal(
      this.costosConfig(),
      this.careersConfig(),
      nuevoCostoBase
    );
    this.costosConfig.set(nextCostos);
    this.careersConfig.set(nextCareers);
  }

  saveAdminUser(user: AdminUserAccount): void {
    this.adminUsers.set(actualizarListaAdminUsers(this.adminUsers(), user));
  }

  toggleAdminUserActive(id: string): void {
    this.adminUsers.set(alternarAdminUserActivoEnLista(this.adminUsers(), id));
  }

  deleteAdminUser(id: string): void {
    this.adminUsers.set(eliminarAdminUserDeLista(this.adminUsers(), id));
  }

  authenticateUser(
    role: UserRole,
    identifier: string,
    passwordInput: string
  ): { ok: boolean; error?: string; account?: AdminUserAccount } {
    const res = validarCredencialesLogin(
      role,
      identifier,
      passwordInput,
      this.secretariaAccounts()
    );
    if (!res.ok) return { ok: false, error: res.error };
    if (role === 'directorado') {
      this.loginSuccess('directorado');
      return { ok: true };
    }
    if (res.updatedAccount) {
      this.saveAdminUser(res.updatedAccount);
      this.currentAdminUser.set(res.updatedAccount);
    }
    this.loginSuccess('secretaria');
    return { ok: true, account: res.updatedAccount };
  }

  private persistMatriculas(list: MatriculaRecord[]): void {
    this.matriculas.set(list);
    if (typeof window !== 'undefined' && typeof localStorage !== 'undefined') {
      try {
        localStorage.setItem('cetpro_matriculas_v2_2026', JSON.stringify(list));
      } catch (e) {
        console.error('Error saving to localStorage', e);
      }
    }
  }

  showToast(msg: string): void {
    this.toastMessage.set(msg);
    setTimeout(() => {
      if (this.toastMessage() === msg) this.toastMessage.set(null);
    }, 3500);
  }

  loginSuccess(role: UserRole): void {
    this.currentUserRole.set(role);
    this.isAuthenticated.set(true);
    if (typeof window !== 'undefined' && typeof localStorage !== 'undefined') {
      try {
        localStorage.setItem('cetpro_auth_session', 'true');
        localStorage.setItem('cetpro_auth_role', role);
      } catch {}
    }
  }

  logout(): void {
    this.isAuthenticated.set(false);
    this.currentAdminUser.set(null);
    if (typeof window !== 'undefined' && typeof localStorage !== 'undefined') {
      try {
        localStorage.removeItem('cetpro_auth_session');
      } catch {}
    }
  }

  addMatricula(newRecord: MatriculaRecord): void {
    const defaultCost = this.getCostoForCareerAndModulo(
      newRecord.carrera,
      newRecord.moduloNumero || 1
    );
    const normalized = normalizarMatriculaRecord(newRecord, defaultCost);
    this.persistMatriculas([normalized, ...this.matriculas()]);
  }

  updateMatricula(updated: MatriculaRecord): void {
    const defaultCost = this.getCostoForCareerAndModulo(
      updated.carrera,
      updated.moduloNumero || 1
    );
    const normalized = normalizarMatriculaRecord(updated, defaultCost);
    const next = this.matriculas().map((m) => (m.id === normalized.id ? normalized : m));
    this.persistMatriculas(next);
  }

  deleteMatricula(id: string): void {
    const prev = this.matriculas();
    const target = prev.find((m) => m.id === id);
    if (!target) return;
    this.deleteStudent(target.dni);
  }

  deleteStudent(dni: string): boolean {
    const cleanDni = dni.trim();
    const prev = this.matriculas();
    const activeRecordsForDni = prev.filter(
      (m) => m.dni.trim() === cleanDni && m.estadoEstudiante !== 'ELIMINADO'
    );

    if (!this.tienePagoOHistorial(activeRecordsForDni)) {
      const next = prev.filter(
        (m) => !(m.dni.trim() === cleanDni && m.estadoEstudiante !== 'ELIMINADO')
      );
      this.persistMatriculas(next);
      return false;
    }

    const next = cambiarEstadoEstudianteLogico(
      prev,
      cleanDni,
      'ELIMINADO',
      'Eliminado lógicamente desde el directorio de estudiantes'
    );
    this.persistMatriculas(next);
    return true;
  }

  changeStudentStatus(
    dni: string,
    nuevoEstado: 'ACTIVO' | 'RETIRADO' | 'ELIMINADO',
    motivo?: string
  ): void {
    const next = cambiarEstadoEstudianteLogico(this.matriculas(), dni, nuevoEstado, motivo);
    this.persistMatriculas(next);
  }

  resetData(): void {
    const initial = INITIAL_MATRICULAS.map((m) => normalizarMatriculaRecord(m, this.costoModuloActual()));
    this.persistMatriculas(initial);
    if (typeof window !== 'undefined' && typeof localStorage !== 'undefined') {
      localStorage.removeItem('cetpro_matriculas_2026');
      localStorage.removeItem('cetpro_matriculas_clean_2026');
      // persistMatriculas ya guardo los registros iniciales.
    }
  }

  clearFilters(): void {
    this.searchTerm.set('');
    this.filterCareer.set('all');
    this.filterModulo.set('all');
    this.filterTurno.set('all');
    this.filterPeriodo.set('all');
    this.filterStatus.set('all');
  }
}
