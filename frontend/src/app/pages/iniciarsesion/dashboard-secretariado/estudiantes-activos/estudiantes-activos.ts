import { Component, inject, computed, signal, effect, input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { jsPDF } from 'jspdf';
import { OFFICIAL_CAREERS } from '../../../carreras/carreras.data';
import { COSTO_MODULO } from '../../dashboard-directivo/costos-matricula/costos-matricula';
import { obtenerInfoPlazoMatricula } from '../../dashboard-directivo/periodos-matricula/periodos-matricula';
import {
  generateFichaCompromisoPDF,
  generateMatriculaPDF,
} from '../../../matricula/codigo-matricula/codigo-matricula';
import {
  MatriculaRecord,
  normalizarTurno,
} from '../matriculas/matriculas';
import { generateBoucherPagoPDF } from '../matriculas-pagadas/matriculas-pagadas';
import { MatriculaService } from '../../../../services/matricula.service';

export { generateFichaCompromisoPDF };

export function filterEstudiantesActivos(svc: MatriculaService): UnifiedStudent[] {
  const normalizeText = (str: string): string =>
    (str || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/,/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  const tokens = normalizeText(svc.searchTerm()).split(' ').filter(Boolean);
  const fCareer = svc.filterCareer();
  const fModulo = svc.filterModulo();
  const fTurno = svc.filterTurno();

  return svc.uniqueStudents().filter((s) => {
    const matchesCareer = fCareer === 'all' || s.carrera === fCareer;
    const matchesModulo =
      fModulo === 'all' ||
      s.ultimoModulo === fModulo ||
      `Módulo ${s.ultimoModuloNumero || 1}` === fModulo ||
      (s.matriculas || []).some(
        (m) =>
          m.modulo === fModulo ||
          `Módulo ${m.moduloNumero || 1}` === fModulo ||
          (m.modulo || '').startsWith(fModulo)
      );
    const matchesTurno =
      fTurno === 'all' ||
      normalizarTurno(s.turno) === fTurno ||
      (s.matriculas || []).some((m) => normalizarTurno(m.turno) === fTurno);

    if (!matchesCareer || !matchesModulo || !matchesTurno) return false;
    if (tokens.length === 0) return true;

    const modulosText = (s.matriculas || [])
      .map((m) => `${m.modulo || ''} Módulo ${m.moduloNumero || 1} ${m.turno || ''}`)
      .join(' ');
    const searchable = normalizeText(
      `${s.nombres} ${s.apellidoPaterno} ${s.apellidoMaterno} ${s.apellidos} ${s.nombreCompleto} ${s.dni} ${s.carrera} ${s.ultimoModulo} ${s.turno} ${modulosText}`
    );
    return tokens.every((t) => searchable.includes(t));
  });
}

export function exportEstudiantesActivosCSV(list: UnifiedStudent[]): void {
  const escapeCsvCell = (val: unknown): string => `"${String(val ?? '').replace(/"/g, '""')}"`;
  const today = new Date().toISOString().split('T')[0];
  const headers = [
    'DNI',
    'Nombres',
    'Apellidos',
    'Carrera',
    'Módulo',
    'Turno',
    'Teléfono',
    'Email',
    'Grado de Instrucción',
    'Total Matrículas',
    'Estado',
  ];
  const rows = list.map((st) => [
    escapeCsvCell(st.dni),
    escapeCsvCell(st.nombres),
    escapeCsvCell(st.apellidos || `${st.apellidoPaterno} ${st.apellidoMaterno}`.trim()),
    escapeCsvCell(st.carrera),
    escapeCsvCell(st.ultimoModulo || 'Módulo 1'),
    escapeCsvCell(st.turno),
    escapeCsvCell(st.telefono),
    escapeCsvCell(st.email),
    escapeCsvCell(st.gradoInstruccion),
    escapeCsvCell(st.totalMatriculas),
    escapeCsvCell(st.estadoEstudiante),
  ]);

  const csvBody = [
    headers.map((h) => escapeCsvCell(h)).join(','),
    ...rows.map((r) => r.join(',')),
  ].join('\n');

  const blob = new Blob(['\uFEFF' + csvBody], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', `Estudiantes_Activos_CETPRO_${today}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export interface UnifiedStudent {
  dni: string;
  tipoDocumento: string;
  nombres: string;
  apellidoPaterno: string;
  apellidoMaterno: string;
  apellidos: string;
  nombreCompleto: string;
  fechaNacimiento: string;
  edad: number | string;
  sexo: string;
  estadoCivil: string;
  domicilio: string;
  departamento: string;
  provincia: string;
  distrito: string;
  telefono: string;
  email: string;
  gradoInstruccion: string;
  carrera: string;
  turno: string;
  periodo: string;
  codigoPrimeraMatricula: string;
  fechaPrimeraMatricula: string;
  ultimoModuloNumero: number;
  ultimoModulo: string;
  totalMatriculas: number;
  tienePendiente: boolean;
  estadoEstudiante: 'ACTIVO' | 'RETIRADO' | 'ELIMINADO';
  fechaRetiroEliminacion?: string;
  motivoRetiroEliminacion?: string;
  matriculas: MatriculaRecord[];
}

export function buildUnifiedStudents(matriculas: MatriculaRecord[]): UnifiedStudent[] {
  const map = new Map<string, MatriculaRecord[]>();
  matriculas.forEach((m) => {
    const dni = m.dni.trim();
    const key = m.estadoEstudiante === 'ELIMINADO' ? `${dni}__ELIMINADO` : dni;
    const list = map.get(key) || [];
    list.push(m);
    map.set(key, list);
  });

  const students: UnifiedStudent[] = [];
  map.forEach((list) => {
    const dni = list[0].dni.trim();
    const sorted = [...list].sort((a, b) => {
      const modA = a.moduloNumero || 1;
      const modB = b.moduloNumero || 1;
      if (modA !== modB) return modA - modB;
      return (a.fecha || '').localeCompare(b.fecha || '');
    });

    const first = sorted[0];
    let nombres = first.nombresCompletos || '';
    let apePat = first.apellidoPaterno || '';
    let apeMat = first.apellidoMaterno || '';

    if (!nombres || !apePat) {
      const parts = (first.nombre || '').trim().split(/\s+/);
      if (parts.length >= 4) {
        nombres = `${parts[0]} ${parts[1]}`;
        apePat = parts[2];
        apeMat = parts.slice(3).join(' ');
      } else if (parts.length === 3) {
        nombres = parts[0];
        apePat = parts[1];
        apeMat = parts[2];
      } else if (parts.length === 2) {
        nombres = parts[0];
        apePat = parts[1];
        apeMat = '';
      } else {
        nombres = first.nombre || '';
      }
    }

    const apellidos = [apePat, apeMat].filter(Boolean).join(' ');
    const nombreCompleto = `${nombres} ${apellidos}`.trim() || first.nombre;
    const maxMod = sorted.reduce((max, cur) => Math.max(max, cur.moduloNumero || 1), 1);
    const tienePend = sorted.some((m) => m.estado !== 'PAGADO' || (m.saldoPendiente ?? 0) > 0);
    const recordWithState = sorted.find(
      (m) => m.estadoEstudiante === 'RETIRADO' || m.estadoEstudiante === 'ELIMINADO'
    );
    const estadoEst: 'ACTIVO' | 'RETIRADO' | 'ELIMINADO' =
      recordWithState?.estadoEstudiante || first.estadoEstudiante || 'ACTIVO';

    students.push({
      dni,
      tipoDocumento: first.tipoDocumento || 'DNI',
      nombres,
      apellidoPaterno: apePat,
      apellidoMaterno: apeMat,
      apellidos,
      nombreCompleto,
      fechaNacimiento: first.fechaNacimiento || '2001-05-14',
      edad: first.edad || 24,
      sexo: first.sexo || 'Masculino',
      estadoCivil: first.estadoCivil || 'Soltero(a)',
      domicilio: first.domicilio || 'Jr. Los Libertadores 450',
      departamento: first.region || 'Ayacucho',
      provincia: first.provincia || 'Huamanga',
      distrito: first.distrito || 'Huamanga',
      telefono: first.telefono || '',
      email: first.email || '',
      gradoInstruccion: first.gradoInstruccion || 'Secundaria Completa',
      carrera: first.carrera,
      turno: normalizarTurno(first.turno),
      periodo: first.periodo || '2026-I',
      codigoPrimeraMatricula: first.id,
      fechaPrimeraMatricula: first.fecha,
      ultimoModuloNumero: maxMod,
      ultimoModulo: `Módulo ${maxMod}`,
      totalMatriculas: sorted.length,
      tienePendiente: tienePend,
      estadoEstudiante: estadoEst,
      fechaRetiroEliminacion:
        recordWithState?.fechaRetiroEliminacion || first.fechaRetiroEliminacion,
      motivoRetiroEliminacion:
        recordWithState?.motivoRetiroEliminacion || first.motivoRetiroEliminacion,
      matriculas: sorted,
    });
  });

  return students;
}

export function generateHistorialEstudiantePDF(
  records: MatriculaRecord[],
  autoDownload = true
): jsPDF | null {
  if (!records || records.length === 0) return null;

  const sorted = [...records].sort((a, b) => (a.moduloNumero || 1) - (b.moduloNumero || 1));
  const student = sorted[sorted.length - 1];

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();

  doc.setDrawColor(0, 67, 59);
  doc.setLineWidth(1.5);
  doc.rect(10, 10, pageWidth - 20, pageHeight - 20);
  doc.setDrawColor(190, 201, 197);
  doc.setLineWidth(0.3);
  doc.rect(12, 12, pageWidth - 24, pageHeight - 24);

  doc.setFillColor(0, 67, 59);
  doc.rect(14, 14, pageWidth - 28, 30, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text(
    'MINISTERIO DE EDUCACIÓN • DIRECCIÓN REGIONAL DE EDUCACIÓN DE AYACUCHO',
    pageWidth / 2,
    21,
    { align: 'center' }
  );

  doc.setFontSize(14);
  doc.text('CETPRO "LA LIBERTAD" - AYACUCHO', pageWidth / 2, 29, { align: 'center' });

  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'normal');
  doc.text(
    'EXPEDIENTE ÚNICO DE ESTUDIANTE • HISTORIAL ACADÉMICO Y DE TESORERÍA POR MÓDULOS',
    pageWidth / 2,
    37,
    { align: 'center' }
  );

  let y = 50;
  doc.setFillColor(240, 253, 250);
  doc.setDrawColor(0, 122, 108);
  doc.setLineWidth(0.5);
  doc.roundedRect(18, y, pageWidth - 36, 30, 2, 2, 'FD');

  doc.setTextColor(0, 67, 59);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text('DATOS DEL ESTUDIANTE (REGISTRO UNIFICADO POR DNI)', 23, y + 7);

  doc.setTextColor(30, 41, 59);
  doc.setFontSize(9);
  doc.text(`Estudiante: ${student.nombre.toUpperCase()}`, 23, y + 14);
  doc.text(`DNI: ${student.dni}`, 135, y + 14);
  doc.text(`Especialidad: ${student.carrera}`, 23, y + 20);
  doc.text(`Turno: ${student.turno}`, 135, y + 20);
  doc.text(`Teléfono: ${student.telefono}  |  Correo: ${student.email}`, 23, y + 26);

  y += 38;

  doc.setFillColor(0, 67, 59);
  doc.rect(18, y, pageWidth - 36, 8, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.text(
    `HISTORIAL DE MATRÍCULAS Y MÓDULOS CURSADOS (${sorted.length} ${
      sorted.length === 1 ? 'MÓDULO' : 'MÓDULOS'
    })`,
    22,
    y + 5.5
  );

  y += 12;

  let totalGeneralPagado = 0;
  let totalGeneralSaldo = 0;

  for (const rec of sorted) {
    const montoTotal = rec.monto || 105.0;
    const montoPagado =
      rec.montoPagado ??
      (rec.estado === 'PAGADO'
        ? 105.0
        : rec.estado === 'PAGO PARCIAL' || rec.estado === 'PAGO PARCIAL (50%)'
          ? 52.5
          : 0);
    const saldoPendiente = Math.max(0, montoTotal - montoPagado);
    const porcentaje =
      rec.porcentajePagado ?? (montoPagado >= 105 ? 100 : montoPagado >= 52.5 ? 50 : 0);

    totalGeneralPagado += montoPagado;
    totalGeneralSaldo += saldoPendiente;

    doc.setFillColor(248, 252, 251);
    doc.setDrawColor(190, 201, 197);
    doc.roundedRect(18, y, pageWidth - 36, 35, 2, 2, 'FD');

    doc.setTextColor(0, 67, 59);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.text(
      `MÓDULO ${rec.moduloNumero || 1}: ${rec.modulo || 'Módulo Formativo'}`,
      22,
      y + 6.5
    );
    doc.setFontSize(8.5);
    doc.text(`Código: ${rec.id}`, pageWidth - 22, y + 6.5, { align: 'right' });

    doc.setTextColor(51, 65, 85);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.text(
      `Tipo: ${
        rec.esPrematricula || (rec.moduloNumero && rec.moduloNumero > 1)
          ? 'Prematrícula (Avance Modular)'
          : 'Matrícula Inicial'
      }   |   Fecha Registro: ${rec.fecha}`,
      22,
      y + 13
    );
    doc.text(
      `Comprobante: ${rec.codigoComprobante || rec.reciboCaja || 'Sin comprobante'}   |   Estado Pago: ${
        montoPagado >= 105 ? 'Pagado (100%)' : montoPagado > 0 ? 'Pago parcial (50%)' : 'Pendiente (0%)'
      }`,
      22,
      y + 19
    );

    const modCajaHist =
      rec.metodoPago ||
      (rec.pagosHistorial && rec.pagosHistorial.length > 0
        ? rec.pagosHistorial[rec.pagosHistorial.length - 1].metodoPago
        : '') ||
      (montoPagado > 0 ? 'Efectivo en Caja Institucional' : 'Pendiente de pago en Caja');
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(0, 67, 59);
    doc.text(`Modalidad de Caja: ${modCajaHist}`, 22, y + 25);

    doc.setFont('helvetica', 'bold');
    doc.setTextColor(0, 67, 59);
    doc.text(
      `Costo Módulo: S/ ${montoTotal.toFixed(2)}   |   Pagado: S/ ${montoPagado.toFixed(2)} (${porcentaje}%)   |   Saldo: S/ ${saldoPendiente.toFixed(2)}`,
      22,
      y + 31
    );

    y += 39;
  }

  y += 2;
  doc.setFillColor(0, 67, 59);
  doc.roundedRect(18, y, pageWidth - 36, 16, 2, 2, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.text(
    `RESUMEN ECONÓMICO ACUMULADO (${sorted.length} MÓDULOS):`,
    23,
    y + 6.5
  );
  doc.setFontSize(9);
  doc.text(
    `Total Pagado: S/ ${totalGeneralPagado.toFixed(2)}   |   Saldo Total Pendiente: S/ ${totalGeneralSaldo.toFixed(2)}`,
    23,
    y + 12.5
  );

  const sigY = pageHeight - 36;
  doc.setDrawColor(100, 116, 139);
  doc.setLineWidth(0.4);
  doc.line(32, sigY, 88, sigY);
  doc.setTextColor(71, 85, 105);
  doc.setFontSize(8);
  doc.text('Secretaría Académica', 60, sigY + 5, { align: 'center' });
  doc.text('CETPRO La Libertad - Ayacucho', 60, sigY + 9, { align: 'center' });

  doc.line(pageWidth - 88, sigY, pageWidth - 32, sigY);
  doc.text('Dirección / Administración', pageWidth - 60, sigY + 5, { align: 'center' });
  doc.text('CETPRO La Libertad - Ayacucho', pageWidth - 60, sigY + 9, { align: 'center' });

  doc.setFontSize(7);
  doc.setTextColor(148, 163, 184);
  doc.text(
    `Kardex e Historial Modular emitido el ${new Date().toLocaleString('es-PE')} • DNI: ${student.dni}`,
    pageWidth / 2,
    pageHeight - 16,
    { align: 'center' }
  );

  if (autoDownload) {
    doc.save(`Historial_Modular_${student.dni}_${student.nombre.replace(/\s+/g, '_')}.pdf`);
  }

  return doc;
}

@Component({
  selector: 'app-estudiantes-activos',
  imports: [CommonModule, FormsModule],
  templateUrl: './estudiantes-activos.html',
  styleUrl: './estudiantes-activos.css',
})
export class EstudiantesActivosComponent {
  readonly modalsOnly = input<boolean>(false);
  readonly svc = inject(MatriculaService);

  get careers() {
    return this.svc.activeCareersConfig();
  }

  get costoModulo(): number {
    return this.svc.costoModuloActual();
  }

  readonly editStudentForm = signal({
    dni: '',
    nombres: '',
    apellidoPaterno: '',
    apellidoMaterno: '',
    tipoDocumento: 'DNI',
    fechaNacimiento: '2001-05-14',
    edad: 24,
    sexo: 'Masculino' as 'Masculino' | 'Femenino',
    estadoCivil: 'Soltero(a)',
    telefono: '',
    email: '',
    gradoInstruccion: 'Secundaria Completa',
    domicilio: '',
    departamento: 'Ayacucho',
    provincia: 'Huamanga',
    distrito: 'Huamanga',
    carrera: OFFICIAL_CAREERS[0].nombre,
    modulo: 'Módulo 1',
    moduloNumero: 1,
    turno: 'Mañana' as 'Mañana' | 'Tarde',
    periodo: '2026-I',
  });

  readonly studentHistoryRecords = computed(() => {
    const dni = this.svc.studentHistoryDni();
    if (!dni) return [];
    return this.svc
      .matriculas()
      .filter((m) => m.dni.trim() === dni.trim())
      .sort((a, b) => (a.moduloNumero || 1) - (b.moduloNumero || 1));
  });

  constructor() {
    effect(() => {
      const st = this.svc.editingStudent();
      if (st) {
        this.editStudentForm.set({
          dni: st.dni,
          nombres: st.nombres,
          apellidoPaterno: st.apellidoPaterno,
          apellidoMaterno: st.apellidoMaterno,
          tipoDocumento: st.tipoDocumento || 'DNI',
          fechaNacimiento: st.fechaNacimiento || '2001-05-14',
          edad: Number(st.edad) || 24,
          sexo: st.sexo === 'Femenino' ? 'Femenino' : 'Masculino',
          estadoCivil: st.estadoCivil || 'Soltero(a)',
          telefono: st.telefono,
          email: st.email,
          gradoInstruccion: st.gradoInstruccion || 'Secundaria Completa',
          domicilio: st.domicilio || '',
          departamento: st.departamento || 'Ayacucho',
          provincia: st.provincia || 'Huamanga',
          distrito: st.distrito || 'Huamanga',
          carrera: st.carrera,
          modulo: st.ultimoModulo || 'Módulo 1',
          moduloNumero: st.ultimoModuloNumero || 1,
          turno: st.turno === 'Tarde' ? 'Tarde' : 'Mañana',
          periodo: st.periodo || '2026-I',
        });
      }
    });
  }

  private normalizeText(str: string): string {
    return (str || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/,/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  private matchesStudentModulo(s: UnifiedStudent, mod: string): boolean {
    if (mod === 'all') return true;
    if (
      s.ultimoModulo === mod ||
      `Módulo ${s.ultimoModuloNumero || 1}` === mod ||
      String(s.ultimoModuloNumero) === mod
    ) {
      return true;
    }
    return (s.matriculas || []).some(
      (m) =>
        m.modulo === mod ||
        `Módulo ${m.moduloNumero || 1}` === mod ||
        (m.modulo || '').startsWith(mod) ||
        String(m.moduloNumero) === mod
    );
  }

  private matchesStudentTurno(s: UnifiedStudent, turno: string): boolean {
    if (turno === 'all') return true;
    if (normalizarTurno(s.turno) === turno) return true;
    return (s.matriculas || []).some((m) => normalizarTurno(m.turno) === turno);
  }

  readonly careerCountsForSelect = computed(() => {
    const fModulo = this.svc.filterModulo();
    const fTurno = this.svc.filterTurno();
    const base = this.svc.uniqueStudents().filter(
      (s) =>
        this.matchesStudentModulo(s, fModulo) &&
        this.matchesStudentTurno(s, fTurno)
    );
    const counts = this.svc.activeCareersConfig().map((c) => ({
      id: c.id,
      nombre: c.nombre,
      count: base.filter((s) => s.carrera === c.nombre).length,
    }));
    const total = counts.reduce((acc, c) => acc + c.count, 0);
    return { counts, total };
  });

  readonly moduloCountsForSelect = computed(() => {
    const fCareer = this.svc.filterCareer();
    const fTurno = this.svc.filterTurno();
    const base = this.svc.uniqueStudents().filter(
      (s) =>
        (fCareer === 'all' || s.carrera === fCareer) &&
        this.matchesStudentTurno(s, fTurno)
    );
    const modulos = ['Módulo 1', 'Módulo 2', 'Módulo 3', 'Módulo 4'];
    const counts = modulos.map((mod) => ({
      nombre: mod,
      count: base.filter((s) => this.matchesStudentModulo(s, mod)).length,
    }));
    const total = base.length;
    return { counts, total };
  });

  readonly turnoCountsForSelect = computed(() => {
    const fCareer = this.svc.filterCareer();
    const fModulo = this.svc.filterModulo();
    const base = this.svc.uniqueStudents().filter(
      (s) =>
        (fCareer === 'all' || s.carrera === fCareer) &&
        this.matchesStudentModulo(s, fModulo)
    );
    const cfgNames = this.svc.activeTurnosConfig().map((t) => t.nombre);
    const existingTurnos = Array.from(new Set([...cfgNames, ...base.map((s) => normalizarTurno(s.turno))])).filter(Boolean);
    const counts = existingTurnos.map((t) => ({
      nombre: t,
      count: base.filter((s) => this.matchesStudentTurno(s, t)).length,
    }));
    const total = base.length;
    return { counts, total };
  });

  readonly filteredStudents = computed(() => {
    const rawTerm = this.svc.searchTerm().trim();
    const tokens = this.normalizeText(rawTerm).split(' ').filter(Boolean);
    const fCareer = this.svc.filterCareer();
    const fModulo = this.svc.filterModulo();
    const fTurno = this.svc.filterTurno();

    return this.svc.uniqueStudents().filter((s) => {
      const matchesCareer = fCareer === 'all' || s.carrera === fCareer;
      const matchesModulo = this.matchesStudentModulo(s, fModulo);
      const matchesTurno = this.matchesStudentTurno(s, fTurno);

      if (!matchesCareer || !matchesModulo || !matchesTurno) return false;
      if (tokens.length === 0) return true;

      const modulosText = (s.matriculas || [])
        .map((m) => `${m.modulo || ''} Módulo ${m.moduloNumero || 1} ${m.turno || ''}`)
        .join(' ');

      const searchable = this.normalizeText(
        `${s.nombres} ${s.apellidoPaterno} ${s.apellidoMaterno} ${s.apellidos} ${s.nombreCompleto} ${s.dni} ${s.carrera} ${s.ultimoModulo} ${s.turno} ${modulosText}`
      );
      return tokens.every((t) => searchable.includes(t));
    });
  });

  downloadCompromiso(st: UnifiedStudent): void {
    const latest = st.matriculas[st.matriculas.length - 1];
    if (latest) {
      generateFichaCompromisoPDF(latest, true);
    }
  }

  exportToCSV(): void {
    exportEstudiantesActivosCSV(this.filteredStudents());
    this.svc.showToast('Estudiantes Activos exportados correctamente en formato CSV');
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

  updateEditStudentField(field: string, value: any): void {
    const cleanVal =
      field === 'telefono' || field === 'dni'
        ? String(value || '').replace(/[^0-9]/g, '')
        : value;
    this.editStudentForm.update((prev) => {
      const next: any = { ...prev, [field]: cleanVal };
      if (field === 'fechaNacimiento') {
        next.edad = this.calcAgeFromDate(cleanVal);
      }
      if (field === 'modulo') {
        next.moduloNumero =
          parseInt(String(cleanVal).replace(/\D/g, ''), 10) || 1;
      }
      if (field === 'moduloNumero') {
        next.modulo = `Módulo ${cleanVal}`;
      }
      return next;
    });
  }

  handleSaveStudentEdit(event: Event): void {
    event.preventDefault();
    const editingSt = this.svc.editingStudent();
    if (!editingSt) return;
    const form = this.editStudentForm();

    const apePat = form.apellidoPaterno.trim();
    const apeMat = form.apellidoMaterno.trim();
    const noms = form.nombres.trim();
    const formattedName = `${noms} ${apePat} ${apeMat}`
      .replace(/\s+/g, ' ')
      .trim();

    const nextDni = form.dni.trim() || editingSt.dni;
    if (nextDni !== editingSt.dni && this.svc.matriculas().some((m) => m.dni.trim() === nextDni)) {
      this.svc.showToast('El documento ya pertenece a otro expediente.');
      return;
    }
    const recordIds = new Set(editingSt.matriculas.map((m) => m.id));
    const recordsToUpdate = this.svc.matriculas().filter((m) => recordIds.has(m.id));
    const latest = [...recordsToUpdate].sort((a, b) =>
      (b.moduloNumero || 1) - (a.moduloNumero || 1) || (b.fecha || '').localeCompare(a.fecha || '')
    )[0];
    recordsToUpdate.forEach((r) => {
      const isLast = r.id === latest?.id;
      this.svc.updateMatricula({
        ...r,
        dni: form.dni.trim() || editingSt.dni,
        nombre: formattedName,
        nombresCompletos: noms,
        apellidoPaterno: apePat,
        apellidoMaterno: apeMat,
        tipoDocumento: form.tipoDocumento,
        fechaNacimiento: form.fechaNacimiento,
        edad: Number(form.edad) || 24,
        sexo: form.sexo,
        estadoCivil: form.estadoCivil,
        telefono: form.telefono.trim(),
        email: form.email.trim(),
        gradoInstruccion: form.gradoInstruccion,
        domicilio: form.domicilio.trim(),
        region: form.departamento,
        provincia: form.provincia,
        distrito: form.distrito,
        carrera: form.carrera,
        modulo: isLast ? form.modulo : r.modulo,
        moduloNumero: isLast ? Number(form.moduloNumero) : r.moduloNumero,
        turno: form.turno,
        periodo: form.periodo || '2026-I',
      });
    });

    this.svc.editingStudent.set(null);
    this.svc.showToast(
      `Expediente del estudiante ${formattedName} actualizado en todas sus matrículas.`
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

  downloadStudentHistoryPdf(dni: string, records: MatriculaRecord[]): void {
    generateHistorialEstudiantePDF(records, true);
    this.svc.showToast(`Historial Académico descargado en PDF para DNI ${dni}`);
  }
}
