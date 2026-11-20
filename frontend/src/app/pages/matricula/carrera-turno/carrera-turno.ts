import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';

import { Career } from '../../carreras/carreras';
import { INSTITUTIONAL_LOGO } from '../../../components/header/header';
import { calcularPlazoCincoDias } from '../../iniciarsesion/dashboard-directivo/periodos-matricula/periodos-matricula';
import { getNextCodigoMatricula } from '../codigo-matricula/codigo-matricula';
import {
  crearRegistroNuevaMatricula,
  validarDocumentoUnico,
} from '../../iniciarsesion/dashboard-secretariado/matriculas/matriculas';
import { MatriculaService } from '../../iniciarsesion/dashboard-secretariado/dashboard-secretariado';

@Component({
  selector: 'app-carrera-turno',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './carrera-turno.html',
  styleUrl: './carrera-turno.css',
})
export class CarreraTurnoComponent implements OnInit {
  private readonly router = inject(Router);
  readonly matriculaService = inject(MatriculaService);

  readonly logo = INSTITUTIONAL_LOGO;
  readonly errorMsg = signal<string | null>(null);

  get careers(): Career[] {
    return this.matriculaService.activeCareersConfig();
  }

  get costoModulo(): number {
    return this.matriculaService.getCostoForCareerAndModulo(
      this.formData.carrera,
      this.formData.moduloNumero || 1
    );
  }

  get pagoParcial50(): number {
    return Number((this.costoModulo / 2).toFixed(2));
  }

  get plazoDias(): number {
    return this.matriculaService.plazoDiasActual();
  }

  get inicioProceso() {
    return calcularPlazoCincoDias(undefined, this.plazoDias);
  }

  get modulosList() {
    const mods = this.matriculaService.getModulosByCareerName(this.formData.carrera);
    if (mods && mods.length > 0) {
      return mods.map((m) => ({
        num: m.numero,
        label: `Módulo ${m.numero}`,
        sub: m.numero === 1 ? 'Inicio regular' : `Requiere Mód. ${m.numero - 1}`,
      }));
    }
    return [
      { num: 1, label: 'Módulo 1', sub: 'Inicio regular' },
      { num: 2, label: 'Módulo 2', sub: 'Requiere Mód. 1' },
      { num: 3, label: 'Módulo 3', sub: 'Requiere Mód. 2' },
      { num: 4, label: 'Módulo 4', sub: 'Requiere Mód. 3' },
    ];
  }

  get turnosConfigList() {
    return this.matriculaService.activeTurnosConfig();
  }

  get turnosList(): string[] {
    return this.turnosConfigList.map((t) => t.nombre);
  }

  get formData() {
    return this.matriculaService.draftMatriculaForm;
  }

  ngOnInit(): void {
    if (!this.formData.dni || !this.formData.nombres || !this.formData.apellidoPaterno) {
      this.router.navigate(['/matricula']);
      return;
    }

    const preselected = this.matriculaService.selectedCareerParam();
    if (preselected) {
      const found = this.careers.find(
        (c) => c.nombre === preselected || c.id === preselected || c.routeSlug === preselected
      );
      if (found) {
        this.formData.carrera = found.nombre;
      }
    }
  }

  navigateTo(path: string): void {
    this.router.navigate([path]);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  volverAPaso1(): void {
    this.router.navigate(['/matricula']);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 150, behavior: 'smooth' });
    }
  }

  selectModuloCard(item: { num: number; label: string }): void {
    if (item.num === 1) {
      this.formData.modulo = item.label;
      this.formData.moduloNumero = item.num;
      this.errorMsg.set(null);
    } else {
      this.errorMsg.set(
        `Para cursar el ${item.label} debes haber aprobado los módulos previos. Si ya tienes matrícula anterior, utiliza la opción PREMATRÍCULA.`
      );
    }
  }

  handleFinalSubmit(): void {
    this.errorMsg.set(null);

    if (!this.formData.carrera || !this.formData.turno) {
      this.errorMsg.set('Por favor selecciona la carrera y un turno válido.');
      return;
    }
    if (!this.formData.aceptaTerminos) {
      this.errorMsg.set('Debes aceptar los términos y condiciones de matrícula.');
      return;
    }

    const allMatriculas = this.matriculaService.matriculas();
    const docCheck = validarDocumentoUnico(this.formData.dni, allMatriculas);
    if (!docCheck.valido) {
      this.router.navigate(['/matricula']);
      return;
    }

    const currentCosto = this.costoModulo;
    const currentPeriodo = this.matriculaService.periodoActivo()?.codigo || '2026-I';
    const generatedCode = getNextCodigoMatricula(allMatriculas, currentPeriodo);
    const plazo = calcularPlazoCincoDias(this.inicioProceso.fechaHoraInicio, this.plazoDias);

    const newRecord = crearRegistroNuevaMatricula(
      this.formData,
      generatedCode,
      currentCosto,
      currentPeriodo,
      plazo
    );

    this.matriculaService.addMatricula(newRecord);
    this.matriculaService.submittedMatriculaRecord.set(newRecord);
    this.router.navigate(['/matricula/codigo-matricula']);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 100, behavior: 'smooth' });
    }
  }
}
