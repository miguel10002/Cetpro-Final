import { Component, inject, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { OFFICIAL_CAREERS } from '../../../carreras/carreras.data';
import { COSTO_MODULO } from '../../dashboard-directivo/costos-matricula/costos-matricula';
import { obtenerInfoPlazoMatricula } from '../../dashboard-directivo/periodos-matricula/periodos-matricula';
import {
  MatriculaRecord,
  normalizarTurno,
} from '../matriculas/matriculas';
import { generateBoucherPagoPDF } from '../matriculas-pagadas/matriculas-pagadas';
import { MatriculaService } from '../../../../services/matricula.service';

export interface StudentPrematriculaProfile {
  dni: string;
  nombres: string;
  apellidoPaterno: string;
  apellidoMaterno: string;
  nombreCompleto: string;
  telefono: string;
  email: string;
  carrera: string;
  ultimoModuloAprobado: number;
  ultimoModuloAprobadoNombre: string;
  siguienteModuloPermitido: number;
  siguienteModuloPermitidoNombre: string;
  datosPersonales?: Partial<MatriculaRecord>;
}

export type MotivoBloqueoPrematricula =
  | 'NO_EXISTE'
  | 'SIN_PAGO_INICIAL'
  | 'TIENE_MATRICULA_PENDIENTE'
  | 'MODULOS_COMPLETADOS'
  | 'ESTUDIANTE_INACTIVO'
  | 'ERROR_DATOS';

export interface PrematriculaValidationResult {
  autorizado: boolean;
  bloqueado: boolean;
  motivoBloqueo?: MotivoBloqueoPrematricula;
  mensajeError?: string;
  estudiante?: StudentPrematriculaProfile;
  matriculaPendiente?: MatriculaRecord;
  historialCompleto: MatriculaRecord[];
}

export type StudentInfo = StudentPrematriculaProfile & {
  ultimoModulo: number;
  ultimoModuloNombre: string;
  historial: MatriculaRecord[];
};

export function esMatriculaAceptada(m: MatriculaRecord): boolean {
  const pagoOk =
    m.estadoPago === 'PAGADO' || m.estado === 'PAGADO' || (m.porcentajePagado || 0) === 100;
  const matriculaOk =
    m.estadoMatricula === 'ACEPTADA' || (!m.estadoMatricula && m.estado === 'PAGADO');

  if (
    m.estadoPago === 'PENDIENTE DE PAGO' ||
    m.estadoPago === 'PAGO PARCIAL' ||
    m.estadoMatricula === 'PENDIENTE DE ACEPTACIÓN' ||
    m.estadoMatricula === 'VENCIDA' ||
    m.estado === 'PENDIENTE DE PAGO' ||
    m.estado === 'PAGO PARCIAL' ||
    m.estado === 'PENDIENTE' ||
    m.estado === 'VENCIDA' ||
    m.estado === 'RECHAZADO'
  ) {
    return false;
  }
  return pagoOk && matriculaOk;
}

export function esMatriculaPendiente(m: MatriculaRecord): boolean {
  if (m.estado === 'RECHAZADO') return false;
  return (
    m.estadoPago === 'PENDIENTE DE PAGO' ||
    m.estadoPago === 'PAGO PARCIAL' ||
    m.estadoMatricula === 'PENDIENTE DE ACEPTACIÓN' ||
    m.estado === 'PENDIENTE DE PAGO' ||
    m.estado === 'PAGO PARCIAL' ||
    m.estado === 'PENDIENTE' ||
    m.estado === 'VENCIDA'
  );
}

export function getHistorialByDni(dni: string, matriculas: MatriculaRecord[]): MatriculaRecord[] {
  const cleanDni = dni.trim();
  if (!cleanDni) return [];
  return matriculas
    .filter((m) => m.dni.trim() === cleanDni)
    .sort((a, b) => {
      const modA = a.moduloNumero || 1;
      const modB = b.moduloNumero || 1;
      if (modA !== modB) return modA - modB;
      return new Date(a.fecha).getTime() - new Date(b.fecha).getTime();
    });
}

export function validarAccesoPrematricula(
  dni: string,
  matriculas: MatriculaRecord[]
): PrematriculaValidationResult {
  const cleanDni = dni.trim();
  if (!cleanDni || cleanDni.length < 8) {
    return {
      autorizado: false,
      bloqueado: true,
      motivoBloqueo: 'ERROR_DATOS',
      mensajeError: 'Por favor ingresa un número de DNI válido de 8 dígitos.',
      historialCompleto: [],
    };
  }

  const historial = getHistorialByDni(cleanDni, matriculas);
  if (historial.length === 0) {
    return {
      autorizado: false,
      bloqueado: true,
      motivoBloqueo: 'NO_EXISTE',
      mensajeError: `No se encontraron matrículas previas registradas con el DNI ${cleanDni}. Si es tu primera vez en CETPRO La Libertad, debes registrarte en la opción "Matrícula Regular".`,
      historialCompleto: [],
    };
  }

  const estadoEst = historial[0].estadoEstudiante || 'ACTIVO';
  if (estadoEst !== 'ACTIVO') {
    return {
      autorizado: false,
      bloqueado: true,
      motivoBloqueo: 'ESTUDIANTE_INACTIVO',
      mensajeError: `El estudiante con DNI ${cleanDni} se encuentra actualmente en estado "${estadoEst}". Debe solicitar su reactivación en Secretaría Académica para realizar una nueva matrícula.`,
      historialCompleto: historial,
    };
  }

  const matriculasAceptadas = historial.filter(esMatriculaAceptada);
  if (matriculasAceptadas.length === 0) {
    return {
      autorizado: false,
      bloqueado: true,
      motivoBloqueo: 'SIN_PAGO_INICIAL',
      matriculaPendiente: historial[0],
      mensajeError:
        'Su matrícula todavía se encuentra pendiente de pago total (S/ 105.00). Debe completar el pago en el CETPRO y esperar la confirmación de su matrícula para poder realizar la prematrícula.',
      historialCompleto: historial,
    };
  }

  const matriculaPendiente = historial.find(esMatriculaPendiente);
  if (matriculaPendiente) {
    const modPendiente =
      matriculaPendiente.modulo || `Módulo ${matriculaPendiente.moduloNumero || 1}`;
    return {
      autorizado: false,
      bloqueado: true,
      motivoBloqueo: 'TIENE_MATRICULA_PENDIENTE',
      matriculaPendiente,
      mensajeError: `Prematrícula bloqueada: ya existe una matrícula con pago o saldo pendiente (${modPendiente} - Código ${matriculaPendiente.id}). Debe completar el pago total de S/ 105.00 en la ventanilla del CETPRO antes de realizar una nueva prematrícula.`,
      historialCompleto: historial,
    };
  }

  let maxModuloAceptado = 1;
  matriculasAceptadas.forEach((m) => {
    const num =
      m.moduloNumero || (m.modulo ? parseInt(m.modulo.replace(/\D/g, ''), 10) : 1) || 1;
    if (num > maxModuloAceptado) maxModuloAceptado = num;
  });

  if (maxModuloAceptado >= 4) {
    return {
      autorizado: false,
      bloqueado: true,
      motivoBloqueo: 'MODULOS_COMPLETADOS',
      mensajeError:
        'El estudiante ya completó y aprobó los 4 módulos formativos de su carrera técnica. Ha culminado satisfactoriamente el plan de estudios para la titulación técnica.',
      historialCompleto: historial,
    };
  }

  const siguienteModulo = maxModuloAceptado + 1;
  const latestAccepted = matriculasAceptadas[matriculasAceptadas.length - 1];
  const nombres = latestAccepted.nombresCompletos || latestAccepted.nombre.split(' ')[0] || '';
  const apellidoPaterno =
    latestAccepted.apellidoPaterno || latestAccepted.nombre.split(' ')[1] || '';
  const apellidoMaterno =
    latestAccepted.apellidoMaterno || latestAccepted.nombre.split(' ')[2] || '';

  return {
    autorizado: true,
    bloqueado: false,
    estudiante: {
      dni: latestAccepted.dni,
      nombres,
      apellidoPaterno,
      apellidoMaterno,
      nombreCompleto: latestAccepted.nombre,
      telefono: latestAccepted.telefono,
      email: latestAccepted.email,
      carrera: latestAccepted.carrera,
      ultimoModuloAprobado: maxModuloAceptado,
      ultimoModuloAprobadoNombre: `Módulo ${maxModuloAceptado}`,
      siguienteModuloPermitido: siguienteModulo,
      siguienteModuloPermitidoNombre: `Módulo ${siguienteModulo}`,
      datosPersonales: latestAccepted,
    },
    historialCompleto: historial,
  };
}

export function validarCreacionPrematricula(params: {
  dni: string;
  moduloSolicitado: number;
  matriculas: MatriculaRecord[];
}): { valido: boolean; error?: string; estudiante?: StudentPrematriculaProfile } {
  const acceso = validarAccesoPrematricula(params.dni, params.matriculas);
  if (!acceso.autorizado || !acceso.estudiante) {
    return {
      valido: false,
      error:
        acceso.mensajeError ||
        'Acceso a prematrícula denegado por políticas de pago y aceptación.',
    };
  }
  if (params.moduloSolicitado !== acceso.estudiante.siguienteModuloPermitido) {
    return {
      valido: false,
      error: `Violación de secuencia modular: El siguiente módulo permitido es exclusivamente el Módulo ${acceso.estudiante.siguienteModuloPermitido}.`,
    };
  }
  return { valido: true, estudiante: acceso.estudiante };
}

@Component({
  selector: 'app-prematriculas',
  imports: [CommonModule, FormsModule],
  templateUrl: './prematriculas.html',
  styleUrl: './prematriculas.css',
})
export class PrematriculasComponent {
  readonly svc = inject(MatriculaService);

  get careers() {
    return this.svc.activeCareersConfig();
  }

  get costoModulo(): number {
    return this.svc.costoModuloActual();
  }

  readonly prematriculasData = computed(() =>
    this.svc
      .activeMatriculas()
      .filter(
        (m) =>
          m.esPrematricula ||
          m.tipo === 'PREMATRICULA' ||
          (m.moduloNumero !== undefined && m.moduloNumero > 1)
      )
  );

  readonly careerCountsForSelect = computed(() => {
    const base = this.prematriculasData().filter((m) => {
      const matchesTurno =
        this.svc.filterTurno() === 'all' ||
        normalizarTurno(m.turno) === this.svc.filterTurno();
      const matchesModulo =
        this.svc.filterModulo() === 'all' ||
        m.modulo === this.svc.filterModulo() ||
        `Módulo ${m.moduloNumero || 1}` === this.svc.filterModulo();
      return matchesTurno && matchesModulo;
    });
    const counts = this.svc.activeCareersConfig().map((c) => ({
      id: c.id,
      nombre: c.nombre,
      count: base.filter((m) => m.carrera === c.nombre).length,
    }));
    const total = counts.reduce((acc, c) => acc + c.count, 0);
    return { counts, total };
  });

  readonly moduloCountsForSelect = computed(() => {
    const base = this.prematriculasData().filter((m) => {
      const matchesCareer =
        this.svc.filterCareer() === 'all' || m.carrera === this.svc.filterCareer();
      const matchesTurno =
        this.svc.filterTurno() === 'all' ||
        normalizarTurno(m.turno) === this.svc.filterTurno();
      return matchesCareer && matchesTurno;
    });
    const modulos = ['Módulo 1', 'Módulo 2', 'Módulo 3', 'Módulo 4'];
    const counts = modulos.map((mod, idx) => ({
      nombre: mod,
      count: base.filter(
        (m) =>
          m.modulo === mod ||
          `Módulo ${m.moduloNumero || 1}` === mod ||
          m.moduloNumero === idx + 1
      ).length,
    }));
    const total = counts.reduce((acc, m) => acc + m.count, 0);
    return { counts, total };
  });

  readonly turnoCountsForSelect = computed(() => {
    const base = this.prematriculasData().filter((m) => {
      const matchesCareer =
        this.svc.filterCareer() === 'all' || m.carrera === this.svc.filterCareer();
      const matchesModulo =
        this.svc.filterModulo() === 'all' ||
        m.modulo === this.svc.filterModulo() ||
        `Módulo ${m.moduloNumero || 1}` === this.svc.filterModulo();
      return matchesCareer && matchesModulo;
    });
    const turnos: ('Mañana' | 'Tarde')[] = ['Mañana', 'Tarde'];
    const counts = turnos.map((t) => ({
      nombre: t,
      count: base.filter((m) => normalizarTurno(m.turno) === t).length,
    }));
    const total = counts.reduce((acc, t) => acc + t.count, 0);
    return { counts, total };
  });

  readonly filteredData = computed(() => {
    const term = this.svc.searchTerm().toLowerCase().trim();
    const fCareer = this.svc.filterCareer();
    const fModulo = this.svc.filterModulo();
    const fTurno = this.svc.filterTurno();
    const fStatus = this.svc.filterStatus();

    return this.prematriculasData().filter((m) => {
      const codeStr = (m.id || m.codigoMatricula || '').toLowerCase();
      const modStr = (m.modulo || '').toLowerCase();
      const matchesSearch =
        !term ||
        m.nombre.toLowerCase().includes(term) ||
        m.dni.includes(term) ||
        codeStr.includes(term) ||
        modStr.includes(term) ||
        m.carrera.toLowerCase().includes(term);

      const matchesCareer = fCareer === 'all' || m.carrera === fCareer;
      const matchesTurno = fTurno === 'all' || normalizarTurno(m.turno) === fTurno;
      const matchesModulo =
        fModulo === 'all' ||
        m.modulo === fModulo ||
        `Módulo ${m.moduloNumero || 1}` === fModulo ||
        String(m.moduloNumero) === fModulo;
      const matchesStatus =
        fStatus === 'all' ||
        (fStatus === 'PAGADO' && m.estado === 'PAGADO') ||
        (fStatus === 'PARCIAL' &&
          (m.estado === 'PAGO PARCIAL' || m.porcentajePagado === 50)) ||
        (fStatus === 'PENDIENTE' &&
          (m.estado === 'PENDIENTE DE PAGO' || m.estado === 'PENDIENTE')) ||
        (fStatus === 'VENCIDA' && obtenerInfoPlazoMatricula(m).estaVencida);

      return (
        matchesSearch &&
        matchesCareer &&
        matchesModulo &&
        matchesTurno &&
        matchesStatus
      );
    });
  });

  getPlazoInfo(row: MatriculaRecord) {
    return obtenerInfoPlazoMatricula(row);
  }

  getTurno(t?: string): string {
    return normalizarTurno(t);
  }

  getCostoRegistro(m: MatriculaRecord): number {
    return m.monto || m.montoTotalModulo || this.svc.getCostoForCareerAndModulo(m.carrera, m.moduloNumero || 1);
  }

  isFullPaid(m: MatriculaRecord): boolean {
    return (
      m.estado === 'PAGADO' ||
      m.porcentajePagado === 100 ||
      (m.montoPagado !== undefined && m.montoPagado >= this.getCostoRegistro(m))
    );
  }

  isPartialPaid(m: MatriculaRecord): boolean {
    return (
      !this.isFullPaid(m) &&
      (m.estado === 'PAGO PARCIAL' ||
        m.porcentajePagado === 50 ||
        (m.montoPagado !== undefined && m.montoPagado > 0))
    );
  }

  getMontoPagado(m: MatriculaRecord): number {
    return typeof m.montoPagado === 'number'
      ? m.montoPagado
      : this.isFullPaid(m)
      ? this.getCostoRegistro(m)
      : 0;
  }

  getSaldo(m: MatriculaRecord): number {
    return Math.max(0, this.getCostoRegistro(m) - this.getMontoPagado(m));
  }

  descargarBoucher(row: MatriculaRecord): void {
    generateBoucherPagoPDF(row);
    this.svc.showToast(`Boucher de Caja descargado para ${row.id}`);
  }

  openDeleteRecord(m: MatriculaRecord): void {
    const st = this.svc.allUniqueStudents().find((s) => s.dni === m.dni.trim() && s.estadoEstudiante === (m.estadoEstudiante || 'ACTIVO'));
    if (st) {
      this.svc.deletingStudent.set(st);
    }
  }

  exportToCSV(): void {
    exportPrematriculasCSV(this.filteredData());
    this.svc.showToast('Prematrículas exportadas correctamente en formato CSV');
  }
}

export function exportPrematriculasCSV(list: MatriculaRecord[]): void {
  const escapeCsvCell = (val: unknown): string => `"${String(val ?? '').replace(/"/g, '""')}"`;
  const getModalidadCaja = (rec: MatriculaRecord): string => {
    const lastHist =
      rec.pagosHistorial && rec.pagosHistorial.length > 0
        ? rec.pagosHistorial[rec.pagosHistorial.length - 1]
        : undefined;
    const isPaid =
      rec.estado === 'PAGADO' ||
      rec.estado === 'PAGO PARCIAL' ||
      (rec.montoPagado || 0) > 0;
    return (
      rec.metodoPago ||
      lastHist?.metodoPago ||
      (isPaid ? 'Efectivo en Caja Institucional' : 'Pendiente de pago en Caja')
    );
  };

  const today = new Date().toISOString().split('T')[0];
  const headers = [
    'Código',
    'N° Boucher / Recibo',
    'Estudiante',
    'DNI',
    'Teléfono',
    'Email',
    'Carrera',
    'Módulo',
    'Turno',
    'Fecha Inicio',
    'Modalidad de Caja',
    'Monto Total (S/)',
    'Monto Pagado (S/)',
    'Porcentaje Pagado',
    'Saldo Pendiente (S/)',
    'Estado',
  ];
  const rows = list.map((m) => {
    const pagado =
      typeof m.montoPagado === 'number'
        ? m.montoPagado
        : m.estado === 'PAGADO'
        ? m.monto || m.montoTotalModulo || COSTO_MODULO
        : 0;
    const costo = m.monto || m.montoTotalModulo || COSTO_MODULO;
    const saldo = Math.max(0, costo - pagado);
    return [
      escapeCsvCell(m.id),
      escapeCsvCell(m.reciboCaja || m.codigoComprobante || ''),
      escapeCsvCell(m.nombre),
      escapeCsvCell(m.dni),
      escapeCsvCell(m.telefono),
      escapeCsvCell(m.email),
      escapeCsvCell(m.carrera),
      escapeCsvCell(m.modulo || `Módulo ${m.moduloNumero || 1}`),
      escapeCsvCell(normalizarTurno(m.turno)),
      escapeCsvCell(m.fechaHoraInicio || m.fecha),
      escapeCsvCell(getModalidadCaja(m)),
      escapeCsvCell(costo.toFixed(2)),
      escapeCsvCell(pagado.toFixed(2)),
      escapeCsvCell(`${m.porcentajePagado ?? (m.estado === 'PAGADO' ? 100 : 0)}%`),
      escapeCsvCell(saldo.toFixed(2)),
      escapeCsvCell(m.estado),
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
  link.setAttribute('download', `Prematriculas_CETPRO_${today}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
