import { Component, inject, computed, signal, input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { OFFICIAL_CAREERS } from '../../../carreras/carreras.data';
import {
  COSTO_MODULO,
  PAGO_PARCIAL_50,
} from '../../dashboard-directivo/costos-matricula/costos-matricula';
import {
  calcularPlazoCincoDias,
  obtenerInfoPlazoMatricula,
} from '../../dashboard-directivo/periodos-matricula/periodos-matricula';
import { generateMatriculaPDF } from '../../../matricula/codigo-matricula/codigo-matricula';
import { obtenerModulosDeCarrera } from '../../dashboard-directivo/carreras-modulos/carreras-modulos';
import {
  PagoRecord,
  generateBoucherPagoPDF,
  getNextCodigoPago,
  registrarPagoEnSecretaria,
  registrarPagoMatricula,
} from '../matriculas-pagadas/matriculas-pagadas';
import { MatriculaService } from '../../../../services/matricula.service';

export {
  type PagoRecord,
  getNextCodigoPago,
  registrarPagoEnSecretaria,
  registrarPagoMatricula,
};

export interface MatriculaRecord {
  id: string;
  codigoMatricula?: string;
  nombre: string;
  dni: string;
  telefono: string;
  email: string;
  carrera: string;
  modulo: string;
  moduloNumero: number;
  turno: string;
  tipo?: 'NUEVA MATRICULA' | 'PREMATRICULA';
  monto: number;
  montoTotalModulo?: number;
  montoPagado?: number;
  porcentajePagado?: number;
  saldoPendiente?: number;
  estado:
    | 'PAGADO'
    | 'PAGO PARCIAL'
    | 'PAGO PARCIAL (50%)'
    | 'PENDIENTE DE PAGO'
    | 'PENDIENTE'
    | 'VENCIDA'
    | 'RECHAZADO';
  estadoPago?: 'PAGADO' | 'PAGO PARCIAL' | 'PAGO PARCIAL (50%)' | 'PENDIENTE DE PAGO';
  estadoPagoLabel?:
    | 'Pagado'
    | 'Pago parcial'
    | 'Pendiente'
    | 'Pagado (100%)'
    | 'Pago parcial (50%)'
    | 'Pendiente de pago';
  estadoMatricula?: 'ACEPTADA' | 'PENDIENTE DE ACEPTACIÓN' | 'VENCIDA';
  fecha: string;
  fechaHoraInicio?: string;
  fechaLimiteMatricula?: string;
  fechaPago?: string;
  fechaAceptacion?: string;
  codigoComprobante?: string;
  reciboCaja?: string;
  metodoPago?: string;
  pagosHistorial?: PagoRecord[];
  historialPagos?: PagoRecord[];
  estadoEstudiante?: 'ACTIVO' | 'RETIRADO' | 'ELIMINADO';
  fechaRetiroEliminacion?: string;
  motivoRetiroEliminacion?: string;
  esPrematricula?: boolean;
  tipoDocumento?: string;
  apellidoPaterno?: string;
  apellidoMaterno?: string;
  nombresCompletos?: string;
  edad?: number;
  sexo?: string;
  fechaNacimiento?: string;
  estadoCivil?: string;
  domicilio?: string;
  distrito?: string;
  provincia?: string;
  region?: string;
  gradoInstruccion?: string;
  periodo?: string;
  voucher?: string;
  motivoRechazo?: string;
}

export const INITIAL_MATRICULAS: MatriculaRecord[] = [];

export function normalizarTurno(turno?: string): string {
  if (!turno || !turno.trim()) return 'Mañana';
  const t = turno.trim();
  const lower = t.toLowerCase();
  if (lower === 'tarde') return 'Tarde';
  if (lower === 'manana' || lower === 'mañana') return 'Mañana';
  if (lower === 'noche') return 'Noche';
  return t.charAt(0).toUpperCase() + t.slice(1);
}

export function validarDocumentoUnico(
  documento: string,
  matriculas: MatriculaRecord[],
  excludeDniOrId?: string
): { valido: boolean; mensajeError?: string } {
  if (!documento || !documento.trim()) {
    return { valido: false, mensajeError: 'Por favor ingresa un número de documento válido.' };
  }
  const cleanDoc = documento.trim().toLowerCase();
  const cleanExclude = excludeDniOrId ? excludeDniOrId.trim().toLowerCase() : undefined;

  const duplicado = matriculas.some((m) => {
    if (m.estadoEstudiante === 'ELIMINADO') return false;
    if (cleanExclude) {
      if (m.dni && m.dni.trim().toLowerCase() === cleanExclude) return false;
      if (m.id && m.id.trim().toLowerCase() === cleanExclude) return false;
    }
    return m.dni && m.dni.trim().toLowerCase() === cleanDoc;
  });

  if (duplicado) {
    return {
      valido: false,
      mensajeError:
        'Documento ya registrado\n\nEste número de documento ya se encuentra registrado en el sistema y no puede utilizarse nuevamente para realizar otra matrícula.',
    };
  }
  return { valido: true };
}

export function crearRegistroNuevaMatricula(
  formData: any,
  generatedCode: string,
  currentCosto: number,
  currentPeriodo: string,
  plazo: { fechaHoraInicio: string; fechaLimiteMatricula: string }
): MatriculaRecord {
  const yearMatch = currentPeriodo.match(/(\d{4})/);
  const periodYear = yearMatch ? yearMatch[1] : '2026';
  const seqNum = generatedCode.replace(/\D/g, '').slice(-4).padStart(4, '0');

  return {
    id: generatedCode,
    codigoMatricula: generatedCode,
    nombre:
      `${formData.nombres} ${formData.apellidoPaterno} ${formData.apellidoMaterno}`.trim(),
    dni: formData.dni.trim(),
    telefono: formData.telefono.trim(),
    email:
      formData.email.trim() || `${formData.dni}@cetprolalibertad.edu.pe`,
    carrera: formData.carrera,
    modulo: formData.modulo,
    moduloNumero: formData.moduloNumero,
    turno: normalizarTurno(formData.turno),
    monto: currentCosto,
    montoTotalModulo: currentCosto,
    montoPagado: 0,
    porcentajePagado: 0,
    saldoPendiente: currentCosto,
    estado: 'PENDIENTE DE PAGO',
    estadoPago: 'PENDIENTE DE PAGO',
    estadoPagoLabel: 'Pendiente',
    estadoMatricula: 'PENDIENTE DE ACEPTACIÓN',
    fecha: new Date().toISOString().split('T')[0],
    fechaHoraInicio: plazo.fechaHoraInicio,
    fechaLimiteMatricula: plazo.fechaLimiteMatricula,
    codigoComprobante: `BOU-${periodYear}-${seqNum}`,
    pagosHistorial: [],
    estadoEstudiante: 'ACTIVO',
    tipoDocumento: formData.tipoDoc,
    apellidoPaterno: formData.apellidoPaterno.trim(),
    apellidoMaterno: formData.apellidoMaterno.trim(),
    nombresCompletos: formData.nombres.trim(),
    edad: Number(formData.edad) || 18,
    sexo: formData.sexo,
    fechaNacimiento: formData.fechaNacimiento,
    estadoCivil: formData.estadoCivil,
    domicilio: formData.domicilio.trim() || 'Huamanga',
    distrito: formData.distrito,
    provincia: formData.provincia,
    region: formData.region,
    gradoInstruccion: formData.gradoInstruccion,
    periodo: currentPeriodo,
    esPrematricula: false,
  };
}

export function normalizarMatriculaRecord(raw: any, defaultCosto = COSTO_MODULO): MatriculaRecord {
  const turno = normalizarTurno(raw.turno);
  const monto =
    typeof raw.monto === 'number' && raw.monto > 0
      ? raw.monto
      : typeof raw.montoTotalModulo === 'number' && raw.montoTotalModulo > 0
      ? raw.montoTotalModulo
      : defaultCosto;
  const mitadModulo = Number((monto / 2).toFixed(2));

  let montoPagado = typeof raw.montoPagado === 'number' ? raw.montoPagado : 0;
  if (raw.estado === 'PAGADO' || raw.estadoPago === 'PAGADO') {
    montoPagado = monto;
  } else if (raw.estado === 'PAGO PARCIAL' || raw.estadoPago === 'PAGO PARCIAL') {
    montoPagado = mitadModulo;
  }

  const porcentajePagado =
    montoPagado >= monto ? 100 : montoPagado >= mitadModulo ? 50 : 0;
  const saldoPendiente = Number(Math.max(0, monto - montoPagado).toFixed(2));

  const { fechaHoraInicio, fechaLimiteMatricula } = raw.fechaLimiteMatricula
    ? {
        fechaHoraInicio:
          raw.fechaHoraInicio || `${raw.fecha || new Date().toISOString().split('T')[0]} 08:00`,
        fechaLimiteMatricula: raw.fechaLimiteMatricula,
      }
    : calcularPlazoCincoDias(raw.fechaHoraInicio || raw.fecha);

  const limitMs = new Date(fechaLimiteMatricula.replace(' ', 'T')).getTime();
  const haVencido = montoPagado === 0 && !isNaN(limitMs) && Date.now() > limitMs;

  let estado: MatriculaRecord['estado'] = 'PENDIENTE DE PAGO';
  let estadoPago: MatriculaRecord['estadoPago'] = 'PENDIENTE DE PAGO';
  let estadoPagoLabel: MatriculaRecord['estadoPagoLabel'] = 'Pendiente';
  let estadoMatricula: MatriculaRecord['estadoMatricula'] = 'PENDIENTE DE ACEPTACIÓN';

  if (porcentajePagado === 100) {
    estado = 'PAGADO';
    estadoPago = 'PAGADO';
    estadoPagoLabel = 'Pagado';
    estadoMatricula = 'ACEPTADA';
  } else if (porcentajePagado === 50) {
    estado = 'PAGO PARCIAL';
    estadoPago = 'PAGO PARCIAL';
    estadoPagoLabel = 'Pago parcial';
    estadoMatricula = 'ACEPTADA';
  } else if (haVencido || raw.estado === 'VENCIDA' || raw.estadoMatricula === 'VENCIDA') {
    estado = 'VENCIDA';
    estadoPago = 'PENDIENTE DE PAGO';
    estadoPagoLabel = 'Pendiente';
    estadoMatricula = 'VENCIDA';
  }

  const codigoComprobante =
    raw.codigoComprobante ||
    (montoPagado > 0
      ? `BOU-2026-${String(raw.id || '0001').replace(/\D/g, '').slice(-4).padStart(4, '0')}`
      : undefined);

  let pagosHistorial: PagoRecord[] = Array.isArray(raw.pagosHistorial)
    ? raw.pagosHistorial
    : Array.isArray(raw.historialPagos)
    ? raw.historialPagos
    : [];
  if (pagosHistorial.length === 0 && montoPagado > 0) {
    const seq = String(raw.id || '0001').replace(/\D/g, '').slice(-4).padStart(4, '0');
    const comp = codigoComprobante || `BOU-2026-${seq}`;
    const fechaPag = raw.fechaPago || raw.fecha || new Date().toISOString().split('T')[0];
    pagosHistorial = [
      {
        idPago: `PAG-2026-${seq}`,
        codigoComprobante: comp,
        reciboCaja: raw.reciboCaja || comp,
        codigoMatricula: raw.id || raw.codigoMatricula || 'MAT-2026-0001',
        dni: raw.dni,
        dniEstudiante: raw.dni,
        estudiante: raw.nombre,
        nombreEstudiante: raw.nombre,
        programa: raw.carrera,
        modulo: raw.modulo || 'Módulo 1',
        moduloNumero: raw.moduloNumero || 1,
        turno,
        monto: montoPagado,
        montoPagado: montoPagado,
        montoTotalModulo: monto,
        precioTotalModulo: monto,
        montoAcumulado: montoPagado,
        porcentajePagado,
        saldoPendiente,
        tipoPago: porcentajePagado === 100 ? 'Pago Completo (100%)' : 'Pago Parcial (50%)',
        metodoPago: raw.metodoPago || 'Efectivo en Caja Institucional',
        fecha: fechaPag,
        fechaPago: fechaPag,
        estado: porcentajePagado === 100 ? 'Pagado' : 'Pago parcial',
        estadoPago: porcentajePagado === 100 ? 'Pagado (100%)' : 'Pago parcial (50%)',
      },
    ];
  } else {
    pagosHistorial = pagosHistorial.map((p) => ({
      ...p,
      monto: p.monto ?? p.montoPagado ?? monto,
      montoPagado: p.montoPagado ?? p.monto ?? monto,
      montoTotalModulo: p.montoTotalModulo ?? monto,
      precioTotalModulo: p.precioTotalModulo ?? monto,
      reciboCaja: p.reciboCaja ?? p.codigoComprobante,
      fecha: p.fecha ?? p.fechaPago,
      fechaPago: p.fechaPago ?? p.fecha,
      dni: p.dni ?? p.dniEstudiante ?? raw.dni,
      dniEstudiante: p.dniEstudiante ?? p.dni ?? raw.dni,
      estudiante: p.estudiante ?? p.nombreEstudiante ?? raw.nombre,
      nombreEstudiante: p.nombreEstudiante ?? p.estudiante ?? raw.nombre,
    }));
  }

  const modNum = raw.moduloNumero || 1;
  const esPremat = Boolean(raw.esPrematricula || raw.tipo === 'PREMATRICULA' || modNum > 1);
  const tipo: 'NUEVA MATRICULA' | 'PREMATRICULA' = esPremat ? 'PREMATRICULA' : 'NUEVA MATRICULA';
  const latestMetodoPago =
    raw.metodoPago ||
    (pagosHistorial.length > 0
      ? pagosHistorial[pagosHistorial.length - 1].metodoPago
      : montoPagado > 0
      ? 'Efectivo en Caja Institucional'
      : undefined);

  return {
    ...raw,
    turno,
    tipo,
    esPrematricula: esPremat,
    modulo: raw.modulo || `Módulo ${modNum}`,
    moduloNumero: modNum,
    monto,
    montoTotalModulo: monto,
    montoPagado,
    porcentajePagado,
    saldoPendiente,
    estado,
    estadoPago,
    estadoPagoLabel,
    estadoMatricula,
    fechaHoraInicio,
    fechaLimiteMatricula,
    codigoComprobante,
    reciboCaja: raw.reciboCaja || codigoComprobante,
    metodoPago: latestMetodoPago,
    pagosHistorial,
    historialPagos: pagosHistorial,
    estadoEstudiante: raw.estadoEstudiante || 'ACTIVO',
    fechaAceptacion:
      raw.fechaAceptacion || (montoPagado > 0 ? raw.fechaPago || raw.fecha : undefined),
  };
}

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

export function filterMatriculaRecords(
  base: MatriculaRecord[],
  svc: MatriculaService,
  includeStatus = true
): MatriculaRecord[] {
  const term = svc.searchTerm().toLowerCase().trim();
  const fCareer = svc.filterCareer();
  const fTurno = svc.filterTurno();
  const fModulo = svc.filterModulo();
  const fStatus = svc.filterStatus();

  return base.filter((m) => {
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
      !includeStatus ||
      fStatus === 'all' ||
      (fStatus === 'PAGADO' && m.estado === 'PAGADO') ||
      (fStatus === 'PARCIAL' &&
        (m.estado === 'PAGO PARCIAL' || m.porcentajePagado === 50)) ||
      (fStatus === 'PENDIENTE' &&
        (m.estado === 'PENDIENTE DE PAGO' || m.estado === 'PENDIENTE')) ||
      (fStatus === 'VENCIDA' && obtenerInfoPlazoMatricula(m).estaVencida);

    return matchesSearch && matchesCareer && matchesTurno && matchesModulo && matchesStatus;
  });
}

export function exportMatriculasCSV(list: MatriculaRecord[]): void {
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
    'Tipo',
    'Fecha Inicio',
    'Fecha Límite (5 días)',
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
        ? COSTO_MODULO
        : 0;
    const saldo = Math.max(0, COSTO_MODULO - pagado);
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
      escapeCsvCell(m.tipo || 'NUEVA MATRICULA'),
      escapeCsvCell(m.fechaHoraInicio || m.fecha),
      escapeCsvCell(m.fechaLimiteMatricula || ''),
      escapeCsvCell(getModalidadCaja(m)),
      escapeCsvCell(COSTO_MODULO.toFixed(2)),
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
  link.setAttribute('download', `Matriculas_CETPRO_${today}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

@Component({
  selector: 'app-matriculas',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './matriculas.html',
  styleUrl: './matriculas.css',
})
export class MatriculasComponent {
  readonly modalsOnly = input<boolean>(false);
  readonly svc = inject(MatriculaService);

  get careers() {
    return this.svc.activeCareersConfig();
  }

  get costoModulo(): number {
    return this.svc.costoModuloActual();
  }

  get pagoParcial50(): number {
    return this.svc.pagoParcialActual();
  }

  // Modal 5: Manual New Matricula Form State
  readonly newRecordForm = signal({
    tipoDocumento: 'DNI',
    dni: '',
    apellidoPaterno: '',
    apellidoMaterno: '',
    nombres: '',
    fechaNacimiento: '2001-05-14',
    edad: 24,
    sexo: 'Masculino' as 'Masculino' | 'Femenino',
    estadoCivil: 'Soltero(a)',
    gradoInstruccion: 'Secundaria Completa',
    telefono: '',
    email: '',
    domicilio: '',
    region: 'Ayacucho',
    provincia: 'Huamanga',
    distrito: 'Huamanga',
    carrera: OFFICIAL_CAREERS[0].nombre,
    moduloNumero: 1,
    turno: 'Mañana' as string,
    periodo: '2026-I',
    estado: 'PAGADO' as MatriculaRecord['estado'],
    metodoPago: 'Efectivo en Caja Institucional',
    codigoComprobante: '',
    tipo: 'NUEVA MATRICULA' as MatriculaRecord['tipo'],
  });

  readonly careerCountsForSelect = computed(() => {
    const base = this.svc.activeMatriculas().filter((m) => {
      const matchesTurno =
        this.svc.filterTurno() === 'all' ||
        normalizarTurno(m.turno) === this.svc.filterTurno();
      const matchesModulo =
        this.svc.filterModulo() === 'all' ||
        m.modulo === this.svc.filterModulo() ||
        `Módulo ${m.moduloNumero || 1}` === this.svc.filterModulo();
      const matchesPeriodo =
        this.svc.filterPeriodo() === 'all' || (m.periodo || '2026-I') === this.svc.filterPeriodo();
      return matchesTurno && matchesModulo && matchesPeriodo;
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
    const base = this.svc.activeMatriculas().filter((m) => {
      const matchesCareer =
        this.svc.filterCareer() === 'all' || m.carrera === this.svc.filterCareer();
      const matchesTurno =
        this.svc.filterTurno() === 'all' ||
        normalizarTurno(m.turno) === this.svc.filterTurno();
      const matchesPeriodo =
        this.svc.filterPeriodo() === 'all' || (m.periodo || '2026-I') === this.svc.filterPeriodo();
      return matchesCareer && matchesTurno && matchesPeriodo;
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
    const base = this.svc.activeMatriculas().filter((m) => {
      const matchesCareer =
        this.svc.filterCareer() === 'all' || m.carrera === this.svc.filterCareer();
      const matchesModulo =
        this.svc.filterModulo() === 'all' ||
        m.modulo === this.svc.filterModulo() ||
        `Módulo ${m.moduloNumero || 1}` === this.svc.filterModulo();
      const matchesPeriodo =
        this.svc.filterPeriodo() === 'all' || (m.periodo || '2026-I') === this.svc.filterPeriodo();
      return matchesCareer && matchesModulo && matchesPeriodo;
    });
    const cfgNames = this.svc.activeTurnosConfig().map((t) => t.nombre);
    const existingTurnos = Array.from(new Set([...cfgNames, ...base.map((m) => normalizarTurno(m.turno))])).filter(Boolean);
    const counts = existingTurnos.map((t) => ({
      nombre: t,
      count: base.filter((m) => normalizarTurno(m.turno) === t).length,
    }));
    const total = counts.reduce((acc, t) => acc + t.count, 0);
    return { counts, total };
  });

  readonly periodoCountsForSelect = computed(() => {
    const base = this.svc.activeMatriculas();
    const cfgCodes = this.svc.periodosConfig().map((p) => p.codigo);
    const existing = Array.from(new Set([...cfgCodes, ...base.map((m) => m.periodo || '2026-I')])).filter(Boolean);
    const counts = existing.map((code) => ({
      codigo: code,
      count: base.filter((m) => (m.periodo || '2026-I') === code).length,
    }));
    const total = counts.reduce((acc, c) => acc + c.count, 0);
    return { counts, total };
  });

  readonly filteredMatriculas = computed(() => {
    const term = this.svc.searchTerm().toLowerCase().trim();
    const fCareer = this.svc.filterCareer();
    const fTurno = this.svc.filterTurno();
    const fModulo = this.svc.filterModulo();
    const fPeriodo = this.svc.filterPeriodo();
    const fStatus = this.svc.filterStatus();

    return this.svc.activeMatriculas().filter((m) => {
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
      const matchesPeriodo = fPeriodo === 'all' || (m.periodo || '2026-I') === fPeriodo;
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

      return matchesSearch && matchesCareer && matchesTurno && matchesPeriodo && matchesModulo && matchesStatus;
    });
  });

  getPlazoInfo(m: MatriculaRecord) {
    return obtenerInfoPlazoMatricula(m);
  }

  getTurno(t?: string): string {
    return normalizarTurno(t);
  }

  getCostoForCareerAndModulo(carrera?: string, moduloNumero: number = 1): number {
    return this.svc.getCostoForCareerAndModulo(carrera, moduloNumero);
  }

  isFullPaid(m: MatriculaRecord): boolean {
    const costo = m.monto || this.getCostoForCareerAndModulo(m.carrera, m.moduloNumero);
    return (
      m.estado === 'PAGADO' ||
      m.porcentajePagado === 100 ||
      (m.montoPagado !== undefined && m.montoPagado >= costo)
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
    const costo = m.monto || this.getCostoForCareerAndModulo(m.carrera, m.moduloNumero);
    return typeof m.montoPagado === 'number'
      ? m.montoPagado
      : this.isFullPaid(m)
      ? costo
      : 0;
  }

  getSaldo(m: MatriculaRecord): number {
    const costo = m.monto || this.getCostoForCareerAndModulo(m.carrera, m.moduloNumero);
    return Math.max(0, costo - this.getMontoPagado(m));
  }

  openPayment(m: MatriculaRecord): void {
    this.svc.confirmPaymentRecord.set(m);
  }

  downloadBoucher(m: MatriculaRecord): void {
    generateBoucherPagoPDF(m);
  }

  openViewRecord(m: MatriculaRecord): void {
    this.svc.viewingRecord.set(m);
  }

  openEditRecord(m: MatriculaRecord): void {
    this.svc.editingRecord.set({ ...m });
  }

  openDeleteRecord(m: MatriculaRecord): void {
    const st = this.svc.allUniqueStudents().find((s) => s.dni === m.dni.trim() && s.estadoEstudiante === (m.estadoEstudiante || 'ACTIVO'));
    if (st) {
      this.svc.deletingStudent.set(st);
    }
  }

  exportToCSV(): void {
    exportMatriculasCSV(this.filteredMatriculas());
    this.svc.showToast('Matrículas exportadas correctamente en formato CSV');
  }

  getModulosForCareer(careerName: string) {
    return this.svc.getModulosByCareerName(careerName);
  }

  private calcAgeFromDate(dateStr: string): number {
    if (!dateStr) return 20;
    const birth = new Date(dateStr);
    if (isNaN(birth.getTime())) return 20;
    const today = new Date();
    let age = today.getFullYear() - birth.getFullYear();
    const m = today.getMonth() - birth.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) {
      age--;
    }
    return Math.max(14, age);
  }

  updateEditingField(field: keyof MatriculaRecord, value: any): void {
    const current = this.svc.editingRecord();
    if (!current) return;
    if (field === 'carrera') {
      const mods = this.svc.getModulosByCareerName(value);
      const modObj =
        mods.find((m) => m.numero === (current.moduloNumero || 1)) || mods[0];
      const newCosto = this.getCostoForCareerAndModulo(value, modObj ? modObj.numero : 1);
      this.svc.editingRecord.set({
        ...current,
        carrera: value,
        modulo: modObj
          ? `Módulo ${modObj.numero}: ${modObj.nombre}`
          : 'Módulo 1',
        monto: newCosto,
        montoTotalModulo: newCosto,
        saldoPendiente: Number(Math.max(0, newCosto - (current.montoPagado || 0)).toFixed(2)),
      });
    } else if (field === 'moduloNumero') {
      const num = Number(value);
      const mods = this.svc.getModulosByCareerName(current.carrera);
      const modObj = mods.find((m) => m.numero === num);
      const newCosto = this.getCostoForCareerAndModulo(current.carrera, num);
      this.svc.editingRecord.set({
        ...current,
        moduloNumero: num,
        tipo: num > 1 ? 'PREMATRICULA' : 'NUEVA MATRICULA',
        esPrematricula: num > 1,
        modulo: modObj
          ? `Módulo ${modObj.numero}: ${modObj.nombre}`
          : `Módulo ${num}`,
        monto: newCosto,
        montoTotalModulo: newCosto,
        saldoPendiente: Number(Math.max(0, newCosto - (current.montoPagado || 0)).toFixed(2)),
      });
    } else if (field === 'turno') {
      this.svc.editingRecord.set({
        ...current,
        turno: normalizarTurno(value),
      });
    } else if (field === 'fechaNacimiento') {
      this.svc.editingRecord.set({
        ...current,
        fechaNacimiento: value,
        edad: this.calcAgeFromDate(value),
      });
    } else if (
      field === 'apellidoPaterno' ||
      field === 'apellidoMaterno' ||
      field === 'nombresCompletos'
    ) {
      const next = { ...current, [field]: value };
      const pat = (next.apellidoPaterno || '').trim().toUpperCase();
      const mat = (next.apellidoMaterno || '').trim().toUpperCase();
      const nom = (next.nombresCompletos || '').trim();
      if (pat || nom) {
        next.nombre = `${pat} ${mat}, ${nom}`.replace(/\s+/g, ' ').trim();
      }
      this.svc.editingRecord.set(next);
    } else {
      this.svc.editingRecord.set({ ...current, [field]: value });
    }
  }

  handleSaveEdit(event: Event): void {
    event.preventDefault();
    const rec = this.svc.editingRecord();
    if (!rec) return;
    this.svc.updateMatricula(rec);
    this.svc.editingRecord.set(null);
    this.svc.showToast(`Registro ${rec.id} actualizado correctamente`);
  }

  updateNewRecordField(field: string, value: any): void {
    const cleanVal =
      field === 'dni' || field === 'telefono'
        ? String(value || '').replace(/[^0-9]/g, '')
        : value;
    this.newRecordForm.update((prev) => {
      const next: any = { ...prev, [field]: cleanVal };
      if (field === 'fechaNacimiento') {
        next.edad = this.calcAgeFromDate(cleanVal);
      }
      if (field === 'moduloNumero') {
        next.tipo = Number(cleanVal) > 1 ? 'PREMATRICULA' : 'NUEVA MATRICULA';
      }
      return next;
    });
  }

  handleAddSubmit(event: Event): void {
    event.preventDefault();
    const form = this.newRecordForm();
    if (
      form.dni.length < 8 ||
      !form.apellidoPaterno.trim() ||
      !form.nombres.trim()
    ) {
      return;
    }

    const randomNum = Math.floor(1000 + Math.random() * 9000);
    const modulos = this.svc.getModulosByCareerName(form.carrera);
    const modSelected =
      modulos.find((m) => m.numero === Number(form.moduloNumero)) || modulos[0];
    const moduloLabel = modSelected
      ? `Módulo ${modSelected.numero}: ${modSelected.nombre}`
      : `Módulo ${form.moduloNumero}`;

    const currentCosto = this.svc.getCostoForCareerAndModulo(
      form.carrera,
      Number(form.moduloNumero) || 1
    );
    const currentParcial = Number((currentCosto / 2).toFixed(2));
    const isPaidFull = form.estado === 'PAGADO';
    const isPaidPartial = form.estado === 'PAGO PARCIAL';
    const isAnyPaid = isPaidFull || isPaidPartial;
    const paidAmt = isPaidFull ? currentCosto : isPaidPartial ? currentParcial : 0;
    const paidPct = isPaidFull ? 100 : isPaidPartial ? 50 : 0;
    const pendingBal = Number((currentCosto - paidAmt).toFixed(2));
    const plazo = calcularPlazoCincoDias(undefined, this.svc.plazoDiasActual());
    const currentPeriodo = form.periodo || this.svc.periodoActivo()?.codigo || '2026-I';
    const yearMatch = currentPeriodo.match(/(\d{4})/);
    const periodYear = yearMatch ? yearMatch[1] : '2026';
    const compCode = isAnyPaid
      ? form.codigoComprobante.trim() || `BOU-${periodYear}-${randomNum}`
      : undefined;

    const record: MatriculaRecord = {
      id: `${
        Number(form.moduloNumero) > 1 || form.tipo === 'PREMATRICULA'
          ? 'PRE'
          : 'MAT'
      }-${periodYear}-${randomNum}`,
      dni: form.dni.trim(),
      tipoDocumento: form.tipoDocumento || 'DNI',
      nombre: `${form.apellidoPaterno.trim().toUpperCase()} ${form.apellidoMaterno
        .trim()
        .toUpperCase()}, ${form.nombres.trim()}`,
      apellidoPaterno: form.apellidoPaterno.trim().toUpperCase(),
      apellidoMaterno: form.apellidoMaterno.trim().toUpperCase(),
      nombresCompletos: form.nombres.trim(),
      fechaNacimiento: form.fechaNacimiento || '2001-05-14',
      edad: Number(form.edad) || 24,
      sexo: form.sexo || 'Masculino',
      estadoCivil: form.estadoCivil || 'Soltero(a)',
      gradoInstruccion: form.gradoInstruccion || 'Secundaria Completa',
      domicilio: form.domicilio.trim() || 'Jr. Los Libertadores 450',
      region: form.region.trim() || 'Ayacucho',
      provincia: form.provincia.trim() || 'Huamanga',
      distrito: form.distrito.trim() || 'Huamanga',
      telefono: form.telefono.trim() || '966000000',
      email:
        form.email.trim() || `${form.dni.trim()}@cetprolalibertad.edu.pe`,
      carrera: form.carrera,
      modulo: moduloLabel,
      moduloNumero: Number(form.moduloNumero),
      turno: form.turno,
      fecha: new Date().toISOString().split('T')[0],
      fechaHoraInicio: plazo.fechaInicioStr,
      fechaLimiteMatricula: plazo.fechaLimiteMatricula,
      estado: form.estado,
      estadoPago: isPaidFull
        ? 'PAGADO'
        : isPaidPartial
        ? 'PAGO PARCIAL'
        : 'PENDIENTE DE PAGO',
      estadoPagoLabel: isPaidFull
        ? 'Pagado'
        : isPaidPartial
        ? 'Pago parcial'
        : 'Pendiente',
      estadoMatricula: isAnyPaid ? 'ACEPTADA' : 'PENDIENTE DE ACEPTACIÓN',
      tipo:
        Number(form.moduloNumero) > 1 ? 'PREMATRICULA' : 'NUEVA MATRICULA',
      esPrematricula: Number(form.moduloNumero) > 1,
      periodo: currentPeriodo,
      monto: currentCosto,
      montoTotalModulo: currentCosto,
      montoPagado: paidAmt,
      porcentajePagado: paidPct,
      saldoPendiente: pendingBal,
      metodoPago: form.metodoPago || 'Efectivo en Caja Institucional',
      codigoComprobante: compCode,
      reciboCaja: compCode,
      fechaPago: isAnyPaid ? plazo.fechaInicioStr : undefined,
      fechaAceptacion: isAnyPaid ? plazo.fechaInicioStr : undefined,
    };

    this.svc.addMatricula(record);
    this.svc.showAddModal.set(false);
    this.newRecordForm.set({
      tipoDocumento: 'DNI',
      dni: '',
      apellidoPaterno: '',
      apellidoMaterno: '',
      nombres: '',
      fechaNacimiento: '2001-05-14',
      edad: 24,
      sexo: 'Masculino',
      estadoCivil: 'Soltero(a)',
      gradoInstruccion: 'Secundaria Completa',
      telefono: '',
      email: '',
      domicilio: '',
      region: 'Ayacucho',
      provincia: 'Huamanga',
      distrito: 'Huamanga',
      carrera: OFFICIAL_CAREERS[0].nombre,
      moduloNumero: 1,
      turno: 'Mañana',
      periodo: '2026-I',
      estado: 'PAGADO',
      metodoPago: 'Efectivo en Caja Institucional',
      codigoComprobante: '',
      tipo: 'NUEVA MATRICULA',
    });
    this.svc.showToast(
      `Matrícula ${record.id} registrada exitosamente (${moduloLabel})`
    );
  }

  getModalidadCaja(rec: MatriculaRecord): string {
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
  }

  downloadMatriculaPdf(rec: MatriculaRecord): void {
    generateMatriculaPDF(rec, true);
    this.svc.showToast(`Descargando Ficha PDF ${rec.id}...`);
  }

  downloadBoucherPdf(rec: MatriculaRecord): void {
    generateBoucherPagoPDF(rec);
    this.svc.showToast(`Descargando Boucher Oficial de Caja...`);
  }
}
