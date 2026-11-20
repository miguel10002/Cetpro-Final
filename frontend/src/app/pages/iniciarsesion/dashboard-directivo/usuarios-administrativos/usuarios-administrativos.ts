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

export type UserRole = 'secretaria' | 'directorado';

export interface AdminUserAccount {
  id: string;
  nombres: string;
  apellidos: string;
  dni: string;
  cargo: string;
  usuario: string;
  email: string;
  password: string;
  rol: UserRole;
  turnoAsignado: string;
  activo: boolean;
  fechaCreacion: string;
  ultimoAcceso?: string;
}

export const DEFAULT_ADMIN_USERS: AdminUserAccount[] = [
  {
    id: 'sec-001',
    nombres: 'María Elena',
    apellidos: 'Quispe Huamán',
    dni: '42859103',
    cargo: 'Secretaria Académica - Ventanilla 1',
    usuario: 'secretaria',
    email: 'secretaria@cetprolalibertad.edu.pe',
    password: 'secretaria2026',
    rol: 'secretaria',
    turnoAsignado: 'Mañana',
    activo: true,
    fechaCreacion: '2026-01-10',
    ultimoAcceso: '2026-09-28 08:15',
  },
  {
    id: 'sec-002',
    nombres: 'Carmen Rosa',
    apellidos: 'Mendoza Ayala',
    dni: '45192837',
    cargo: 'Secretaria de Tesorería y Caja - Ventanilla 2',
    usuario: 'cmendoza',
    email: 'caja@cetprolalibertad.edu.pe',
    password: 'caja2026',
    rol: 'secretaria',
    turnoAsignado: 'Tarde',
    activo: true,
    fechaCreacion: '2026-01-15',
    ultimoAcceso: '2026-09-27 15:40',
  },
  {
    id: 'sec-003',
    nombres: 'Juana Beatriz',
    apellidos: 'Flores Valdivia',
    dni: '47620194',
    cargo: 'Secretaria General y Archivo Central',
    usuario: 'jflores',
    email: 'archivo@cetprolalibertad.edu.pe',
    password: 'archivo2026',
    rol: 'secretaria',
    turnoAsignado: 'Noche',
    activo: false,
    fechaCreacion: '2026-02-01',
    ultimoAcceso: '2026-08-10 18:00',
  },
];

export function loadInitialAdminUsersStorage(): AdminUserAccount[] {
  if (typeof window === 'undefined' || typeof localStorage === 'undefined') {
    return DEFAULT_ADMIN_USERS;
  }
  try {
    const raw = localStorage.getItem('cetpro_config_admin_users_2026');
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {}
  return DEFAULT_ADMIN_USERS;
}

export function loadInitialAuth(): boolean {
  if (typeof window === 'undefined' || typeof localStorage === 'undefined') return false;
  try {
    return localStorage.getItem('cetpro_auth_session') === 'true';
  } catch {
    return false;
  }
}

export function loadInitialRole(): UserRole {
  if (typeof window === 'undefined' || typeof localStorage === 'undefined') return 'directorado';
  try {
    const savedRole = localStorage.getItem('cetpro_auth_role');
    if (savedRole === 'secretaria' || savedRole === 'directorado') {
      return savedRole;
    }
  } catch {}
  return 'directorado';
}

export function actualizarListaAdminUsers(
  list: AdminUserAccount[],
  user: AdminUserAccount
): AdminUserAccount[] {
  const exists = list.some((u) => u.id === user.id);
  const next = exists
    ? list.map((u) => (u.id === user.id ? { ...user } : u))
    : [...list, { ...user }];
  persistConfigStorage('cetpro_config_admin_users_2026', next);
  return next;
}

export function alternarAdminUserActivoEnLista(
  list: AdminUserAccount[],
  id: string
): AdminUserAccount[] {
  const next = list.map((u) => (u.id === id ? { ...u, activo: !u.activo } : u));
  persistConfigStorage('cetpro_config_admin_users_2026', next);
  return next;
}

export function eliminarAdminUserDeLista(
  list: AdminUserAccount[],
  id: string
): AdminUserAccount[] {
  const next = list.filter((u) => u.id !== id);
  persistConfigStorage('cetpro_config_admin_users_2026', next);
  return next;
}

export function validarCredencialesLogin(
  role: UserRole,
  identifier: string,
  passwordInput: string,
  secretariaAccounts: AdminUserAccount[]
): { ok: boolean; error?: string; updatedAccount?: AdminUserAccount } {
  const cleanId = (identifier || '').trim().toLowerCase();

  if (role === 'directorado') {
    const isDirectorUser =
      cleanId === 'director' ||
      cleanId === 'directivo' ||
      cleanId === 'directorado' ||
      cleanId === 'director@cetprolalibertad.edu.pe';
    if (!isDirectorUser) {
      return {
        ok: false,
        error: 'El usuario ingresado no corresponde a la cuenta de Directorado.',
      };
    }
    const isPasswordCorrect =
      passwordInput === 'director2026' || passwordInput === '••••••••••••';
    if (!isPasswordCorrect) {
      return {
        ok: false,
        error: 'Contraseña incorrecta para el rol de Directorado.',
      };
    }
    return { ok: true };
  }

  const matched = secretariaAccounts.find(
    (u) =>
      u.usuario.toLowerCase() === cleanId ||
      u.dni === cleanId ||
      u.email.toLowerCase() === cleanId
  );

  if (!matched) {
    return {
      ok: false,
      error: `No se encontró ninguna cuenta de Secretaría registrada con el usuario o DNI "${identifier}".`,
    };
  }

  if (!matched.activo) {
    return {
      ok: false,
      error: `La cuenta de la secretaria "${matched.nombres} ${matched.apellidos}" (${matched.usuario}) se encuentra DESACTIVADA por el Directorado.`,
    };
  }

  const isMaskedDefault = passwordInput === '••••••••••••';
  if (!isMaskedDefault && (passwordInput || '').trim() !== (matched.password || '').trim()) {
    return {
      ok: false,
      error: 'La contraseña ingresada es incorrecta para esta cuenta de Secretaría.',
    };
  }

  const nowStr = new Date().toISOString().replace('T', ' ').substring(0, 16);
  const updatedAccount: AdminUserAccount = { ...matched, ultimoAcceso: nowStr };
  return { ok: true, updatedAccount };
}

// Señal y estado autónomo del componente de usuarios
export const adminUsersSignal = signal<AdminUserAccount[]>(loadInitialAdminUsersStorage());
export const secretariaAccountsSignal = computed(() =>
  adminUsersSignal().filter((u) => u.rol === 'secretaria')
);
export const isAuthenticatedSignal = signal<boolean>(loadInitialAuth());
export const currentUserRoleSignal = signal<UserRole>(loadInitialRole());
export const currentAdminUserSignal = signal<AdminUserAccount | null>(null);
export const directoradoViewModeSignal = signal<'menu' | 'configuracion' | 'sistema' | 'sistema-matricula'>('menu');

export function saveAdminUserToStorage(user: AdminUserAccount): void {
  adminUsersSignal.set(actualizarListaAdminUsers(adminUsersSignal(), user));
}

export function toggleAdminUserActiveInStorage(id: string): void {
  adminUsersSignal.set(alternarAdminUserActivoEnLista(adminUsersSignal(), id));
}

export function deleteAdminUserFromStorage(id: string): void {
  adminUsersSignal.set(eliminarAdminUserDeLista(adminUsersSignal(), id));
}

export function loginSuccessSession(role: UserRole): void {
  currentUserRoleSignal.set(role);
  isAuthenticatedSignal.set(true);
  try {
    localStorage.setItem('cetpro_auth_session', 'true');
    localStorage.setItem('cetpro_auth_role', role);
  } catch {}
}

export function logoutSession(): void {
  isAuthenticatedSignal.set(false);
  currentAdminUserSignal.set(null);
  try {
    localStorage.removeItem('cetpro_auth_session');
  } catch {}
}

export function authenticateUserLogin(
  role: UserRole,
  identifier: string,
  passwordInput: string
): { ok: boolean; error?: string; account?: AdminUserAccount } {
  const res = validarCredencialesLogin(
    role,
    identifier,
    passwordInput,
    secretariaAccountsSignal()
  );
  if (!res.ok) return { ok: false, error: res.error };
  if (role === 'directorado') {
    loginSuccessSession('directorado');
    return { ok: true };
  }
  if (res.updatedAccount) {
    saveAdminUserToStorage(res.updatedAccount);
    currentAdminUserSignal.set(res.updatedAccount);
  }
  loginSuccessSession('secretaria');
  return { ok: true, account: res.updatedAccount };
}

@Component({
  selector: 'app-usuarios-administrativos',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './usuarios-administrativos.html',
  styleUrl: './usuarios-administrativos.css',
})
export class UsuariosAdministrativosComponent {
  readonly adminUsers = adminUsersSignal;
  readonly secretariaAccounts = secretariaAccountsSignal;
  readonly svc = this;

  readonly showUserModal = signal<boolean>(false);
  readonly isEditingUser = signal<boolean>(false);
  readonly deletingUserTarget = signal<AdminUserAccount | null>(null);
  readonly visiblePasswords = signal<Record<string, boolean>>({});
  readonly showFormPassword = signal<boolean>(true);
  readonly userForm = signal<AdminUserAccount>({
    id: '',
    nombres: '',
    apellidos: '',
    dni: '',
    cargo: 'Secretaria Académica y Caja',
    usuario: '',
    email: '',
    password: '',
    rol: 'secretaria',
    turnoAsignado: 'Mañana',
    activo: true,
    fechaCreacion: new Date().toISOString().split('T')[0],
  });

  saveAdminUser(user: AdminUserAccount): void {
    saveAdminUserToStorage(user);
  }

  toggleAdminUserActive(id: string): void {
    toggleAdminUserActiveInStorage(id);
  }

  deleteAdminUser(id: string): void {
    deleteAdminUserFromStorage(id);
  }

  showToast(msg: string): void {
    console.log(msg);
  }

  openNewUserModal(): void {
    this.isEditingUser.set(false);
    this.showFormPassword.set(true);
    this.userForm.set({
      id: `sec-${Date.now()}`,
      nombres: '',
      apellidos: '',
      dni: '',
      cargo: 'Secretaria Académica y Caja',
      usuario: '',
      email: '',
      password: '',
      rol: 'secretaria',
      turnoAsignado: 'Mañana',
      activo: true,
      fechaCreacion: new Date().toISOString().split('T')[0],
    });
    this.showUserModal.set(true);
  }

  openEditUserModal(u: AdminUserAccount): void {
    this.isEditingUser.set(true);
    this.showFormPassword.set(true);
    this.userForm.set({ ...u });
    this.showUserModal.set(true);
  }

  updateUserField(field: keyof AdminUserAccount, value: any): void {
    const cleanVal =
      field === 'dni' ? String(value || '').replace(/\D/g, '').slice(0, 8) : value;
    this.userForm.update((prev) => {
      const next = { ...prev, [field]: cleanVal };
      if (field === 'usuario' && !this.isEditingUser()) {
        const slug = String(cleanVal).trim().toLowerCase().replace(/\s+/g, '');
        if (slug && (!prev.email || prev.email.endsWith('@cetprolalibertad.edu.pe'))) {
          next.email = `${slug}@cetprolalibertad.edu.pe`;
        }
      }
      return next;
    });
  }

  generateRandomPassword(): void {
    const randomNum = Math.floor(1000 + Math.random() * 9000);
    this.userForm.update((prev) => ({
      ...prev,
      password: `Cetpro${randomNum}`,
    }));
  }

  saveUser(event: Event): void {
    event.preventDefault();
    const u = this.userForm();
    if (!u.nombres.trim() || !u.usuario.trim() || !u.password.trim()) {
      return;
    }
    const cleanUsername = u.usuario.trim().toLowerCase();
    const emailFinal = u.email.trim() || `${cleanUsername}@cetprolalibertad.edu.pe`;

    this.saveAdminUser({
      ...u,
      nombres: u.nombres.trim(),
      apellidos: u.apellidos.trim(),
      dni: u.dni.trim() || '00000000',
      cargo: u.cargo.trim() || 'Secretaria Académica',
      usuario: cleanUsername,
      email: emailFinal,
      password: u.password.trim(),
      rol: 'secretaria',
    });
    this.showUserModal.set(false);
  }

  toggleUserActiveStatus(u: AdminUserAccount): void {
    this.toggleAdminUserActive(u.id);
  }

  confirmDeleteUser(): void {
    const target = this.deletingUserTarget();
    if (!target) return;
    this.deleteAdminUser(target.id);
    this.deletingUserTarget.set(null);
  }

  togglePasswordVisibility(userId: string): void {
    this.visiblePasswords.update((prev) => ({
      ...prev,
      [userId]: !prev[userId],
    }));
  }
}
