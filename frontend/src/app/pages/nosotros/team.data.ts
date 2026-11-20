export interface DirectorMember {
  id: string;
  nombre: string;
  cargo: string;
  fotoUrl: string | null;
  fotoEstado: string;
}

export interface TeamMember {
  id: string;
  codigo?: string;
  nombre: string;
  cargo: string;
  especialidad?: string;
  fotoUrl: string | null;
  fotoEstado: string;
}

/**
 * DATOS EDITABLES DEL EQUIPO INSTITUCIONAL — CETPRO LA LIBERTAD AYACUCHO
 * ------------------------------------------------------------------------
 * Para agregar fotografías reales:
 * 1. Guarda las imágenes en `public/imagenes/equipo/` (ej. directora.jpg, secretaria-01.jpg, docente-01.jpg).
 * 2. Reemplaza `fotoUrl: null` por `fotoUrl: '/imagenes/equipo/nombre-archivo.jpg'`.
 * 3. Actualiza `nombre`, `especialidad` y `fotoEstado` según corresponda.
 */

export const DIRECTOR_DATA: DirectorMember = {
  id: 'direccion-01',
  nombre: 'Eulogia Chuchon',
  cargo: 'Directora del CETPRO La Libertad',
  fotoUrl: null,
  fotoEstado: 'Fotografía oficial pendiente',
};

export const SECRETARIADO_LIST: TeamMember[] = [
  {
    id: 'secretariado-01',
    nombre: 'Pendiente de confirmar',
    cargo: 'Secretaria',
    fotoUrl: null,
    fotoEstado: 'Pendiente',
  },
  {
    id: 'secretariado-02',
    nombre: 'Pendiente de confirmar',
    cargo: 'Secretario',
    fotoUrl: null,
    fotoEstado: 'Pendiente',
  },
];

export const DOCENTES_LIST: TeamMember[] = [
  {
    id: 'docente-01',
    codigo: '01',
    nombre: 'Docente 01',
    cargo: 'Docente',
    especialidad: 'Especialidad por asignar',
    fotoUrl: null,
    fotoEstado: 'Pendiente',
  },
  {
    id: 'docente-02',
    codigo: '02',
    nombre: 'Docente 02',
    cargo: 'Docente',
    especialidad: 'Especialidad por asignar',
    fotoUrl: null,
    fotoEstado: 'Pendiente',
  },
  {
    id: 'docente-03',
    codigo: '03',
    nombre: 'Docente 03',
    cargo: 'Docente',
    especialidad: 'Especialidad por asignar',
    fotoUrl: null,
    fotoEstado: 'Pendiente',
  },
  {
    id: 'docente-04',
    codigo: '04',
    nombre: 'Docente 04',
    cargo: 'Docente',
    especialidad: 'Especialidad por asignar',
    fotoUrl: null,
    fotoEstado: 'Pendiente',
  },
  {
    id: 'docente-05',
    codigo: '05',
    nombre: 'Docente 05',
    cargo: 'Docente',
    especialidad: 'Especialidad por asignar',
    fotoUrl: null,
    fotoEstado: 'Pendiente',
  },
  {
    id: 'docente-06',
    codigo: '06',
    nombre: 'Docente 06',
    cargo: 'Docente',
    especialidad: 'Especialidad por asignar',
    fotoUrl: null,
    fotoEstado: 'Pendiente',
  },
  {
    id: 'docente-07',
    codigo: '07',
    nombre: 'Docente 07',
    cargo: 'Docente',
    especialidad: 'Especialidad por asignar',
    fotoUrl: null,
    fotoEstado: 'Pendiente',
  },
  {
    id: 'docente-08',
    codigo: '08',
    nombre: 'Docente 08',
    cargo: 'Docente',
    especialidad: 'Especialidad por asignar',
    fotoUrl: null,
    fotoEstado: 'Pendiente',
  },
  {
    id: 'docente-09',
    codigo: '09',
    nombre: 'Docente 09',
    cargo: 'Docente',
    especialidad: 'Especialidad por asignar',
    fotoUrl: null,
    fotoEstado: 'Pendiente',
  },
  {
    id: 'docente-10',
    codigo: '10',
    nombre: 'Docente 10',
    cargo: 'Docente',
    especialidad: 'Especialidad por asignar',
    fotoUrl: null,
    fotoEstado: 'Pendiente',
  },
  {
    id: 'docente-11',
    codigo: '11',
    nombre: 'Docente 11',
    cargo: 'Docente',
    especialidad: 'Especialidad por asignar',
    fotoUrl: null,
    fotoEstado: 'Pendiente',
  },
  {
    id: 'docente-12',
    codigo: '12',
    nombre: 'Docente 12',
    cargo: 'Docente',
    especialidad: 'Especialidad por asignar',
    fotoUrl: null,
    fotoEstado: 'Pendiente',
  },
];
