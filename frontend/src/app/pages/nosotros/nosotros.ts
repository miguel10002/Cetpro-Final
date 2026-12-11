import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  OnDestroy,
  computed,
  inject,
  signal,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { INSTITUTIONAL_LOGO } from '../../components/header/header';
import { ImagenesService } from '../../services/imagenes.service';
import { DIRECTOR_DATA, DOCENTES_LIST, SECRETARIADO_LIST } from './team.data';

@Component({
  selector: 'app-nosotros',
  imports: [CommonModule],
  templateUrl: './nosotros.html',
  styleUrl: './nosotros.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NosotrosComponent implements AfterViewInit, OnDestroy {
  private readonly hostRef = inject(ElementRef<HTMLElement>);

  readonly logo = INSTITUTIONAL_LOGO;
  private readonly imagenes = inject(ImagenesService);
  readonly director = computed(() => this.conFoto(DIRECTOR_DATA));
  readonly secretariado = computed(() => SECRETARIADO_LIST.map((persona) => this.conFoto(persona)));
  readonly docentes = computed(() => DOCENTES_LIST.map((persona) => this.conFoto(persona)));

  private conFoto<T extends typeof DIRECTOR_DATA>(persona: T): T {
    const fotoUrl = this.imagenes.url('nosotros', persona.id, persona.fotoUrl);
    const fotoEstado = fotoUrl ? 'Disponible' : persona.fotoEstado;
    return { ...persona, fotoUrl, fotoEstado };
  }
  readonly failedPhotos = signal<Record<string, string>>({});
  readonly historyImageFailed = signal(false);

  private observer: IntersectionObserver | null = null;

  ngAfterViewInit(): void {
    if (typeof window === 'undefined') return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const elements = Array.from(
      this.hostRef.nativeElement.querySelectorAll('.reveal-section')
    ) as HTMLElement[];

    if (reduced || typeof IntersectionObserver === 'undefined') {
      elements.forEach((el) => el.classList.add('is-visible'));
      return;
    }

    this.observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            this.observer?.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.08, rootMargin: '0px 0px -20px 0px' }
    );

    elements.forEach((el) => this.observer?.observe(el));
  }

  ngOnDestroy(): void {
    this.observer?.disconnect();
  }

  markPhotoFailed(id: string, url: string): void {
    this.failedPhotos.update((prev) => ({ ...prev, [id]: url }));
  }

  markHistoryImageFailed(): void {
    this.historyImageFailed.set(true);
  }
}
