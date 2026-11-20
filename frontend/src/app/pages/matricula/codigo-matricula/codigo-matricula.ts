import { Component, OnInit, inject, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { jsPDF } from 'jspdf';
import type { MatriculaRecord } from '../../iniciarsesion/dashboard-secretariado/matriculas/matriculas';
import { MatriculaService } from '../../../services/matricula.service';
import { INSTITUTIONAL_LOGO } from '../../../components/header/header';
import {
  COSTO_MODULO,
  PAGO_PARCIAL_50,
  PLAZO_DIAS_MATRICULA,
} from '../../iniciarsesion/dashboard-directivo/costos-matricula/costos-matricula';
import {
  calcularPlazoCincoDias,
  obtenerInfoPlazoMatricula,
} from '../../iniciarsesion/dashboard-directivo/periodos-matricula/periodos-matricula';

export {
  INSTITUTIONAL_LOGO,
  COSTO_MODULO,
  PAGO_PARCIAL_50,
  PLAZO_DIAS_MATRICULA,
  calcularPlazoCincoDias,
  obtenerInfoPlazoMatricula,
};

export function generateFichaCompromisoPDF(record: MatriculaRecord, autoDownload = true): jsPDF {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const plazo = obtenerInfoPlazoMatricula(record);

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
    'FICHA OFICIAL DE COMPROMISO DE PAGO Y CONVALIDACIÓN PRESENCIAL DE MATRÍCULA 2026',
    pageWidth / 2,
    37,
    { align: 'center' }
  );

  doc.setFillColor(240, 253, 250);
  doc.setDrawColor(0, 122, 108);
  doc.setLineWidth(0.5);
  doc.roundedRect(20, 49, pageWidth - 40, 20, 2, 2, 'FD');

  doc.setTextColor(0, 67, 59);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('ACTA DE COMPROMISO Y DECLARACIÓN JURADA DE MATRÍCULA', pageWidth / 2, 57, {
    align: 'center',
  });
  doc.setFontSize(9.5);
  doc.setTextColor(0, 94, 83);
  doc.text(
    `EXPEDIENTE N°: ${record.id}   |   PLAZO MÁXIMO: 5 DÍAS CALENDARIO (${plazo.fechaLimiteDisplay})`,
    pageWidth / 2,
    64,
    { align: 'center' }
  );

  let y = 76;
  const left = 22;

  doc.setFillColor(0, 67, 59);
  doc.rect(20, y, pageWidth - 40, 7, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.text('1. IDENTIFICACIÓN DEL ESTUDIANTE Y PROGRAMA DE ESTUDIOS', 24, y + 5);

  y += 13;
  doc.setTextColor(30, 41, 59);
  doc.setFontSize(9.5);

  const montoTotal = record.monto || 105.0;
  const montoPagado =
    record.montoPagado ??
    (record.estado === 'PAGADO'
      ? 105.0
      : record.estado === 'PAGO PARCIAL' || record.estado === 'PAGO PARCIAL (50%)'
        ? 52.5
        : 0);
  const saldoPendiente = Math.max(0, montoTotal - montoPagado);

  doc.setFont('helvetica', 'bold');
  doc.text('Apellidos y Nombres:', left, y);
  doc.setFont('helvetica', 'normal');
  doc.text(record.nombre.toUpperCase(), left + 38, y);

  y += 7;
  doc.setFont('helvetica', 'bold');
  doc.text('DNI / Documento:', left, y);
  doc.setFont('helvetica', 'normal');
  doc.text(`${record.tipoDocumento || 'DNI'}: ${record.dni}`, left + 38, y);

  doc.setFont('helvetica', 'bold');
  doc.text('Celular / Contacto:', 115, y);
  doc.setFont('helvetica', 'normal');
  doc.text(record.telefono || '-', 148, y);

  y += 7;
  doc.setFont('helvetica', 'bold');
  doc.text('Programa Técnico:', left, y);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(0, 67, 59);
  doc.text(record.carrera, left + 38, y);

  y += 7;
  doc.setTextColor(30, 41, 59);
  doc.setFont('helvetica', 'bold');
  doc.text('Módulo Formativo:', left, y);
  doc.setFont('helvetica', 'normal');
  doc.text(record.modulo || `Módulo ${record.moduloNumero || 1}`, left + 38, y);

  doc.setFont('helvetica', 'bold');
  doc.text('Turno de Clases:', 115, y);
  doc.setFont('helvetica', 'normal');
  doc.text(`${record.turno}`, 148, y);

  y += 7;
  doc.setFont('helvetica', 'bold');
  doc.text('Fecha Inicio Proceso:', left, y);
  doc.setFont('helvetica', 'normal');
  doc.text(plazo.fechaInicioDisplay, left + 38, y);

  doc.setFont('helvetica', 'bold');
  doc.setTextColor(180, 83, 9);
  doc.text('Fecha Límite (5 días):', 115, y);
  doc.text(plazo.fechaLimiteDisplay, 152, y);

  y += 11;

  doc.setFillColor(0, 67, 59);
  doc.rect(20, y, pageWidth - 40, 7, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.text('2. CLÁUSULAS DE COMPROMISO INSTITUCIONAL', 24, y + 5);

  y += 12;
  doc.setTextColor(30, 41, 59);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);

  const clausulas = [
    `PRIMERA (PLAZO DE 5 DÍAS): Declaro conocer que mi registro virtual tiene una vigencia estricta de CINCO (5) DÍAS CALENDARIO desde el ${plazo.fechaInicioDisplay} hasta el ${plazo.fechaLimiteDisplay}. De no apersonarme a Secretaría en dicho plazo, mi reserva de vacante quedará en estado VENCIDA.`,
    `SEGUNDA (PAGO DE DERECHO DE MÓDULO): Me comprometo a cancelar en la Caja Institucional del CETPRO "La Libertad" el costo oficial del módulo formativo ascendente a S/ ${montoTotal.toFixed(2)}, pudiendo abonar el 100% (S/ 105.00) o acogerse al Pago Parcial del 50% (S/ 52.50) al momento de validar mi matrícula presencial.`,
    `TERCERA (ENTREGA DE REQUISITOS): Me comprometo a presentar en Secretaría: (a) Copia simple de DNI vigente, (b) Dos (02) fotografías tamaño carné actuales, y (c) La presente Ficha de Compromiso y Constancia de Matrícula debidamente firmadas.`,
    `CUARTA (REGLAMENTO INTERNO Y ASISTENCIA): Me comprometo a cumplir puntualmente con el horario del Turno ${record.turno} y las normas de convivencia, seguridad e higiene en los talleres y laboratorios del CETPRO "La Libertad" - Ayacucho.`,
  ];

  for (const texto of clausulas) {
    const splitText = doc.splitTextToSize(texto, pageWidth - 44);
    doc.text(splitText, 22, y);
    y += splitText.length * 4.7 + 4;
  }

  y += 3;
  doc.setFillColor(248, 252, 251);
  doc.setDrawColor(190, 201, 197);
  doc.roundedRect(20, y, pageWidth - 40, 24, 2, 2, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(0, 67, 59);
  doc.text('ESTADO ACTUAL DE LIQUIDACIÓN ECONÓMICA:', 24, y + 7);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(30, 41, 59);
  doc.text(
    `Costo del Módulo: S/ ${montoTotal.toFixed(2)}   |   Monto Abonado: S/ ${montoPagado.toFixed(2)}   |   Saldo Pendiente: S/ ${saldoPendiente.toFixed(2)}`,
    24,
    y + 14
  );
  doc.setFont('helvetica', 'bold');
  doc.text(
    `Estado de Matrícula: ${record.estadoMatricula || (plazo.estaVencida ? 'VENCIDA' : 'PENDIENTE DE ACEPTACIÓN')}   •   Estado de Pago: ${
      montoPagado >= 105 ? 'PAGADO (100%)' : montoPagado > 0 ? 'PAGO PARCIAL (50%)' : 'PENDIENTE DE PAGO EN SECRETARÍA'
    }`,
    24,
    y + 20
  );

  doc.setDrawColor(100, 116, 139);
  doc.setLineWidth(0.3);
  doc.roundedRect(pageWidth - 52, pageHeight - 64, 26, 32, 1, 1, 'D');
  doc.setFontSize(6.5);
  doc.setTextColor(100, 116, 139);
  doc.text('Índice Derecho', pageWidth - 39, pageHeight - 29, { align: 'center' });

  const sigY = pageHeight - 40;
  doc.line(25, sigY, 85, sigY);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(30, 41, 59);
  doc.text('FIRMA DEL ESTUDIANTE', 55, sigY + 5, { align: 'center' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.text(`${record.nombre}`, 55, sigY + 9.5, { align: 'center' });
  doc.text(`DNI: ${record.dni}`, 55, sigY + 13.5, { align: 'center' });

  doc.line(95, sigY, 148, sigY);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text('V°B° SECRETARÍA ACADÉMICA', 121.5, sigY + 5, { align: 'center' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.text('CETPRO "La Libertad" - Ayacucho', 121.5, sigY + 9.5, { align: 'center' });

  doc.setFontSize(7);
  doc.setTextColor(148, 163, 184);
  doc.text(
    `Ayacucho, ${new Date().toLocaleDateString('es-PE', { day: '2-digit', month: 'long', year: 'numeric' })} • Documento oficial de matrícula presencial`,
    pageWidth / 2,
    pageHeight - 16,
    { align: 'center' }
  );

  if (autoDownload) {
    doc.save(`Ficha_Compromiso_${record.id}_${record.dni}.pdf`);
  }

  return doc;
}

export function getNextCodigoMatricula(
  matriculas: MatriculaRecord[],
  periodoCodigo?: string
): string {
  const yearMatch = (periodoCodigo || '').match(/(\d{4})/);
  const year = yearMatch ? yearMatch[1] : '2026';
  let maxSeq = 0;
  matriculas.forEach((m) => {
    const code = m.id || m.codigoMatricula || '';
    const matchYear = code.match(/MAT-\d{4}-(\d+)/i);
    if (matchYear) {
      const num = parseInt(matchYear[1], 10);
      if (!isNaN(num) && num > maxSeq) maxSeq = num;
    } else {
      const matchLegacy = code.match(/MAT-(\d+)/i);
      if (matchLegacy) {
        const num = parseInt(matchLegacy[1], 10);
        if (!isNaN(num) && num > maxSeq) maxSeq = num;
      }
    }
  });
  return `MAT-${year}-${String(maxSeq + 1).padStart(4, '0')}`;
}

export function generateMatriculaPDF(record: MatriculaRecord, autoDownload: boolean = true): jsPDF {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const plazoInfo = obtenerInfoPlazoMatricula(record);

  const montoTotal = record.monto || record.montoTotalModulo || COSTO_MODULO;
  const mitadModulo = Number((montoTotal / 2).toFixed(2));
  const montoPagado =
    record.estado === 'PAGADO'
      ? montoTotal
      : typeof record.montoPagado === 'number'
      ? record.montoPagado
      : record.estado === 'PAGO PARCIAL'
      ? mitadModulo
      : 0;
  const porcentajePagado =
    montoPagado >= montoTotal ? 100 : montoPagado >= mitadModulo ? 50 : 0;
  const saldoPendiente = Number(Math.max(0, montoTotal - montoPagado).toFixed(2));
  const isPaid = porcentajePagado === 100;
  const isPartial = porcentajePagado === 50;
  const lastHistPago =
    record.pagosHistorial && record.pagosHistorial.length > 0
      ? record.pagosHistorial[record.pagosHistorial.length - 1]
      : undefined;
  const modalidadCaja =
    record.metodoPago ||
    lastHistPago?.metodoPago ||
    (montoPagado > 0 ? 'Efectivo en Caja Institucional' : 'Pendiente de pago en Caja');

  doc.setDrawColor(0, 67, 59);
  doc.setLineWidth(1.2);
  doc.rect(10, 10, pageWidth - 20, pageHeight - 20);
  doc.setLineWidth(0.3);
  doc.rect(12, 12, pageWidth - 24, pageHeight - 24);

  doc.setFillColor(0, 67, 59);
  doc.rect(12, 12, pageWidth - 24, 26, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text('REPÚBLICA DEL PERÚ • MINISTERIO DE EDUCACIÓN', pageWidth / 2, 19, { align: 'center' });

  doc.setFontSize(15);
  doc.text('CETPRO "LA LIBERTAD" - AYACUCHO', pageWidth / 2, 27, { align: 'center' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text(
    'R.D. N° 0124-ED • Sede Central: Jr. Alto Perú 285, Huamanga, Ayacucho',
    pageWidth / 2,
    34,
    { align: 'center' }
  );

  doc.setTextColor(0, 67, 59);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text('CONSTANCIA OFICIAL DE MATRÍCULA ACADÉMICA', pageWidth / 2, 48, { align: 'center' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(63, 73, 70);
  doc.text(
    `PERIODO LECTIVO ${record.periodo || '2026-I'} • EDUCACIÓN TÉCNICO PRODUCTIVA LICENCIADA`,
    pageWidth / 2,
    53,
    { align: 'center' }
  );

  doc.setFillColor(235, 253, 249);
  doc.setDrawColor(0, 67, 59);
  doc.setLineWidth(0.8);
  doc.roundedRect(20, 58, pageWidth - 40, 20, 3, 3, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(121, 89, 0);
  doc.text('CÓDIGO ÚNICO DE MATRÍCULA:', 26, 66);

  doc.setFontSize(16);
  doc.setTextColor(0, 67, 59);
  doc.text(record.id || record.codigoMatricula || 'MAT-2026-0000', 26, 74);

  if (isPaid) {
    doc.setFillColor(220, 252, 231);
    doc.setDrawColor(21, 128, 61);
    doc.roundedRect(pageWidth - 85, 62, 60, 12, 2, 2, 'FD');
    doc.setFontSize(9);
    doc.setTextColor(21, 128, 61);
    doc.text('ESTADO: PAGADO (100%)', pageWidth - 55, 69.5, { align: 'center' });
  } else if (isPartial) {
    doc.setFillColor(224, 242, 254);
    doc.setDrawColor(3, 105, 161);
    doc.roundedRect(pageWidth - 95, 62, 70, 12, 2, 2, 'FD');
    doc.setFontSize(8.5);
    doc.setTextColor(3, 105, 161);
    doc.text('ESTADO: PAGO PARCIAL (50%)', pageWidth - 60, 69.5, { align: 'center' });
  } else {
    doc.setFillColor(254, 249, 195);
    doc.setDrawColor(161, 98, 7);
    doc.roundedRect(pageWidth - 95, 62, 70, 12, 2, 2, 'FD');
    doc.setFontSize(8.5);
    doc.setTextColor(161, 98, 7);
    doc.text('ESTADO: PENDIENTE DE PAGO', pageWidth - 60, 69.5, { align: 'center' });
  }

  let yPos = 85;
  const rowHeight = 6.2;
  const leftCol = 22;
  const midCol = 105;

  doc.setFillColor(0, 67, 59);
  doc.rect(20, yPos, pageWidth - 40, 7, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(255, 255, 255);
  doc.text('1. DATOS GENERALES DEL ESTUDIANTE', 24, yPos + 5);

  yPos += 11;
  doc.setFontSize(8.5);
  doc.setTextColor(30, 41, 59);

  doc.setFont('helvetica', 'bold');
  doc.text('Apellidos y Nombres:', leftCol, yPos);
  doc.setFont('helvetica', 'normal');
  doc.text(
    record.nombre ||
      `${record.apellidoPaterno || ''} ${record.apellidoMaterno || ''} ${record.nombresCompletos || ''}`.trim(),
    leftCol + 35,
    yPos
  );

  yPos += rowHeight;
  doc.setFont('helvetica', 'bold');
  doc.text('DNI / Documento:', leftCol, yPos);
  doc.setFont('helvetica', 'normal');
  doc.text(record.dni, leftCol + 35, yPos);

  doc.setFont('helvetica', 'bold');
  doc.text('Teléfono / Celular:', midCol, yPos);
  doc.setFont('helvetica', 'normal');
  doc.text(record.telefono || 'No registrado', midCol + 32, yPos);

  yPos += rowHeight;
  doc.setFont('helvetica', 'bold');
  doc.text('Correo Electrónico:', leftCol, yPos);
  doc.setFont('helvetica', 'normal');
  doc.text(record.email || 'No registrado', leftCol + 35, yPos);

  doc.setFont('helvetica', 'bold');
  doc.text('Grado Instrucción:', midCol, yPos);
  doc.setFont('helvetica', 'normal');
  doc.text(record.gradoInstruccion || 'Secundaria Completa', midCol + 32, yPos);

  yPos += rowHeight;
  doc.setFont('helvetica', 'bold');
  doc.text('Dirección / Domicilio:', leftCol, yPos);
  doc.setFont('helvetica', 'normal');
  doc.text(record.domicilio || 'Jr. Huamanga s/n', leftCol + 35, yPos);

  doc.setFont('helvetica', 'bold');
  doc.text('Distrito / Provincia:', midCol, yPos);
  doc.setFont('helvetica', 'normal');
  doc.text(
    `${record.distrito || 'Huamanga'} - ${record.provincia || 'Huamanga'}`,
    midCol + 32,
    yPos
  );

  yPos += 9;

  doc.setFillColor(0, 67, 59);
  doc.rect(20, yPos, pageWidth - 40, 7, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(255, 255, 255);
  doc.text(
    `2. INFORMACIÓN DEL PROGRAMA, MÓDULO Y PLAZO (${plazoInfo.diasPlazo} DÍAS)`,
    24,
    yPos + 5
  );

  yPos += 11;
  doc.setFontSize(8.5);
  doc.setTextColor(30, 41, 59);

  doc.setFont('helvetica', 'bold');
  doc.text('Programa de Estudio:', leftCol, yPos);
  doc.setFont('helvetica', 'normal');
  doc.text(record.carrera, leftCol + 35, yPos);

  yPos += rowHeight;
  doc.setFont('helvetica', 'bold');
  doc.text('Módulo Formativo:', leftCol, yPos);
  doc.setTextColor(0, 67, 59);
  doc.text(record.modulo || 'Módulo 1', leftCol + 35, yPos);

  doc.setTextColor(30, 41, 59);
  doc.setFont('helvetica', 'bold');
  doc.text('Turno / Periodo:', midCol, yPos);
  doc.setFont('helvetica', 'normal');
  doc.text(
    `${record.turno === 'Tarde' ? 'Tarde' : 'Mañana'} (${record.periodo || '2026-I'})`,
    midCol + 32,
    yPos
  );

  yPos += rowHeight;
  doc.setFont('helvetica', 'bold');
  doc.text('Fecha de Registro:', leftCol, yPos);
  doc.setFont('helvetica', 'normal');
  doc.text(plazoInfo.fechaHoraInicio, leftCol + 35, yPos);

  doc.setFont('helvetica', 'bold');
  doc.text(`Fecha Límite (${plazoInfo.diasPlazo} días):`, midCol, yPos);
  doc.setTextColor(180, 83, 9);
  doc.text(plazoInfo.fechaLimiteMatricula, midCol + 36, yPos);

  yPos += 9;

  doc.setFillColor(0, 67, 59);
  doc.rect(20, yPos, pageWidth - 40, 7, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(255, 255, 255);
  doc.text('3. DETALLE ECONÓMICO DEL MÓDULO (TESORERÍA CETPRO)', 24, yPos + 5);

  yPos += 11;
  doc.setFontSize(8.5);
  doc.setTextColor(30, 41, 59);

  doc.setFont('helvetica', 'bold');
  doc.text('Precio del Módulo:', leftCol, yPos);
  doc.setFont('helvetica', 'normal');
  doc.text(`S/ ${montoTotal.toFixed(2)}`, leftCol + 35, yPos);

  doc.setFont('helvetica', 'bold');
  doc.text('Monto Pagado:', midCol, yPos);
  doc.setFont('helvetica', 'normal');
  doc.text(`S/ ${montoPagado.toFixed(2)} (${porcentajePagado}%)`, midCol + 32, yPos);

  yPos += rowHeight;
  doc.setFont('helvetica', 'bold');
  doc.text('Saldo Pendiente:', leftCol, yPos);
  doc.setFont('helvetica', 'normal');
  doc.text(`S/ ${saldoPendiente.toFixed(2)}`, leftCol + 35, yPos);

  doc.setFont('helvetica', 'bold');
  doc.text('Estado del Pago:', midCol, yPos);
  doc.setTextColor(
    isPaid ? 21 : isPartial ? 3 : 161,
    isPaid ? 128 : isPartial ? 105 : 98,
    isPaid ? 61 : isPartial ? 161 : 7
  );
  doc.text(isPaid ? 'Pagado' : isPartial ? 'Pago parcial (50%)' : 'Pendiente', midCol + 32, yPos);

  yPos += rowHeight;
  doc.setTextColor(30, 41, 59);
  doc.setFont('helvetica', 'bold');
  doc.text('Modalidad de Caja:', leftCol, yPos);
  doc.setFont('helvetica', 'normal');
  doc.text(modalidadCaja, leftCol + 35, yPos);

  yPos += 9;

  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.4);
  doc.roundedRect(20, yPos, pageWidth - 40, 22, 2, 2, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(0, 67, 59);
  doc.text('INFORMACIÓN IMPORTANTE PARA EL ESTUDIANTE:', 24, yPos + 6);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(51, 65, 85);
  doc.text(
    `1. El estudiante dispone de un plazo máximo de ${plazoInfo.diasPlazo} días calendario para formalizar el pago en caja.`,
    24,
    yPos + 11
  );
  doc.text(
    `2. El costo total por módulo formativo es de S/ ${montoTotal.toFixed(2)} (Pago Parcial del 50%: S/ ${mitadModulo.toFixed(2)}).`,
    24,
    yPos + 15
  );
  doc.text(
    '3. Sede de atención presencial: Jr. Alto Perú 285, Huamanga, Ayacucho (Turnos Mañana y Tarde).',
    24,
    yPos + 19
  );

  yPos = pageHeight - 42;
  doc.setDrawColor(100, 116, 139);
  doc.setLineWidth(0.4);

  doc.line(30, yPos, 85, yPos);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(71, 85, 105);
  doc.text('Firma del Estudiante', 57.5, yPos + 4, { align: 'center' });
  doc.text(`DNI: ${record.dni}`, 57.5, yPos + 8, { align: 'center' });

  doc.line(pageWidth - 85, yPos, pageWidth - 30, yPos);
  doc.text('Secretaría Académica / Dirección', pageWidth - 57.5, yPos + 4, { align: 'center' });
  doc.text('CETPRO La Libertad - Ayacucho', pageWidth - 57.5, yPos + 8, { align: 'center' });

  doc.setFontSize(7);
  doc.setTextColor(148, 163, 184);
  const now = new Date().toLocaleString('es-PE');
  doc.text(
    `Documento generado oficialmente el ${now} • Sistema Académico CETPRO La Libertad`,
    pageWidth / 2,
    pageHeight - 14,
    { align: 'center' }
  );

  if (autoDownload) {
    doc.save(`Constancia_Matricula_${record.id || 'MAT'}_${record.dni}.pdf`);
  }

  return doc;
}

@Component({
  selector: 'app-codigo-matricula',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './codigo-matricula.html',
  styleUrl: './codigo-matricula.css',
})
export class CodigoMatriculaComponent implements OnInit {
  private readonly router = inject(Router);
  readonly matriculaService = inject(MatriculaService);

  readonly logo = INSTITUTIONAL_LOGO;

  get costoModulo(): number {
    return (
      this.submittedRecord()?.monto ||
      this.matriculaService.costoModuloActual() ||
      COSTO_MODULO
    );
  }

  get pagoParcial50(): number {
    return Number((this.costoModulo / 2).toFixed(2));
  }

  get plazoDias(): number {
    return this.matriculaService.plazoDiasActual() || PLAZO_DIAS_MATRICULA;
  }

  get periodoFechasLabel(): string {
    const per = this.matriculaService.periodoActivo();
    if (!per) return '';
    return `${per.fechaInicio} al ${per.fechaCierre}`;
  }

  readonly submittedRecord = computed(() => this.matriculaService.submittedMatriculaRecord());

  ngOnInit(): void {
    if (!this.submittedRecord()) {
      this.router.navigate(['/matricula']);
    }
  }

  navigateTo(path: string): void {
    this.router.navigate([path]);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  handleDownloadPDF(): void {
    const rec = this.submittedRecord();
    if (rec) {
      generateMatriculaPDF(rec, true);
    }
  }

  nuevaMatricula(): void {
    this.matriculaService.resetDraftMatriculaForm();
    this.router.navigate(['/matricula']);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }
}
