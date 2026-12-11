import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { INSTITUTIONAL_LOGO } from '../../../../components/header/header';
import { VideoCardComponent } from '../../../../components/video-card/video-card';
import { getVideoForCareer } from '../../../../data/videos.data';
import { ImagenesService } from '../../../../services/imagenes.service';
import { MatriculaService } from '../../../../services/matricula.service';
import { type Career, CAREER_PANADERIA_PASTELERIA } from '../../carreras.data';

export { CAREER_PANADERIA_PASTELERIA };

@Component({
  selector: 'app-panaderia-pasteleria',
  standalone: true,
  imports: [CommonModule, VideoCardComponent],
  templateUrl: './panaderia-pasteleria.html',
  styleUrl: './panaderia-pasteleria.css',
})
export class PanaderiaPasteleriaComponent {
  private readonly router = inject(Router);
  private readonly matriculaService = inject(MatriculaService);
  readonly imagenes = inject(ImagenesService);
  readonly logo = INSTITUTIONAL_LOGO;
  readonly career: Career = CAREER_PANADERIA_PASTELERIA;
  readonly workshopVideo = getVideoForCareer(this.career.id);

  enroll(): void {
    this.matriculaService.selectedCareerParam.set(this.career.nombre);
    this.router.navigate(['/matricula']);
  }

  backToCatalog(): void {
    this.router.navigate(['/carreras']);
  }
}
