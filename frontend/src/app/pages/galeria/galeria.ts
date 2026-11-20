import { Component, HostListener, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';

export interface GalleryItem {
  id: string;
  category: string;
  title: string;
  image: string;
}

// Fotografias locales de public/imagenes; los titulos se usan como texto accesible.
export const GALLERY_ITEMS: GalleryItem[] = [
  {
    "id": "foto-1",
    "category": "gastronomia",
    "title": "Cocina y Servicios Gastronómicos",
    "image": "/imagenes/Carreras/Cocina y Servicios Gastronómicos.jpg"
  },
  {
    "id": "foto-2",
    "category": "textil",
    "title": "Corte y confeccion",
    "image": "/imagenes/Carreras/Corte y confeccion.jpg"
  },
  {
    "id": "foto-3",
    "category": "cuidados",
    "title": "cuidado del niños",
    "image": "/imagenes/Carreras/cuidado del niños.jpg"
  },
  {
    "id": "foto-4",
    "category": "cuidados",
    "title": "Cuidados del Niño y del Adulto Mayor",
    "image": "/imagenes/Carreras/Cuidados del Niño y del Adulto Mayor.jpg"
  },
  {
    "id": "foto-5",
    "category": "electronica",
    "title": "Mantenimiento de sistemas electricos",
    "image": "/imagenes/Carreras/Mantenimiento de sistemas electricos.jpg"
  },
  {
    "id": "foto-6",
    "category": "gastronomia",
    "title": "Pastelería Fina",
    "image": "/imagenes/Carreras/Pastelería Fina.jpg"
  },
  {
    "id": "foto-7",
    "category": "estilismo",
    "title": "Peluquería y Barbería (Servicios de Belleza)",
    "image": "/imagenes/Carreras/Peluquería y Barbería (Servicios de Belleza).jpg"
  },
  {
    "id": "foto-8",
    "category": "informatica",
    "title": "Plataformas de Servicios de TI (Informática)",
    "image": "/imagenes/Carreras/Plataformas de Servicios de TI (Informática).jpg"
  },
  {
    "id": "foto-9",
    "category": "festival",
    "title": "Festival de comidas, fotografía 9",
    "image": "/imagenes/Festival de comidas/836982192_1719613436839117_4833818657285559521_n.jpg"
  },
  {
    "id": "foto-10",
    "category": "festival",
    "title": "Festival de comidas, fotografía 10",
    "image": "/imagenes/Festival de comidas/837950715_1719613973505730_2702075204778369670_n.jpg"
  },
  {
    "id": "foto-11",
    "category": "festival",
    "title": "Festival de comidas, fotografía 11",
    "image": "/imagenes/Festival de comidas/839179261_1719613370172457_8669107968412813075_n.jpg"
  },
  {
    "id": "foto-12",
    "category": "festival",
    "title": "Festival de comidas, fotografía 12",
    "image": "/imagenes/Festival de comidas/839278643_1719614076839053_5173542101445263105_n.jpg"
  },
  {
    "id": "foto-13",
    "category": "festival",
    "title": "Festival de comidas, fotografía 13",
    "image": "/imagenes/Festival de comidas/839361139_1719613463505781_5572574944487416721_n.jpg"
  },
  {
    "id": "foto-14",
    "category": "festival",
    "title": "Festival de comidas, fotografía 14",
    "image": "/imagenes/Festival de comidas/839932754_1719613813505746_1605127060092173801_n.jpg"
  },
  {
    "id": "foto-15",
    "category": "festival",
    "title": "Festival de comidas, fotografía 15",
    "image": "/imagenes/Festival de comidas/840070662_1719613443505783_5339451001201567504_n.jpg"
  },
  {
    "id": "foto-16",
    "category": "festival",
    "title": "Festival de comidas, fotografía 16",
    "image": "/imagenes/Festival de comidas/840600267_1719613963505731_770510090398044999_n.jpg"
  },
  {
    "id": "foto-17",
    "category": "festival",
    "title": "Festival de comidas, fotografía 17",
    "image": "/imagenes/Festival de comidas/842574661_1719613223505805_9097284392979408736_n.jpg"
  },
  {
    "id": "foto-18",
    "category": "institucional",
    "title": "Vida institucional, fotografía 18",
    "image": "/imagenes/galeria/652552377_1522345513232578_7319458779687183536_n.jpg"
  },
  {
    "id": "foto-19",
    "category": "institucional",
    "title": "Vida institucional, fotografía 19",
    "image": "/imagenes/galeria/659170148_1532209265579536_3463937003093293178_n.jpg"
  },
  {
    "id": "foto-20",
    "category": "institucional",
    "title": "Vida institucional, fotografía 20",
    "image": "/imagenes/galeria/slide8.jpeg"
  },
  {
    "id": "foto-21",
    "category": "informatica",
    "title": "Informática y Soporte, fotografía 21",
    "image": "/imagenes/galeria/slider2-informatica.webp"
  },
  {
    "id": "foto-22",
    "category": "cuidados",
    "title": "Cuidados, fotografía 22",
    "image": "/imagenes/galeria/slider3-cuidados.webp"
  },
  {
    "id": "foto-23",
    "category": "estilismo",
    "title": "Estilismo y Barbería, fotografía 23",
    "image": "/imagenes/galeria/slider4-estilismo.webp"
  },
  {
    "id": "foto-24",
    "category": "electronica",
    "title": "Electrónica, fotografía 24",
    "image": "/imagenes/galeria/slider5-alectronica.webp"
  },
  {
    "id": "foto-25",
    "category": "institucional",
    "title": "sobre-nosotros",
    "image": "/imagenes/galeria/sobre-nosotros.webp"
  },
  {
    "id": "foto-26",
    "category": "institucional",
    "title": "stats-background-prof",
    "image": "/imagenes/galeria/stats-background-prof.webp"
  },
  {
    "id": "foto-27",
    "category": "institucional",
    "title": "winners-2025",
    "image": "/imagenes/galeria/winners-2025.jpg"
  }
];

@Component({
  selector: 'app-galeria',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './galeria.html',
  styleUrl: './galeria.css',
})
export class GaleriaComponent {
  private readonly router = inject(Router);

  readonly allItems = GALLERY_ITEMS;
  readonly categories = [{"id": "gastronomia", "label": "Gastronomía y Pastelería"}, {"id": "informatica", "label": "Informática y Soporte"}, {"id": "textil", "label": "Confección Textil"}, {"id": "estilismo", "label": "Estilismo y Barbería"}, {"id": "electronica", "label": "Electrónica"}, {"id": "cuidados", "label": "Cuidados"}, {"id": "festival", "label": "Festival de comidas"}, {"id": "institucional", "label": "Vida institucional"}];
  readonly selectedTab = signal<string>('all');
  readonly activeLightboxIndex = signal<number | null>(null);

  readonly filteredItems = computed(() => {
    const tab = this.selectedTab();
    if (tab === 'all') return this.allItems;
    return this.allItems.filter((item) => item.category === tab);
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
