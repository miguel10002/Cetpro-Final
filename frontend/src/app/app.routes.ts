import { Routes } from '@angular/router';
import { InicioComponent } from './pages/inicio/inicio';
import { NosotrosComponent } from './pages/nosotros/nosotros';
import { CarrerasComponent } from './pages/carreras/carreras';
import { GaleriaComponent } from './pages/galeria/galeria';
import { MatriculaComponent } from './pages/matricula/matricula';
import { CarreraTurnoComponent } from './pages/matricula/carrera-turno/carrera-turno';
import { CodigoMatriculaComponent } from './pages/matricula/codigo-matricula/codigo-matricula';
import { PrematriculaComponent } from './pages/prematricula/prematricula';
import { IniciarsesionComponent } from './pages/iniciarsesion/iniciarsesion';
import { DashboardSecretariadoComponent } from './pages/iniciarsesion/dashboard-secretariado/dashboard-secretariado';
import { MatriculasComponent } from './pages/iniciarsesion/dashboard-secretariado/matriculas/matriculas';
import { MatriculasPagadasComponent } from './pages/iniciarsesion/dashboard-secretariado/matriculas-pagadas/matriculas-pagadas';
import { EstudiantesActivosComponent } from './pages/iniciarsesion/dashboard-secretariado/estudiantes-activos/estudiantes-activos';
import { RetiradosEliminadosComponent } from './pages/iniciarsesion/dashboard-secretariado/retirados-eliminados/retirados-eliminados';
import { PrematriculasComponent } from './pages/iniciarsesion/dashboard-secretariado/prematriculas/prematriculas';
import { ReportesComponent } from './pages/iniciarsesion/dashboard-secretariado/reportes/reportes';
import { DashboardDirectivoComponent } from './pages/iniciarsesion/dashboard-directivo/dashboard-directivo';

import { SistemasElectronicosComponent } from './pages/carreras/especialidades/sistemas-electronicos/sistemas-electronicos';
import { PlataformasTiComponent } from './pages/carreras/especialidades/plataformas-ti/plataformas-ti';
import { PeluqueriaBarberiaComponent } from './pages/carreras/especialidades/peluqueria-barberia/peluqueria-barberia';
import { CuidadosNinoAdultoComponent } from './pages/carreras/especialidades/cuidados-nino-adulto/cuidados-nino-adulto';
import { CocinaGastronomiaComponent } from './pages/carreras/especialidades/cocina-gastronomia/cocina-gastronomia';
import { ConfeccionTextilComponent } from './pages/carreras/especialidades/confeccion-textil/confeccion-textil';
import { EstilismoComponent } from './pages/carreras/especialidades/estilismo/estilismo';
import { PanaderiaPasteleriaComponent } from './pages/carreras/especialidades/panaderia-pasteleria/panaderia-pasteleria';
import { PasteleriaFinaComponent } from './pages/carreras/especialidades/pasteleria-fina/pasteleria-fina';
import { AuxiliarAdministrativoComponent } from './pages/carreras/especialidades/auxiliar-administrativo/auxiliar-administrativo';

export const routes: Routes = [
  { path: '', redirectTo: 'inicio', pathMatch: 'full' },
  { path: 'inicio', component: InicioComponent },
  { path: 'nosotros', component: NosotrosComponent },
  { path: 'carreras', component: CarrerasComponent },

  // Las 10 especialidades oficiales identificadas con su propio nombre
  { path: 'carreras/especialidades/sistemas-electronicos', component: SistemasElectronicosComponent },
  { path: 'carreras/especialidades/plataformas-ti', component: PlataformasTiComponent },
  { path: 'carreras/especialidades/peluqueria-barberia', component: PeluqueriaBarberiaComponent },
  { path: 'carreras/especialidades/cuidados-nino-adulto', component: CuidadosNinoAdultoComponent },
  { path: 'carreras/especialidades/cocina-gastronomia', component: CocinaGastronomiaComponent },
  { path: 'carreras/especialidades/confeccion-textil', component: ConfeccionTextilComponent },
  { path: 'carreras/especialidades/estilismo', component: EstilismoComponent },
  { path: 'carreras/especialidades/panaderia-pasteleria', component: PanaderiaPasteleriaComponent },
  { path: 'carreras/especialidades/pasteleria-fina', component: PasteleriaFinaComponent },
  { path: 'carreras/especialidades/auxiliar-administrativo', component: AuxiliarAdministrativoComponent },

  // Alias compatibles con rutas anteriores (carrera-1 a carrera-10)
  { path: 'carreras/especialidades/carrera-1', redirectTo: 'carreras/especialidades/sistemas-electronicos', pathMatch: 'full' },
  { path: 'carreras/especialidades/carrera-2', redirectTo: 'carreras/especialidades/plataformas-ti', pathMatch: 'full' },
  { path: 'carreras/especialidades/carrera-3', redirectTo: 'carreras/especialidades/peluqueria-barberia', pathMatch: 'full' },
  { path: 'carreras/especialidades/carrera-4', redirectTo: 'carreras/especialidades/cuidados-nino-adulto', pathMatch: 'full' },
  { path: 'carreras/especialidades/carrera-5', redirectTo: 'carreras/especialidades/cocina-gastronomia', pathMatch: 'full' },
  { path: 'carreras/especialidades/carrera-6', redirectTo: 'carreras/especialidades/confeccion-textil', pathMatch: 'full' },
  { path: 'carreras/especialidades/carrera-7', redirectTo: 'carreras/especialidades/estilismo', pathMatch: 'full' },
  { path: 'carreras/especialidades/carrera-8', redirectTo: 'carreras/especialidades/panaderia-pasteleria', pathMatch: 'full' },
  { path: 'carreras/especialidades/carrera-9', redirectTo: 'carreras/especialidades/pasteleria-fina', pathMatch: 'full' },
  { path: 'carreras/especialidades/carrera-10', redirectTo: 'carreras/especialidades/auxiliar-administrativo', pathMatch: 'full' },

  { path: 'carreras/carrera-1', redirectTo: 'carreras/especialidades/sistemas-electronicos', pathMatch: 'full' },
  { path: 'carreras/carrera-2', redirectTo: 'carreras/especialidades/plataformas-ti', pathMatch: 'full' },
  { path: 'carreras/carrera-3', redirectTo: 'carreras/especialidades/peluqueria-barberia', pathMatch: 'full' },
  { path: 'carreras/carrera-4', redirectTo: 'carreras/especialidades/cuidados-nino-adulto', pathMatch: 'full' },
  { path: 'carreras/carrera-5', redirectTo: 'carreras/especialidades/cocina-gastronomia', pathMatch: 'full' },
  { path: 'carreras/carrera-6', redirectTo: 'carreras/especialidades/confeccion-textil', pathMatch: 'full' },
  { path: 'carreras/carrera-7', redirectTo: 'carreras/especialidades/estilismo', pathMatch: 'full' },
  { path: 'carreras/carrera-8', redirectTo: 'carreras/especialidades/panaderia-pasteleria', pathMatch: 'full' },
  { path: 'carreras/carrera-9', redirectTo: 'carreras/especialidades/pasteleria-fina', pathMatch: 'full' },
  { path: 'carreras/carrera-10', redirectTo: 'carreras/especialidades/auxiliar-administrativo', pathMatch: 'full' },

  { path: 'galeria', component: GaleriaComponent },
  { path: 'matricula', component: MatriculaComponent },
  { path: 'matricula/carrera-turno', component: CarreraTurnoComponent },
  { path: 'matricula/codigo-matricula', component: CodigoMatriculaComponent },
  { path: 'prematricula', component: PrematriculaComponent },
  { path: 'iniciarsesion', component: IniciarsesionComponent },

  // 1. Panel Secretariado y Sistema de Matrículas (6 componentes)
  {
    path: 'iniciarsesion/dashboard-secretariado',
    component: DashboardSecretariadoComponent,
    children: [
      { path: '', redirectTo: 'matriculas', pathMatch: 'full' },
      { path: 'matriculas', component: MatriculasComponent },
      { path: 'matriculas-pagadas', component: MatriculasPagadasComponent },
      { path: 'estudiantes-activos', component: EstudiantesActivosComponent },
      { path: 'retirados-eliminados', component: RetiradosEliminadosComponent },
      { path: 'prematriculas', component: PrematriculasComponent },
      { path: 'reportes', component: ReportesComponent },
    ],
  },

  // 2. Panel Directivo
  {
    path: 'iniciarsesion/dashboard-directivo',
    component: DashboardDirectivoComponent,
  },

  // Alias de compatibilidad hacia las nuevas rutas
  {
    path: 'iniciarsesion/dashboard',
    redirectTo: 'iniciarsesion/dashboard-secretariado/matriculas',
    pathMatch: 'full',
  },
  {
    path: 'iniciarsesion/dashboard/configuracion',
    redirectTo: 'iniciarsesion/dashboard-directivo',
    pathMatch: 'full',
  },
  {
    path: 'iniciarsesion/dashboard-directivo/configuraciones',
    redirectTo: 'iniciarsesion/dashboard-directivo',
    pathMatch: 'full',
  },
  {
    path: 'iniciarsesion/dashboard/:tab',
    redirectTo: 'iniciarsesion/dashboard-secretariado/:tab',
    pathMatch: 'full',
  },

  { path: '**', redirectTo: 'inicio' },
];
