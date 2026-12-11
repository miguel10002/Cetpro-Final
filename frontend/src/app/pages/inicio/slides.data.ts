export interface HeroSlide {
  id: string;
  image: string;
  alt: string;
  kicker: string;
  caption: string;
  isTemporaryImage: boolean;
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
  },
  {
    id: 'slide-gastronomia',
    image: '/imagenes/Carreras/Cocina y Servicios Gastronómicos.jpg',
    alt: 'Taller de Cocina Industrial y Servicios Gastronómicos',
    kicker: 'Especialidad de Gastronomía',
    caption: 'Cocina y Servicios Gastronómicos · Panadería y Pastelería Fina.',
    isTemporaryImage: false,
  },
  {
    id: 'slide-ti',
    image: '/imagenes/galeria/slider2-informatica.webp',
    alt: 'Laboratorio de Plataformas de Servicios de TI y Redes',
    kicker: 'Tecnología e Informática',
    caption: 'Plataformas de Servicios de TI y Sistemas Electrónicos.',
    isTemporaryImage: false,
  },
  {
    id: 'slide-textil-belleza',
    image: '/imagenes/Carreras/Corte y confeccion.jpg',
    alt: 'Taller de Corte, Ensamblaje y Confección Textil',
    kicker: 'Emprendimiento Productivo',
    caption: 'Corte y Ensamblaje Textil · Peluquería, Barbería y Estilismo.',
    isTemporaryImage: false,
  },
  {
    id: 'slide-actividades',
    image: '/imagenes/galeria/winners-2025.jpg',
    alt: 'Exposición institucional Día del Logro CETPRO La Libertad',
    kicker: 'Actividades Institucionales',
    caption: 'Día del Logro y exhibición pública de proyectos estudiantiles.',
    isTemporaryImage: false,
  },
];
