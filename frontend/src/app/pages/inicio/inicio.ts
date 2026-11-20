import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  OnDestroy,
  OnInit,
  inject,
  signal,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { Career, OFFICIAL_CAREERS } from '../carreras/carreras.data';
import { INSTITUTIONAL_LOGO } from '../../components/header/header';
import { VideoCardComponent } from '../../components/video-card/video-card';
import { InstitutionalVideo, getFeaturedInicioVideos } from '../../data/videos.data';
import { MatriculaService } from '../../services/matricula.service';

export interface HeroSlide {
  id: string;
  image: string;
  alt: string;
  kicker: string;
  caption: string;
  isTemporaryImage: boolean;
  replacePathHint: string;
}

// Fotografias locales disponibles en public/imagenes.
export const HERO_SLIDES: HeroSlide[] = [
  {
    id: 'slide-talleres',
    image: '/imagenes/galeria/slide8.jpeg',
    alt: 'Estudiantes en taller técnico práctico del CETPRO La Libertad Ayacucho',
    kicker: 'Talleres Especializados',
    caption: 'Formación técnica práctica en talleres reales de Huamanga.',
    isTemporaryImage: false,
    replacePathHint: '/imagenes/institucion/portada-principal.jpg',
  },
  {
    id: 'slide-gastronomia',
    image: '/imagenes/Carreras/Cocina y Servicios Gastronómicos.jpg',
    alt: 'Taller de Cocina Industrial y Servicios Gastronómicos',
    kicker: 'Especialidad de Gastronomía',
    caption: 'Cocina y Servicios Gastronómicos · Panadería y Pastelería Fina.',
    isTemporaryImage: false,
    replacePathHint: '/imagenes/galeria/taller-cocina.jpg',
  },
  {
    id: 'slide-ti',
    image: '/imagenes/galeria/slider2-informatica.webp',
    alt: 'Laboratorio de Plataformas de Servicios de TI y Redes',
    kicker: 'Tecnología e Informática',
    caption: 'Plataformas de Servicios de TI y Sistemas Electrónicos.',
    isTemporaryImage: false,
    replacePathHint: '/imagenes/galeria/laboratorio-ti.jpg',
  },
  {
    id: 'slide-textil-belleza',
    image: '/imagenes/Carreras/Corte y confeccion.jpg',
    alt: 'Taller de Corte, Ensamblaje y Confección Textil',
    kicker: 'Emprendimiento Productivo',
    caption: 'Corte y Ensamblaje Textil · Peluquería, Barbería y Estilismo.',
    isTemporaryImage: false,
    replacePathHint: '/imagenes/galeria/taller-textil.jpg',
  },
  {
    id: 'slide-actividades',
    image: '/imagenes/galeria/winners-2025.jpg',
    alt: 'Exposición institucional Día del Logro CETPRO La Libertad',
    kicker: 'Actividades Institucionales',
    caption: 'Día del Logro y exhibición pública de proyectos estudiantiles.',
    isTemporaryImage: false,
    replacePathHint: '/imagenes/galeria/dia-del-logro.jpg',
  },
];

@Component({
  selector: 'app-inicio',
  imports: [CommonModule, VideoCardComponent],
  templateUrl: './inicio.html',
  styleUrl: './inicio.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(window:keydown.escape)': 'onEscape()',
  },
})
export class InicioComponent implements OnInit, AfterViewInit, OnDestroy {
  private readonly router = inject(Router);
  private readonly matriculaService = inject(MatriculaService);
  private readonly hostRef = inject(ElementRef<HTMLElement>);

  readonly logo = INSTITUTIONAL_LOGO;
  readonly slides = HERO_SLIDES;
  readonly featuredVideos: InstitutionalVideo[] = getFeaturedInicioVideos();
  readonly currentSlide = signal(0);
  readonly isCarouselPaused = signal(false);
  readonly prefersReducedMotion = signal(false);
  readonly activeCareer = signal<Career | null>(null);
  readonly failedSlideImages = signal<Record<string, boolean>>({});
  readonly failedCareerImages = signal<Record<string, boolean>>({});

  private autoPlayTimer: ReturnType<typeof setInterval> | null = null;
  private observer: IntersectionObserver | null = null;
  private touchStartX: number | null = null;

  get careers(): Career[] {
    return OFFICIAL_CAREERS;
  }

  ngOnInit(): void {
    if (typeof window !== 'undefined') {
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      this.prefersReducedMotion.set(reduced);
      if (!reduced) {
        this.startAutoPlay();
      }
    }
  }

  ngAfterViewInit(): void {
    if (typeof window === 'undefined') return;
    const sections = Array.from(
      this.hostRef.nativeElement.querySelectorAll('.reveal-section')
    ) as HTMLElement[];

    if (this.prefersReducedMotion() || typeof IntersectionObserver === 'undefined') {
      sections.forEach((el) => el.classList.add('is-visible'));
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
      { threshold: 0.1, rootMargin: '0px 0px -24px 0px' }
    );

    sections.forEach((el) => this.observer?.observe(el));
  }

  ngOnDestroy(): void {
    this.stopAutoPlay();
    this.observer?.disconnect();
  }

  private startAutoPlay(): void {
    this.stopAutoPlay();
    if (typeof window === 'undefined' || this.prefersReducedMotion()) return;
    this.autoPlayTimer = setInterval(() => {
      if (!this.isCarouselPaused()) {
        this.currentSlide.update((idx) => (idx + 1) % this.slides.length);
      }
    }, 5000);
  }

  private stopAutoPlay(): void {
    if (this.autoPlayTimer !== null) {
      clearInterval(this.autoPlayTimer);
      this.autoPlayTimer = null;
    }
  }

  pauseCarousel(): void {
    this.isCarouselPaused.set(true);
  }

  resumeCarousel(): void {
    this.isCarouselPaused.set(false);
  }

  nextSlide(): void {
    this.currentSlide.update((idx) => (idx + 1) % this.slides.length);
    this.startAutoPlay();
  }

  prevSlide(): void {
    this.currentSlide.update((idx) => (idx === 0 ? this.slides.length - 1 : idx - 1));
    this.startAutoPlay();
  }

  goToSlide(index: number): void {
    if (index >= 0 && index < this.slides.length) {
      this.currentSlide.set(index);
      this.startAutoPlay();
    }
  }

  onTouchStart(event: TouchEvent): void {
    this.pauseCarousel();
    this.touchStartX = event.changedTouches[0]?.clientX ?? null;
  }

  onTouchEnd(event: TouchEvent): void {
    if (this.touchStartX === null) return;
    const endX = event.changedTouches[0]?.clientX ?? this.touchStartX;
    const delta = endX - this.touchStartX;
    this.touchStartX = null;

    if (Math.abs(delta) > 45) {
      if (delta < 0) {
        this.nextSlide();
      } else {
        this.prevSlide();
      }
    }
    this.resumeCarousel();
  }

  markSlideImageFailed(id: string): void {
    this.failedSlideImages.update((prev) => ({ ...prev, [id]: true }));
  }

  markCareerImageFailed(id: string): void {
    this.failedCareerImages.update((prev) => ({ ...prev, [id]: true }));
  }

  onEscape(): void {
    if (this.activeCareer()) {
      this.closeCareerModal();
    }
  }

  navigateTo(path: string, careerParam?: string): void {
    if (careerParam) {
      this.matriculaService.selectedCareerParam.set(careerParam);
    } else {
      this.matriculaService.selectedCareerParam.set(undefined);
    }
    this.router.navigate([path]);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  openCareerDetail(career: Career): void {
    this.activeCareer.set(career);
  }

  closeCareerModal(): void {
    this.activeCareer.set(null);
  }

  goToEspecialidadPage(career: Career): void {
    this.activeCareer.set(null);
    this.router.navigate(['/carreras/especialidades', career.routeSlug]);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  handleEnrollCareer(careerName: string): void {
    this.activeCareer.set(null);
    this.matriculaService.selectedCareerParam.set(careerName);
    this.router.navigate(['/matricula']);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }
}
