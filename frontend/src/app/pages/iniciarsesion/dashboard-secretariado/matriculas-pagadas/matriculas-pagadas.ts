import { Component, inject, computed, signal, effect, input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { jsPDF } from 'jspdf';
import { OFFICIAL_CAREERS } from '../../../carreras/carreras.data';
import { COSTO_MODULO } from '../../dashboard-directivo/costos-matricula/costos-matricula';
import { obtenerInfoPlazoMatricula } from '../../dashboard-directivo/periodos-matricula/periodos-matricula';
import {
  MatriculaRecord,
  normalizarTurno,
} from '../matriculas/matriculas';
import { MatriculaService } from '../../../../services/matricula.service';

export interface PagoRecord {
  idPago: string;
  codigoComprobante: string;
  reciboCaja?: string;
  codigoMatricula: string;
  dni?: string;
  dniEstudiante?: string;
  estudiante?: string;
  nombreEstudiante?: string;
  programa: string;
  modulo: string;
  moduloNumero?: number;
  turno?: string;
  monto?: number;
  montoPagado?: number;
  montoTotalModulo?: number;
  precioTotalModulo?: number;
  montoAcumulado?: number;
  porcentajePagado: number;
  saldoPendiente: number;
  tipoPago?: 'Pago Completo (100%)' | 'Pago Parcial (50%)' | 'Cancelación de Saldo (50%)';
  metodoPago?: string;
  observaciones?: string;
  fecha?: string;
  fechaPago?: string;
  estado?: 'Pagado' | 'Pago parcial' | 'Pendiente';
  estadoPago?: string;
}

export function getNextCodigoPago(matriculas: MatriculaRecord[]): {
  idPago: string;
  codigoComprobante: string;
} {
  let maxSeq = 0;
  matriculas.forEach((m) => {
    (m.pagosHistorial || []).forEach((p) => {
      const match = (p.idPago || '').match(/PAG-2026-(\d+)/i);
      const receiptMatch = (p.codigoComprobante || '').match(/BOU-2026-(\d+)/i);
      if (receiptMatch) maxSeq = Math.max(maxSeq, Number(receiptMatch[1]));
      if (match) {
        const num = parseInt(match[1], 10);
        if (!isNaN(num) && num > maxSeq) maxSeq = num;
      }
    });
  });
  const padded = String(maxSeq + 1).padStart(4, '0');
  return {
    idPago: `PAG-2026-${padded}`,
    codigoComprobante: `BOU-2026-${padded}`,
  };
}

export function registrarPagoMatricula(
  idOrCode: string,
  matriculas: MatriculaRecord[],
  fechaPago?: string,
  modalidadPago:
    | 'COMPLETO'
    | 'PARCIAL_50'
    | 'SALDO_RESTANTE'
    | '100'
    | '50'
    | 'SALDO' = 'COMPLETO',
  reciboCaja?: string,
  metodoPago?: string,
  observaciones?: string
): {
  updatedList: MatriculaRecord[];
  modifiedRecord: MatriculaRecord | null;
  nuevoPago: PagoRecord | null;
} {
  let modified: MatriculaRecord | null = null;
  let nuevoPago: PagoRecord | null = null;
  const nowStr = fechaPago || new Date().toISOString().replace('T', ' ').substring(0, 16);
  const { idPago, codigoComprobante } = getNextCodigoPago(matriculas);
  const finalComprobante =
    reciboCaja &&
    !reciboCaja.includes('Efectivo') &&
    !reciboCaja.includes('Yape') &&
    !reciboCaja.includes('Transferencia')
      ? reciboCaja.trim()
      : codigoComprobante;
  const finalMetodo =
    reciboCaja &&
    (reciboCaja.includes('Efectivo') ||
      reciboCaja.includes('Yape') ||
      reciboCaja.includes('Transferencia'))
      ? reciboCaja
      : metodoPago || 'Efectivo en Caja Institucional';

  const updatedList = matriculas.map((m) => {
    if (m.id === idOrCode || m.codigoMatricula === idOrCode) {
      const costoTotalModulo = m.monto || m.montoTotalModulo || COSTO_MODULO;
      const mitadModulo = Number((costoTotalModulo / 2).toFixed(2));
      const prevPagado = m.montoPagado || 0;
      let montoAbonadoAhora = costoTotalModulo;
      let nuevoMontoPagado = costoTotalModulo;
      let nuevoPorcentaje = 100;
      let nuevoSaldo = 0;
      let tipoPagoLabel: PagoRecord['tipoPago'] = 'Pago Completo (100%)';
      let estadoPagoRecord: PagoRecord['estado'] = 'Pagado';

      if ((modalidadPago === 'PARCIAL_50' || modalidadPago === '50') && prevPagado === 0) {
        montoAbonadoAhora = mitadModulo;
        nuevoMontoPagado = mitadModulo;
        nuevoPorcentaje = 50;
        nuevoSaldo = mitadModulo;
        tipoPagoLabel = 'Pago Parcial (50%)';
        estadoPagoRecord = 'Pago parcial';
      } else if (
        modalidadPago === 'SALDO_RESTANTE' ||
        modalidadPago === 'SALDO' ||
        prevPagado > 0
      ) {
        montoAbonadoAhora = Number(Math.max(0, costoTotalModulo - prevPagado).toFixed(2)) || mitadModulo;
        nuevoMontoPagado = costoTotalModulo;
        nuevoPorcentaje = 100;
        nuevoSaldo = 0;
        tipoPagoLabel = 'Cancelación de Saldo (50%)';
        estadoPagoRecord = 'Pagado';
      }

      nuevoPago = {
        idPago,
        codigoComprobante: finalComprobante,
        reciboCaja: finalComprobante,
        codigoMatricula: m.id,
        dni: m.dni,
        dniEstudiante: m.dni,
        estudiante: m.nombre,
        nombreEstudiante: m.nombre,
        programa: m.carrera,
        modulo: m.modulo || `Módulo ${m.moduloNumero || 1}`,
        moduloNumero: m.moduloNumero || 1,
        turno: m.turno,
        monto: montoAbonadoAhora,
        montoPagado: montoAbonadoAhora,
        montoTotalModulo: costoTotalModulo,
        precioTotalModulo: costoTotalModulo,
        montoAcumulado: nuevoMontoPagado,
        porcentajePagado: nuevoPorcentaje,
        saldoPendiente: nuevoSaldo,
        tipoPago: tipoPagoLabel,
        metodoPago: finalMetodo,
        observaciones,
        fecha: nowStr,
        fechaPago: nowStr,
        estado: estadoPagoRecord,
        estadoPago: nuevoPorcentaje === 100 ? 'Pagado (100%)' : 'Pago parcial (50%)',
      };

      const prevHist = Array.isArray(m.pagosHistorial)
        ? m.pagosHistorial
        : Array.isArray(m.historialPagos)
        ? m.historialPagos
        : [];
      const newHist = [...prevHist, nuevoPago];

      modified = {
        ...m,
        monto: costoTotalModulo,
        montoTotalModulo: costoTotalModulo,
        montoPagado: nuevoMontoPagado,
        porcentajePagado: nuevoPorcentaje,
        saldoPendiente: nuevoSaldo,
        estado: nuevoPorcentaje === 100 ? 'PAGADO' : 'PAGO PARCIAL',
        estadoPago: nuevoPorcentaje === 100 ? 'PAGADO' : 'PAGO PARCIAL',
        estadoPagoLabel: nuevoPorcentaje === 100 ? 'Pagado' : 'Pago parcial',
        estadoMatricula: 'ACEPTADA',
        fechaPago: nowStr,
        fechaAceptacion: m.fechaAceptacion || nowStr,
        codigoComprobante: finalComprobante,
        reciboCaja: finalComprobante,
        metodoPago: finalMetodo,
        pagosHistorial: newHist,
        historialPagos: newHist,
        motivoRechazo: undefined,
      };
      return modified;
    }
    return m;
  });

  return { updatedList, modifiedRecord: modified, nuevoPago };
}

export function registrarPagoEnSecretaria(
  matriculas: MatriculaRecord[],
  idOrCode: string,
  porcentajeSeleccionado: 50 | 100,
  codigoComprobanteInput?: string,
  metodoPagoInput?: string
): {
  updatedList: MatriculaRecord[];
  modifiedRecord: MatriculaRecord | null;
  nuevoPago: PagoRecord | null;
} {
  const target = matriculas.find((m) => m.id === idOrCode || m.codigoMatricula === idOrCode);
  const modalidad =
    target && (target.montoPagado || 0) > 0 && (target.montoPagado || 0) < COSTO_MODULO
      ? 'SALDO_RESTANTE'
      : porcentajeSeleccionado === 50
      ? 'PARCIAL_50'
      : 'COMPLETO';
  return registrarPagoMatricula(
    idOrCode,
    matriculas,
    undefined,
    modalidad,
    codigoComprobanteInput,
    metodoPagoInput
  );
}

export function generateBoucherPagoPDF(
  record: MatriculaRecord,
  pagoEspecifico?: PagoRecord,
  autoDownload: boolean = true
): jsPDF {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();

  const montoTotal =
    pagoEspecifico?.montoTotalModulo ||
    record.monto ||
    record.montoTotalModulo ||
    COSTO_MODULO;
  const mitadModulo = Number((montoTotal / 2).toFixed(2));
  const montoPagado = pagoEspecifico
    ? (pagoEspecifico.montoAcumulado ??
      pagoEspecifico.montoPagado ??
      pagoEspecifico.monto ??
      montoTotal)
    : record.estado === 'PAGADO'
    ? montoTotal
    : typeof record.montoPagado === 'number'
    ? record.montoPagado
    : record.estado === 'PAGO PARCIAL'
    ? mitadModulo
    : 0;
  const montoTransaccion = pagoEspecifico
    ? (pagoEspecifico.monto ?? pagoEspecifico.montoPagado ?? montoPagado)
    : montoPagado;
  const porcentajePagado = pagoEspecifico
    ? pagoEspecifico.porcentajePagado
    : montoPagado >= montoTotal
    ? 100
    : montoPagado >= mitadModulo
    ? 50
    : 0;
  const saldoPendiente = pagoEspecifico
    ? pagoEspecifico.saldoPendiente
    : Number(Math.max(0, montoTotal - montoPagado).toFixed(2));

  const estadoPagoTexto =
    (pagoEspecifico ? pagoEspecifico.estado || pagoEspecifico.estadoPago : undefined) ||
    (porcentajePagado === 100
      ? 'Pagado'
      : porcentajePagado === 50
      ? 'Pago parcial'
      : 'Pendiente');

  const seqCode = String(record.id || '0001').replace(/\D/g, '').slice(-4).padStart(4, '0');
  const numComprobante =
    pagoEspecifico?.codigoComprobante || record.codigoComprobante || `BOU-2026-${seqCode}`;
  const fechaPago =
    pagoEspecifico?.fecha ||
    record.fechaPago ||
    record.fechaHoraInicio ||
    record.fecha ||
    new Date().toISOString().replace('T', ' ').substring(0, 16);

  const lastPago =
    pagoEspecifico ||
    (record.pagosHistorial && record.pagosHistorial.length > 0
      ? record.pagosHistorial[record.pagosHistorial.length - 1]
      : undefined);
  const modalidadCaja =
    lastPago?.metodoPago ||
    record.metodoPago ||
    (montoPagado > 0 ? 'Efectivo en Caja Institucional' : 'Pendiente de pago en Caja');

  doc.setDrawColor(0, 67, 59);
  doc.setLineWidth(1.2);
  doc.rect(14, 14, pageWidth - 28, pageHeight - 28);

  doc.setFillColor(0, 67, 59);
  doc.rect(14, 14, pageWidth - 28, 30, 'F');

  doc.setFillColor(255, 198, 65);
  doc.circle(30, 29, 9, 'F');
  doc.setTextColor(0, 67, 59);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.text('CETPRO', 30, 28, { align: 'center' });
  doc.setFontSize(6.5);
  doc.text('LL', 30, 32, { align: 'center' });

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text('MINISTERIO DE EDUCACIÓN • UGEL HUAMANGA', pageWidth / 2 + 6, 21, { align: 'center' });
  doc.setFontSize(15);
  doc.text('CETPRO "LA LIBERTAD" - AYACUCHO', pageWidth / 2 + 6, 29, { align: 'center' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text(
    'Jr. Alto Perú 285, Huamanga - Ayacucho • Tesorería y Control de Pagos Modulares',
    pageWidth / 2 + 6,
    36,
    { align: 'center' }
  );

  doc.setTextColor(0, 67, 59);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text('BOUCHER / COMPROBANTE OFICIAL DE PAGO', pageWidth / 2, 55, { align: 'center' });

  doc.setFillColor(235, 253, 249);
  doc.setDrawColor(0, 67, 59);
  doc.setLineWidth(0.7);
  doc.roundedRect(22, 61, pageWidth - 44, 22, 3, 3, 'FD');

  doc.setFontSize(9.5);
  doc.setTextColor(121, 89, 0);
  doc.text('N° DE COMPROBANTE / BOUCHER:', 28, 69);
  doc.setFontSize(15);
  doc.setTextColor(0, 67, 59);
  doc.text(numComprobante, 28, 77);

  doc.setFontSize(9.5);
  doc.setTextColor(121, 89, 0);
  doc.text('CÓDIGO DE MATRÍCULA:', pageWidth - 85, 69);
  doc.setFontSize(13);
  doc.setTextColor(0, 67, 59);
  doc.text(record.id || record.codigoMatricula || 'MAT-2026-0001', pageWidth - 85, 77);

  let y = 92;
  const left = 24;
  const right = 110;
  const step = 8;

  doc.setFillColor(0, 67, 59);
  doc.rect(22, y, pageWidth - 44, 7, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(9.5);
  doc.text('1. DATOS DEL ESTUDIANTE Y MATRÍCULA', 26, y + 5);

  y += 13;
  doc.setTextColor(30, 41, 59);
  doc.setFontSize(9);

  doc.setFont('helvetica', 'bold');
  doc.text('Estudiante:', left, y);
  doc.setFont('helvetica', 'normal');
  doc.text(record.nombre, left + 34, y);

  y += step;
  doc.setFont('helvetica', 'bold');
  doc.text('DNI / Documento:', left, y);
  doc.setFont('helvetica', 'normal');
  doc.text(record.dni, left + 34, y);

  doc.setFont('helvetica', 'bold');
  doc.text('Turno:', right, y);
  doc.setFont('helvetica', 'normal');
  doc.text(record.turno === 'Tarde' ? 'Tarde' : 'Mañana', right + 28, y);

  y += step;
  doc.setFont('helvetica', 'bold');
  doc.text('Programa de Estudios:', left, y);
  doc.setFont('helvetica', 'normal');
  doc.text(record.carrera, left + 38, y);

  y += step;
  doc.setFont('helvetica', 'bold');
  doc.text('Módulo Formativo:', left, y);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(0, 67, 59);
  doc.text(record.modulo || `Módulo ${record.moduloNumero || 1}`, left + 34, y);

  doc.setTextColor(30, 41, 59);
  doc.setFont('helvetica', 'bold');
  doc.text('Fecha de Pago:', right, y);
  doc.setFont('helvetica', 'normal');
  doc.text(fechaPago, right + 28, y);

  y += 12;

  doc.setFillColor(0, 67, 59);
  doc.rect(22, y, pageWidth - 44, 7, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.text('2. LIQUIDACIÓN DE PAGO POR MÓDULO (COSTO OFICIAL S/ 105.00)', 26, y + 5);

  y += 12;
  doc.setFillColor(248, 252, 251);
  doc.setDrawColor(190, 201, 197);
  doc.roundedRect(22, y, pageWidth - 44, 54, 2, 2, 'FD');

  let ry = y + 9;
  doc.setTextColor(30, 41, 59);
  doc.setFontSize(9.5);

  doc.setFont('helvetica', 'bold');
  doc.text('Modalidad de Caja:', left + 4, ry);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(0, 67, 59);
  doc.text(modalidadCaja, pageWidth - 30, ry, { align: 'right' });

  ry += 8;
  doc.setTextColor(30, 41, 59);
  doc.setFont('helvetica', 'bold');
  doc.text('Precio Total del Módulo:', left + 4, ry);
  doc.setFont('helvetica', 'bold');
  doc.text(`S/ ${montoTotal.toFixed(2)}`, pageWidth - 30, ry, { align: 'right' });

  ry += 8;
  doc.setFont('helvetica', 'bold');
  doc.text('Monto Abonado en Comprobante:', left + 4, ry);
  doc.setTextColor(0, 67, 59);
  doc.text(`S/ ${montoTransaccion.toFixed(2)}`, pageWidth - 30, ry, { align: 'right' });

  ry += 8;
  doc.setTextColor(30, 41, 59);
  doc.text('Total Pagado Acumulado (%):', left + 4, ry);
  doc.text(`S/ ${montoPagado.toFixed(2)} (${porcentajePagado}%)`, pageWidth - 30, ry, {
    align: 'right',
  });

  ry += 8;
  doc.text('Saldo Pendiente por Cancelar:', left + 4, ry);
  doc.setTextColor(
    saldoPendiente > 0 ? 180 : 21,
    saldoPendiente > 0 ? 83 : 128,
    saldoPendiente > 0 ? 9 : 61
  );
  doc.text(`S/ ${saldoPendiente.toFixed(2)}`, pageWidth - 30, ry, { align: 'right' });

  ry += 9;
  doc.setTextColor(30, 41, 59);
  doc.text('ESTADO DEL PAGO:', left + 4, ry);
  doc.setFontSize(11);
  doc.setTextColor(
    estadoPagoTexto === 'Pagado' ? 21 : estadoPagoTexto === 'Pago parcial' ? 3 : 161,
    estadoPagoTexto === 'Pagado' ? 128 : estadoPagoTexto === 'Pago parcial' ? 105 : 98,
    estadoPagoTexto === 'Pagado' ? 61 : estadoPagoTexto === 'Pago parcial' ? 161 : 7
  );
  doc.text(estadoPagoTexto.toUpperCase(), pageWidth - 30, ry, { align: 'right' });

  y += 64;

  doc.setFillColor(254, 252, 232);
  doc.setDrawColor(253, 224, 71);
  doc.roundedRect(22, y, pageWidth - 44, 20, 2, 2, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(133, 77, 14);
  doc.text('CONSTANCIA DE TESORERÍA:', 26, y + 6);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.text(
    'Este boucher acredita el registro de pago correspondiente al módulo formativo en el CETPRO La Libertad de Ayacucho.',
    26,
    y + 11
  );
  doc.text(
    saldoPendiente > 0
      ? `Nota: El estudiante registra un saldo pendiente de S/ ${saldoPendiente.toFixed(2)} (50%) que deberá cancelar en ventanilla.`
      : 'Nota: El estudiante ha cancelado el 100% del costo del módulo formativo (S/ 105.00), sin saldo pendiente.',
    26,
    y + 16
  );

  const sigY = pageHeight - 42;
  doc.setDrawColor(100, 116, 139);
  doc.setLineWidth(0.4);
  doc.line(32, sigY, 88, sigY);
  doc.setTextColor(71, 85, 105);
  doc.setFontSize(8);
  doc.text('Conformidad del Estudiante', 60, sigY + 5, { align: 'center' });
  doc.text(`DNI: ${record.dni}`, 60, sigY + 9, { align: 'center' });

  doc.line(pageWidth - 88, sigY, pageWidth - 32, sigY);
  doc.text('Caja / Tesorería Institucional', pageWidth - 60, sigY + 5, { align: 'center' });
  doc.text('CETPRO La Libertad - Ayacucho', pageWidth - 60, sigY + 9, { align: 'center' });

  doc.setFontSize(7);
  doc.setTextColor(148, 163, 184);
  doc.text(
    `Comprobante electrónico generado el ${new Date().toLocaleString('es-PE')} • Código: ${numComprobante}`,
    pageWidth / 2,
    pageHeight - 18,
    { align: 'center' }
  );

  if (autoDownload) {
    doc.save(`Boucher_Pago_${record.id || 'MAT'}_${record.dni}.pdf`);
  }

  return doc;
}

@Component({
  selector: 'app-matriculas-pagadas',
  imports: [CommonModule, FormsModule],
  templateUrl: './matriculas-pagadas.html',
  styleUrl: './matriculas-pagadas.css',
})
export class MatriculasPagadasComponent {
  readonly modalsOnly = input<boolean>(false);
  readonly svc = inject(MatriculaService);

  get careers() {
    return this.svc.activeCareersConfig();
  }

  get costoModulo(): number {
    const rec = this.svc.confirmPaymentRecord();
    return rec ? this.getCostoRegistro(rec) : this.svc.costoModuloActual();
  }

  get pagoParcial50(): number {
    return Number((this.costoModulo / 2).toFixed(2));
  }

  // Modal 1: Payment / Reject State
  readonly modalActionMode = signal<'PAGAR' | 'RECHAZAR'>('PAGAR');
  readonly selectedPaymentPercent = signal<50 | 100>(100);
  readonly receiptCodeInput = signal<string>('');
  readonly metodoPagoInput = signal<string>('Efectivo en Caja Institucional');
  readonly motivoRechazoInput = signal<string>('');

  constructor() {
    effect(() => {
      const rec = this.svc.confirmPaymentRecord();
      if (rec) {
        this.modalActionMode.set('PAGAR');
        this.selectedPaymentPercent.set(100);
        this.receiptCodeInput.set(getNextCodigoPago(this.svc.matriculas()).codigoComprobante);
        this.metodoPagoInput.set('Efectivo en Caja Institucional');
        this.motivoRechazoInput.set(rec.motivoRechazo || '');
      }
    });
  }

  handleConfirmPayment(): void {
    const rec = this.svc.confirmPaymentRecord();
    if (!rec) return;
    const current = this.svc.matriculas().find((m) => m.id === rec.id);
    if (!current || current.estadoEstudiante === 'RETIRADO' || current.estadoEstudiante === 'ELIMINADO' || this.isFullPaid(current)) {
      this.svc.confirmPaymentRecord.set(null);
      this.svc.showToast('La matricula ya no esta habilitada para recibir este pago.');
      return;
    }

    if (this.modalActionMode() === 'RECHAZAR') {
      const updatedRecord: MatriculaRecord = {
        ...rec,
        estado: 'PENDIENTE DE PAGO',
        estadoPago: 'PENDIENTE DE PAGO',
        estadoPagoLabel: 'Pendiente',
        estadoMatricula: 'PENDIENTE DE ACEPTACIÓN',
        motivoRechazo:
          this.motivoRechazoInput().trim() ||
          'El estudiante aún no ha realizado el pago en Secretaría',
      };
      this.svc.updateMatricula(updatedRecord);
      this.svc.confirmPaymentRecord.set(null);
      this.svc.showToast(
        `Matrícula ${rec.id} mantenida como Pendiente de Aceptación (Sin pago)`
      );
      return;
    }

    const receipt = this.receiptCodeInput().trim();
    const duplicateReceipt = this.svc.matriculas().some((m) =>
      (m.pagosHistorial || m.historialPagos || []).some((p) => p.codigoComprobante?.toUpperCase() === receipt.toUpperCase())
    );
    if (receipt && duplicateReceipt) {
      this.svc.showToast('El numero de comprobante ya fue utilizado. Ingrese uno diferente.');
      return;
    }
    const { modifiedRecord, nuevoPago } = registrarPagoEnSecretaria(
      this.svc.matriculas(),
      rec.id,
      this.selectedPaymentPercent(),
      this.receiptCodeInput().trim() || undefined,
      this.metodoPagoInput()
    );

    if (modifiedRecord) {
      this.svc.updateMatricula(modifiedRecord);
      this.svc.confirmPaymentRecord.set(null);
      const totalMod = modifiedRecord.monto || this.costoModulo;
      const mitadMod = Number((totalMod / 2).toFixed(2));
      const tipoMsg =
        modifiedRecord.estado === 'PAGADO'
          ? `Pago Completo (100% - S/ ${totalMod.toFixed(2)})`
          : `Pago Parcial (50% - S/ ${mitadMod.toFixed(2)})`;
      this.svc.showToast(
        `¡Matrícula ACEPTADA! ${tipoMsg} registrado con Boucher ${
          nuevoPago?.codigoComprobante || ''
        }`
      );
    }
  }

  readonly paidRecordsBase = computed(() =>
    this.svc.activeMatriculas().filter(
      (m) =>
        m.estado === 'PAGADO' ||
        m.estado === 'PAGO PARCIAL' ||
        (m.montoPagado !== undefined && m.montoPagado > 0)
    )
  );

  readonly careerCountsForSelect = computed(() => {
    const base = this.paidRecordsBase().filter((m) => {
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
    const base = this.paidRecordsBase().filter((m) => {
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
    const base = this.paidRecordsBase().filter((m) => {
      const matchesCareer =
        this.svc.filterCareer() === 'all' || m.carrera === this.svc.filterCareer();
      const matchesModulo =
        this.svc.filterModulo() === 'all' ||
        m.modulo === this.svc.filterModulo() ||
        `Módulo ${m.moduloNumero || 1}` === this.svc.filterModulo();
      return matchesCareer && matchesModulo;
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

  readonly filteredPagadas = computed(() => {
    const term = this.svc.searchTerm().toLowerCase().trim();
    const fCareer = this.svc.filterCareer();
    const fTurno = this.svc.filterTurno();
    const fModulo = this.svc.filterModulo();
    const fPeriodo = this.svc.filterPeriodo();

    return this.paidRecordsBase().filter((m) => {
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

      return matchesSearch && matchesCareer && matchesTurno && matchesModulo && matchesPeriodo;
    });
  });

  readonly totalRecaudado = computed(() =>
    this.filteredPagadas().reduce((acc, m) => {
      if (typeof m.montoPagado === 'number') return acc + m.montoPagado;
      return acc + (m.estado === 'PAGADO' ? m.monto || this.svc.getCostoForCareerAndModulo(m.carrera, m.moduloNumero) : 0);
    }, 0)
  );

  getPlazoInfo(m: MatriculaRecord) {
    return obtenerInfoPlazoMatricula(m);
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

  downloadBoucher(m: MatriculaRecord): void {
    generateBoucherPagoPDF(m);
  }

  openDeleteRecord(m: MatriculaRecord): void {
    const st = this.svc.allUniqueStudents().find((s) => s.dni === m.dni.trim() && s.estadoEstudiante === (m.estadoEstudiante || 'ACTIVO'));
    if (st) {
      this.svc.deletingStudent.set(st);
    }
  }

  exportToCSV(): void {
    exportMatriculasPagadasCSV(this.filteredPagadas());
    this.svc.showToast('Matrículas Pagadas exportadas correctamente en formato CSV');
  }
}

export function exportMatriculasPagadasCSV(list: MatriculaRecord[]): void {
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
    'Fecha Pago',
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
      escapeCsvCell(m.fechaPago || m.fecha),
      escapeCsvCell(getModalidadCaja(m)),
      escapeCsvCell(costo.toFixed(2)),
      escapeCsvCell(pagado.toFixed(2)),
      escapeCsvCell(`${m.porcentajePagado ?? (m.estado === 'PAGADO' ? 100 : 50)}%`),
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
  link.setAttribute('download', `Matriculas_Pagadas_CETPRO_${today}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
