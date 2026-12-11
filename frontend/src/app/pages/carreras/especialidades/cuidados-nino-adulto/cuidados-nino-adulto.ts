import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { INSTITUTIONAL_LOGO } from '../../../../components/header/header';
import { VideoCardComponent } from '../../../../components/video-card/video-card';
import { getVideoForCareer } from '../../../../data/videos.data';
import { ImagenesService } from '../../../../services/imagenes.service';
import { MatriculaService } from '../../../../services/matricula.service';
import { type Career, CAREER_CUIDADOS_NINO_ADULTO } from '../../carreras.data';

export { CAREER_CUIDADOS_NINO_ADULTO };

@Component({
  selector: 'app-cuidados-nino-adulto',
  standalone: true,
  imports: [CommonModule, VideoCardComponent],
  templateUrl: './cuidados-nino-adulto.html',
  styleUrl: './cuidados-nino-adulto.css',
})
export class CuidadosNinoAdultoComponent {
  private readonly router = inject(Router);
  private readonly matriculaService = inject(MatriculaService);
  readonly imagenes = inject(ImagenesService);
  readonly logo = INSTITUTIONAL_LOGO;
  readonly career: Career = CAREER_CUIDADOS_NINO_ADULTO;
  readonly workshopVideo = getVideoForCareer(this.career.id);

  enroll(): void {
    this.matriculaService.selectedCareerParam.set(this.career.nombre);
    this.router.navigate(['/matricula']);
  }

  backToCatalog(): void {
    this.router.navigate(['/carreras']);
  }
}
