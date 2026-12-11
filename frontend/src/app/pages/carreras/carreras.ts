import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  OnDestroy,
  OnInit,
  computed,
  effect,
  inject,
  signal,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { INSTITUTIONAL_LOGO } from '../../components/header/header';
import { ImagenesService } from '../../services/imagenes.service';
import { MatriculaService } from '../../services/matricula.service';
import {
  AcademicLevel,
  CAREER_ACADEMIC_LEVEL_CONFIG,
  Career,
  OFFICIAL_CAREERS,
  getAcademicLevelLabel,
} from './carreras.data';
export { type AcademicLevel, type Career, OFFICIAL_CAREERS };

export type LevelFilter = 'todos' | AcademicLevel;

@Component({
  selector: 'app-carreras',
  imports: [CommonModule, FormsModule],
  templateUrl: './carreras.html',
  styleUrl: './carreras.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(window:keydown.escape)': 'onEscape()',
  },
})
export class CarrerasComponent implements OnInit, AfterViewInit, OnDestroy {
  private readonly router = inject(Router);
  private readonly matriculaService = inject(MatriculaService);
  private readonly hostRef = inject(ElementRef<HTMLElement>);

  readonly imagenes = inject(ImagenesService);
  readonly logo = INSTITUTIONAL_LOGO;

  readonly allCareers: Career[] = OFFICIAL_CAREERS.map((career) => {
    const configuredLevel =
      career.nivelFormativo !== undefined
        ? career.nivelFormativo
        : CAREER_ACADEMIC_LEVEL_CONFIG[career.id] ?? null;
    return {
      ...career,
      nivelFormativo: configuredLevel,
      nivelFormativoLabel: getAcademicLevelLabel(configuredLevel),
    };
  });

  readonly hasClassifiedCareers = computed(() =>
    this.allCareers.some((c) => c.nivelFormativo === 'auxiliar-tecnico' || c.nivelFormativo === 'tecnico')
  );

  readonly auxiliarCount = computed(
    () => this.allCareers.filter((c) => c.nivelFormativo === 'auxiliar-tecnico').length
  );

  readonly tecnicoCount = computed(
    () => this.allCareers.filter((c) => c.nivelFormativo === 'tecnico').length
  );

  readonly selectedLevel = signal<LevelFilter>(
    this.allCareers.some((c) => c.nivelFormativo === 'auxiliar-tecnico')
      ? 'auxiliar-tecnico'
      : this.allCareers.some((c) => c.nivelFormativo === 'tecnico')
        ? 'tecnico'
        : 'todos'
  );

  readonly searchQuery = signal<string>('');
  readonly activeCareer = signal<Career | null>(null);
  readonly failedImages = signal<Record<string, string>>({});

  private observer: IntersectionObserver | null = null;
  private isViewReady = false;

  readonly filteredCareers = computed(() => {
    const level = this.selectedLevel();
    const query = this.searchQuery().toLowerCase().trim();

    return this.allCareers.filter((career) => {
      const matchesLevel =
        level === 'todos' ? true : career.nivelFormativo === level;

      const matchesSearch =
        !query ||
        career.nombre.toLowerCase().includes(query) ||
        career.summary.toLowerCase().includes(query) ||
        career.badge.toLowerCase().includes(query);

      return matchesLevel && matchesSearch;
    });
  });

  constructor() {
    effect(() => {
      this.filteredCareers();
      if (this.isViewReady && typeof window !== 'undefined') {
        requestAnimationFrame(() => this.observeRevealSections());
      }
    });
  }

  ngOnInit(): void {
    const initialId = this.matriculaService.selectedCareerParam();
    if (initialId) {
      const found = this.allCareers.find(
        (c) => c.id === initialId || c.nombre === initialId || c.routeSlug === initialId
      );
      if (found) {
        this.activeCareer.set(found);
      }
    }
  }

  ngAfterViewInit(): void {
    this.isViewReady = true;
    this.observeRevealSections();
  }

  private observeRevealSections(): void {
    if (typeof window === 'undefined') return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const elements = Array.from(
      this.hostRef.nativeElement.querySelectorAll('.reveal-section:not(.is-visible)')
    ) as HTMLElement[];

    if (elements.length === 0) return;

    if (reduced || typeof IntersectionObserver === 'undefined') {
      elements.forEach((el) => el.classList.add('is-visible'));
      return;
    }

    if (!this.observer) {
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
    }

    elements.forEach((el) => this.observer?.observe(el));
  }

  ngOnDestroy(): void {
    this.observer?.disconnect();
  }

  setLevel(level: LevelFilter): void {
    this.selectedLevel.set(level);
  }

  updateSearch(val: string): void {
    this.searchQuery.set(val);
  }

  resetFilters(): void {
    this.selectedLevel.set('todos');
    this.searchQuery.set('');
  }

  markImageFailed(id: string, url: string): void {
    this.failedImages.update((prev) => ({ ...prev, [id]: url }));
  }

  onEscape(): void {
    if (this.activeCareer()) {
      this.closeCareerModal();
    }
  }

  openCareerModal(career: Career): void {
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
