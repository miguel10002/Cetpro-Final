import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  OnDestroy,
  OnInit,
  computed,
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

import { HERO_SLIDES } from './slides.data';
import { ImagenesService } from '../../services/imagenes.service';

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
  readonly imagenes = inject(ImagenesService);
  readonly slides = computed(() => HERO_SLIDES.flatMap((slide) => {
    const image = this.imagenes.url('inicio', slide.id, slide.image);
    return image ? [{ ...slide, image, isTemporaryImage: slide.isTemporaryImage && image === slide.image }] : [];
  }));
  readonly activeSlideIndex = computed(() => this.currentSlide() % Math.max(this.slides().length, 1));
  readonly featuredVideos: InstitutionalVideo[] = getFeaturedInicioVideos();
  readonly currentSlide = signal(0);
  readonly isCarouselPaused = signal(false);
  readonly prefersReducedMotion = signal(false);
  readonly activeCareer = signal<Career | null>(null);
  readonly failedSlideImages = signal<Record<string, string>>({});
  readonly failedCareerImages = signal<Record<string, string>>({});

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
        this.currentSlide.update((idx) => (idx + 1) % Math.max(this.slides().length, 1));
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
    this.currentSlide.update((idx) => (idx + 1) % Math.max(this.slides().length, 1));
    this.startAutoPlay();
  }

  prevSlide(): void {
    const length = this.slides().length;
    if (length < 2) return;
    this.currentSlide.set((this.activeSlideIndex() + length - 1) % length);
    this.startAutoPlay();
  }

  goToSlide(index: number): void {
    if (index >= 0 && index < this.slides().length) {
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

  markSlideImageFailed(id: string, url: string): void {
    this.failedSlideImages.update((prev) => ({ ...prev, [id]: url }));
  }

  markCareerImageFailed(id: string, url: string): void {
    this.failedCareerImages.update((prev) => ({ ...prev, [id]: url }));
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
