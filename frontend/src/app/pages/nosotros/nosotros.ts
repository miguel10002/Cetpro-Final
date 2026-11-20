import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  OnDestroy,
  inject,
  signal,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { INSTITUTIONAL_LOGO } from '../../components/header/header';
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
  readonly director = DIRECTOR_DATA;
  readonly secretariado = SECRETARIADO_LIST;
  readonly docentes = DOCENTES_LIST;
  readonly failedPhotos = signal<Record<string, boolean>>({});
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

  markPhotoFailed(id: string): void {
    this.failedPhotos.update((prev) => ({ ...prev, [id]: true }));
  }

  markHistoryImageFailed(): void {
    this.historyImageFailed.set(true);
  }
}
