import { Component, HostListener, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';

import { CATEGORIAS_GALERIA, GALLERY_ITEMS, type GalleryItem } from './galeria.data';
import { ImagenesService } from '../../services/imagenes.service';

@Component({
  selector: 'app-galeria',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './galeria.html',
  styleUrl: './galeria.css',
})
export class GaleriaComponent {
  private readonly router = inject(Router);

  private readonly imagenes = inject(ImagenesService);
  readonly allItems = computed(() => {
    const existentes = GALLERY_ITEMS.flatMap((item) => {
      const image = this.imagenes.url('galeria', item.id, item.image);
      return image ? [{ ...item, image }] : [];
    });
    const nuevas = this.imagenes.fotosNuevasGaleria().flatMap((foto): GalleryItem[] => {
      if (!foto.url || !foto.titulo || !foto.categoria) return [];
      return [{ id: foto.clave, image: foto.url, category: foto.categoria, title: foto.titulo }];
    });
    return [...existentes, ...nuevas];
  });
  readonly categories = Object.entries(CATEGORIAS_GALERIA).map(([id, label]) => ({ id, label }));
  readonly selectedTab = signal<string>('all');
  readonly activeLightboxIndex = signal<number | null>(null);

  readonly filteredItems = computed(() => {
    const tab = this.selectedTab();
    if (tab === 'all') return this.allItems();
    return this.allItems().filter((item) => item.category === tab);
  });

  readonly activePhoto = computed(() => {
    const idx = this.activeLightboxIndex();
    const list = this.filteredItems();
    if (idx === null || idx < 0 || idx >= list.length) return null;
    return list[idx];
  });

  selectTab(tab: string): void {
    this.selectedTab.set(tab);
    this.activeLightboxIndex.set(null);
  }

  openLightbox(item: GalleryItem): void {
    const idx = this.filteredItems().findIndex((g) => g.id === item.id);
    if (idx !== -1) {
      this.activeLightboxIndex.set(idx);
    }
  }

  closeLightbox(): void {
    this.activeLightboxIndex.set(null);
  }

  nextPhoto(): void {
    const idx = this.activeLightboxIndex();
    const len = this.filteredItems().length;
    if (idx !== null && len > 0) {
      this.activeLightboxIndex.set((idx + 1) % len);
    }
  }

  prevPhoto(): void {
    const idx = this.activeLightboxIndex();
    const len = this.filteredItems().length;
    if (idx !== null && len > 0) {
      this.activeLightboxIndex.set(idx === 0 ? len - 1 : idx - 1);
    }
  }

  navigateTo(path: string): void {
    this.router.navigate([path]);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  @HostListener('window:keydown', ['$event'])
  handleKeyDown(event: KeyboardEvent): void {
    if (this.activeLightboxIndex() === null) return;
    if (event.key === 'Escape') this.closeLightbox();
    if (event.key === 'ArrowRight') this.nextPhoto();
    if (event.key === 'ArrowLeft') this.prevPhoto();
  }
}
