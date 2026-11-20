import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { INSTITUTIONAL_LOGO } from '../../components/header/header';
import {
  COSTO_MODULO,
  PAGO_PARCIAL_50,
  PLAZO_DIAS_MATRICULA,
} from '../iniciarsesion/dashboard-directivo/costos-matricula/costos-matricula';
import {
  calcularPlazoCincoDias,
  obtenerInfoPlazoMatricula,
} from '../iniciarsesion/dashboard-directivo/periodos-matricula/periodos-matricula';
import {
  getNextCodigoMatricula,
  generateMatriculaPDF,
} from '../matricula/codigo-matricula/codigo-matricula';
import {
  MatriculaRecord,
  normalizarTurno,
} from '../iniciarsesion/dashboard-secretariado/matriculas/matriculas';
import {
  StudentPrematriculaProfile,
  MotivoBloqueoPrematricula,
  PrematriculaValidationResult,
  StudentInfo,
  esMatriculaAceptada,
  esMatriculaPendiente,
  getHistorialByDni,
  validarAccesoPrematricula,
  validarCreacionPrematricula,
} from '../iniciarsesion/dashboard-secretariado/prematriculas/prematriculas';
import { MatriculaService } from '../../services/matricula.service';

export {
  type StudentPrematriculaProfile,
  type MotivoBloqueoPrematricula,
  type PrematriculaValidationResult,
  type StudentInfo,
  esMatriculaAceptada,
  esMatriculaPendiente,
  getHistorialByDni,
  validarAccesoPrematricula,
  validarCreacionPrematricula,
};

@Component({
  selector: 'app-prematricula',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './prematricula.html',
  styleUrl: './prematricula.css',
})
export class PrematriculaComponent {
  private readonly router = inject(Router);
  private readonly matriculaService = inject(MatriculaService);

  readonly logo = INSTITUTIONAL_LOGO;

  get costoModulo(): number {
    return this.matriculaService.costoModuloActual();
  }

  get pagoParcial50(): number {
    return this.matriculaService.pagoParcialActual();
  }

  get plazoDias(): number {
    return this.matriculaService.plazoDiasActual();
  }

  readonly searchDni = signal<string>('');
  readonly searched = signal<boolean>(false);
  readonly loading = signal<boolean>(false);

  readonly validationResult = signal<PrematriculaValidationResult | null>(null);
  readonly studentInfo = signal<StudentPrematriculaProfile | null>(null);

  readonly selectedTurno = signal<string>('Mañana');
  readonly selectedModuloNum = signal<number | null>(null);
  readonly aceptaTerminos = signal<boolean>(true);
  readonly submittedRecord = signal<MatriculaRecord | null>(null);

  readonly modulosNums = [1, 2, 3, 4];

  get turnosList(): string[] {
    return this.matriculaService.activeTurnosConfig().map((t) => t.nombre);
  }

  onSearchDniChange(val: string): void {
    this.searchDni.set(val.replace(/[^a-zA-Z0-9-]/g, ''));
  }

  getPlazoInfo(m: MatriculaRecord) {
    return obtenerInfoPlazoMatricula(m);
  }

  handleSearch(dniToSearch?: string): void {
    this.submittedRecord.set(null);

    const cleanDni = (dniToSearch ?? this.searchDni()).trim();
    if (dniToSearch) {
      this.searchDni.set(cleanDni);
    }

    if (!cleanDni || cleanDni.length < 5) {
      this.validationResult.set({
        autorizado: false,
        bloqueado: true,
        motivoBloqueo: 'ERROR_DATOS',
        mensajeError: 'Por favor ingresa un número de DNI o Cédula válido.',
        historialCompleto: [],
      });
      this.studentInfo.set(null);
      this.searched.set(true);
      return;
    }

    this.loading.set(true);
    const localCheck = validarAccesoPrematricula(cleanDni, this.matriculaService.matriculas());

    this.validationResult.set(localCheck);
    this.searched.set(true);

    if (localCheck.autorizado && localCheck.estudiante) {
      this.studentInfo.set(localCheck.estudiante);
      if (localCheck.estudiante.datosPersonales?.turno) {
        this.selectedTurno.set(normalizarTurno(localCheck.estudiante.datosPersonales.turno));
      }
      this.selectedModuloNum.set(localCheck.estudiante.siguienteModuloPermitido);
    } else {
      this.studentInfo.set(null);
      this.selectedModuloNum.set(null);
    }
    this.loading.set(false);
  }

  handleConfirmPrematricula(): void {
    const info = this.studentInfo();
    const modNum = this.selectedModuloNum();

    if (!info || !modNum) {
      alert('Debes seleccionar el siguiente módulo formativo permitido.');
      return;
    }

    const matriculas = this.matriculaService.matriculas();
    const check = validarCreacionPrematricula({
      dni: info.dni,
      moduloSolicitado: modNum,
      matriculas,
    });

    if (!check.valido || !check.estudiante) {
      alert(`Operación bloqueada por seguridad académica:\n${check.error}`);
      return;
    }

    const currentCosto = this.matriculaService.getCostoForCareerAndModulo(
      info.carrera,
      modNum
    );
    const currentPeriodo = this.matriculaService.periodoActivo()?.codigo || '2026-I';
    const yearMatch = currentPeriodo.match(/(\d{4})/);
    const periodYear = yearMatch ? yearMatch[1] : '2026';
    const newCode = getNextCodigoMatricula(matriculas, currentPeriodo);
    const modLabel = `Módulo ${modNum}`;
    const plazo = calcularPlazoCincoDias(undefined, this.plazoDias);
    const seqNum = newCode.replace(/\D/g, '').slice(-4).padStart(4, '0');

    const newRecord: MatriculaRecord = {
      id: newCode,
      codigoMatricula: newCode,
      nombre: info.nombreCompleto,
      dni: info.dni,
      telefono: info.telefono,
      email: info.email,
      carrera: info.carrera,
      modulo: modLabel,
      moduloNumero: modNum,
      turno: normalizarTurno(this.selectedTurno()),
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
      esPrematricula: true,
      tipoDocumento: info.datosPersonales?.tipoDocumento || 'DNI',
      apellidoPaterno: info.apellidoPaterno,
      apellidoMaterno: info.apellidoMaterno,
      nombresCompletos: info.nombres,
      edad: info.datosPersonales?.edad,
      sexo: info.datosPersonales?.sexo,
      fechaNacimiento: info.datosPersonales?.fechaNacimiento,
      estadoCivil: info.datosPersonales?.estadoCivil,
      domicilio: info.datosPersonales?.domicilio,
      distrito: info.datosPersonales?.distrito,
      provincia: info.datosPersonales?.provincia,
      region: info.datosPersonales?.region,
      gradoInstruccion: info.datosPersonales?.gradoInstruccion,
      periodo: currentPeriodo,
    };

    this.matriculaService.addMatricula(newRecord);
    this.submittedRecord.set(newRecord);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 120, behavior: 'smooth' });
    }
  }

  handleDownloadPDF(): void {
    const rec = this.submittedRecord();
    if (rec) {
      generateMatriculaPDF(rec, true);
    }
  }

  resetAll(): void {
    this.searchDni.set('');
    this.searched.set(false);
    this.validationResult.set(null);
    this.studentInfo.set(null);
    this.submittedRecord.set(null);
    this.selectedModuloNum.set(null);
  }
}
