import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';

import { Career, OFFICIAL_CAREERS } from '../carreras/carreras.data';
import { INSTITUTIONAL_LOGO } from '../../components/header/header';
import {
  MatriculaRecord,
  validarDocumentoUnico,
} from '../iniciarsesion/dashboard-secretariado/matriculas/matriculas';
import { MatriculaService } from '../../services/matricula.service';

export { validarDocumentoUnico };

export function createDefaultDraftMatriculaForm() {
  return {
    tipoDoc: 'DNI',
    dni: '',
    apellidoPaterno: '',
    apellidoMaterno: '',
    nombres: '',
    fechaNacimiento: '',
    edad: '',
    sexo: 'Masculino',
    estadoCivil: 'Soltero(a)',
    telefono: '',
    email: '',
    domicilio: '',
    provincia: '',
    distrito: '',
    region: 'Ayacucho',
    gradoInstruccion: 'Secundaria Completa',
    carrera: OFFICIAL_CAREERS[1].nombre,
    modulo: 'Módulo 1',
    moduloNumero: 1,
    turno: 'Mañana' as 'Mañana' | 'Tarde',
    aceptaTerminos: true,
  };
}

@Component({
  selector: 'app-matricula',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './matricula.html',
  styleUrl: './matricula.css',
})
export class MatriculaComponent implements OnInit {
  private readonly router = inject(Router);
  private readonly matriculaService = inject(MatriculaService);

  readonly logo = INSTITUTIONAL_LOGO;
  get careers(): Career[] {
    return this.matriculaService.activeCareersConfig();
  }
  readonly docError = signal<string | null>(null);
  readonly telefonoError = signal<string | null>(null);

  get formData() {
    return this.matriculaService.draftMatriculaForm;
  }

  ngOnInit(): void {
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

  onTipoDocChange(val: string): void {
    this.docError.set(null);
    this.formData.tipoDoc = val;
    if (val === 'DNI') {
      this.formData.dni = this.formData.dni.replace(/\D/g, '').slice(0, 8);
    }
  }

  onDniChange(raw: string): void {
    const clean =
      this.formData.tipoDoc === 'DNI'
        ? raw.replace(/\D/g, '').slice(0, 8)
        : raw.replace(/[^a-zA-Z0-9-]/g, '').slice(0, 15);
    this.docError.set(null);
    this.formData.dni = clean;
  }

  onTelefonoInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    const clean = input.value.replace(/\D/g, '').slice(0, 9);
    input.value = clean;
    this.formData.telefono = clean;
    this.telefonoError.set(null);
  }

  onTelefonoChange(raw: string): void {
    const clean = (raw || '').replace(/\D/g, '').slice(0, 9);
    this.formData.telefono = clean;
    this.telefonoError.set(null);
  }

  onDateInputLimitYear(event: Event): void {
    const input = event.target as HTMLInputElement;
    const val = input.value;
    if (!val) return;
    const parts = val.split('-');
    if (parts[0] && parts[0].length > 4) {
      parts[0] = parts[0].slice(0, 4);
      const fixed = parts.join('-');
      input.value = fixed;
      this.handleDateChange(fixed);
    }
  }

  handleDateChange(dateVal: string): void {
    if (dateVal) {
      const parts = dateVal.split('-');
      if (parts[0] && parts[0].length > 4) {
        parts[0] = parts[0].slice(0, 4);
        dateVal = parts.join('-');
      }
    }
    let calculatedAge = '';
    if (dateVal) {
      const birth = new Date(dateVal);
      const today = new Date();
      let age = today.getFullYear() - birth.getFullYear();
      const m = today.getMonth() - birth.getMonth();
      if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) {
        age--;
      }
      calculatedAge = age > 0 && age < 120 ? String(age) : '';
    }
    this.formData.fechaNacimiento = dateVal;
    this.formData.edad = calculatedAge;
  }

  handleStep1Submit(): void {
    this.docError.set(null);
    this.telefonoError.set(null);

    if (
      !this.formData.dni ||
      (this.formData.tipoDoc === 'DNI'
        ? this.formData.dni.length !== 8
        : this.formData.dni.length < 4)
    ) {
      this.docError.set(
        this.formData.tipoDoc === 'DNI'
          ? 'Por favor ingresa un número de DNI válido (8 dígitos).'
          : `Por favor ingresa un número de ${this.formData.tipoDoc} válido (mínimo 4 caracteres).`
      );
      return;
    }

    const docCheck = validarDocumentoUnico(
      this.formData.dni,
      this.matriculaService.matriculas()
    );
    if (!docCheck.valido) {
      this.docError.set(
        'Este número de documento ya se encuentra registrado en el sistema y no puede utilizarse nuevamente para realizar otra matrícula.'
      );
      return;
    }

    if (!this.formData.apellidoPaterno || !this.formData.nombres) {
      return;
    }

    if (!this.formData.telefono || this.formData.telefono.replace(/\D/g, '').length !== 9) {
      this.telefonoError.set(
        'El campo Teléfono / Celular WhatsApp debe contener únicamente 9 números.'
      );
      return;
    }

    this.router.navigate(['/matricula/carrera-turno']);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 150, behavior: 'smooth' });
    }
  }
}
