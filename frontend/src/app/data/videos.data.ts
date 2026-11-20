export interface InstitutionalVideo {
  /** Identificador único interno del video */
  id: string;
  /** Título visible en la tarjeta */
  titulo: string;
  /** Descripción breve y objetiva del contenido audiovisual */
  descripcion: string;
  /**
   * Identificador de 11 caracteres de YouTube (ej. 'dQw4w9WgXcQ')
   * o enlace completo de YouTube (watch, youtu.be, shorts, embed).
   * Dejar vacío ('') mientras no exista un video oficial publicado.
   */
  youtubeIdOrUrl: string;
  /**
   * Ruta o URL opcional de miniatura optimizada (WebP / AVIF preferentemente).
   * Si se deja vacío y existe un ID de YouTube válido, se usará la miniatura
   * WebP oficial de YouTube automáticamente.
   */
  miniatura?: string;
  /** Versión alternativa AVIF opcional de la miniatura */
  miniaturaAvif?: string;
  /** ID de la carrera asociada (según carreras.data.ts), o null si es general */
  carreraId: string | null;
  /** Etiqueta breve de categoría */
  etiqueta: string;
  /** Duración referencial opcional (ej. '02:15') */
  duracion?: string;
  /** Indica si se muestra en la sección principal de Inicio */
  destacadoEnInicio?: boolean;
}

const YOUTUBE_ID_REGEX = /^[a-zA-Z0-9_-]{11}$/;

/**
 * Extrae y valida de forma segura un ID oficial de YouTube (11 caracteres)
 * a partir de un ID directo o de enlaces estándar de YouTube.
 */
export function extractYouTubeVideoId(input: string | null | undefined): string | null {
  if (!input) return null;
  const trimmed = input.trim();
  if (!trimmed) return null;

  if (YOUTUBE_ID_REGEX.test(trimmed)) {
    return trimmed;
  }

  try {
    const url = new URL(trimmed);
    const hostname = url.hostname.replace(/^www\./, '').toLowerCase();

    if (hostname === 'youtu.be') {
      const candidate = url.pathname.split('/').filter(Boolean)[0] ?? '';
      return YOUTUBE_ID_REGEX.test(candidate) ? candidate : null;
    }

    if (
      hostname === 'youtube.com' ||
      hostname === 'm.youtube.com' ||
      hostname === 'youtube-nocookie.com'
    ) {
      const vParam = url.searchParams.get('v');
      if (vParam && YOUTUBE_ID_REGEX.test(vParam)) {
        return vParam;
      }

      const segments = url.pathname.split('/').filter(Boolean);
      if (
        segments.length >= 2 &&
        (segments[0] === 'embed' || segments[0] === 'shorts' || segments[0] === 'live')
      ) {
        const candidate = segments[1];
        return YOUTUBE_ID_REGEX.test(candidate) ? candidate : null;
      }
    }
  } catch {
    return null;
  }

  return null;
}

/**
 * Construye una URL de inserción en modo privacidad mejorada (youtube-nocookie.com).
 * No activa reproducción automática hasta que el usuario interactúa con la tarjeta.
 */
export function buildYouTubeEmbedUrl(videoId: string): string {
  const params = new URLSearchParams({
    autoplay: '1',
    rel: '0',
    modestbranding: '1',
    playsinline: '1',
  });
  return `https://www.youtube-nocookie.com/embed/${videoId}?${params.toString()}`;
}

export function buildYouTubeWatchUrl(videoId: string): string {
  return `https://www.youtube.com/watch?v=${videoId}`;
}

export function getYouTubeWebpUrl(
  videoId: string,
  quality: 'maxresdefault' | 'sddefault' | 'hqdefault' | 'mqdefault' = 'hqdefault'
): string {
  return `https://i.ytimg.com/vi_webp/${videoId}/${quality}.webp`;
}

export function getYouTubeWebpSrcSet(videoId: string): string {
  return [
    `${getYouTubeWebpUrl(videoId, 'mqdefault')} 320w`,
    `${getYouTubeWebpUrl(videoId, 'hqdefault')} 480w`,
    `${getYouTubeWebpUrl(videoId, 'sddefault')} 640w`,
    `${getYouTubeWebpUrl(videoId, 'maxresdefault')} 1280w`,
  ].join(', ');
}

/**
 * CONFIGURACIÓN CENTRALIZADA DE VIDEOS INSTITUCIONALES
 * ---------------------------------------------------------------------------
 * Para publicar un video oficial de YouTube, pega su ID (ej. 'abc123XYZ00')
 * o URL completa en `youtubeIdOrUrl`. Mientras permanezca vacío (''), la
 * aplicación mostrará un espacio reservado institucional ligero sin cargar
 * recursos de terceros ni reproductores pesados.
 */
export const INSTITUTIONAL_VIDEOS: InstitutionalVideo[] = [
  {
    id: 'inicio-video-institucional',
    titulo: 'Recorrido por nuestra sede y talleres',
    descripcion:
      'Presentación institucional de nuestra sede, ambientes formativos y propuesta técnico-productiva en Huamanga, Ayacucho.',
    youtubeIdOrUrl: 'https://www.youtube.com/watch?v=8t3-IgQpUUY',
    miniatura: '',
    carreraId: null,
    etiqueta: 'Institucional',
    destacadoEnInicio: true,
  },
  {
    id: 'inicio-video-practicas',
    titulo: 'Formación práctica en especialidades técnicas',
    descripcion:
      'Sesiones demostrativas de aprendizaje práctico en nuestros talleres implementados para la inserción laboral.',
    youtubeIdOrUrl: 'https://www.youtube.com/watch?v=oz24fgvgiNk',
    miniatura: '',
    carreraId: null,
    etiqueta: 'Talleres en Acción',
    destacadoEnInicio: true,
  },
  {
    id: 'inicio-video-feria',
    titulo: 'Día del Logro y exhibición de proyectos',
    descripcion:
      'Cobertura audiovisual de ferias técnicas, exhibición de proyectos y actividades académicas del CETPRO La Libertad.',
    youtubeIdOrUrl: 'https://www.youtube.com/watch?v=_wk-0I6W_X0',
    miniatura: '',
    carreraId: null,
    etiqueta: 'Actividades Académicas',
    destacadoEnInicio: true,
  },

  // Videos opcionales específicos por especialidad (detalle de carrera)
  {
    id: 'carrera-sistemas-electronicos',
    titulo: 'Taller de Mantenimiento de Sistemas Electrónicos',
    descripcion:
      'Espacio reservado para el video demostrativo del laboratorio de diagnóstico electrónico, circuitos y automatización.',
    youtubeIdOrUrl: '',
    miniatura: '',
    carreraId: 'sistemas-electronicos',
    etiqueta: 'Taller de Tecnología',
  },
  {
    id: 'carrera-plataformas-ti',
    titulo: 'Laboratorio de Plataformas de Servicios de TI',
    descripcion:
      'Espacio reservado para el video del aula de cómputo, redes, soporte técnico y herramientas digitales.',
    youtubeIdOrUrl: '',
    miniatura: '',
    carreraId: 'plataformas-ti',
    etiqueta: 'Laboratorio TI',
  },
  {
    id: 'carrera-peluqueria-barberia',
    titulo: 'Taller de Peluquería y Barbería',
    descripcion:
      'Espacio reservado para el video demostrativo de prácticas de corte, barbería y cuidado capilar.',
    youtubeIdOrUrl: '',
    miniatura: '',
    carreraId: 'peluqueria-barberia',
    etiqueta: 'Taller de Belleza',
  },
  {
    id: 'carrera-cuidados-nino-adulto',
    titulo: 'Taller de Cuidados del Niño y del Adulto Mayor',
    descripcion:
      'Espacio reservado para el video de prácticas de estimulación temprana, primeros auxilios y atención geriátrica.',
    youtubeIdOrUrl: '',
    miniatura: '',
    carreraId: 'cuidados-nino-adulto',
    etiqueta: 'Taller de Salud y Cuidados',
  },
  {
    id: 'carrera-cocina-gastronomia',
    titulo: 'Taller de Cocina y Servicios Gastronómicos',
    descripcion:
      'Espacio reservado para el video demostrativo de técnicas culinarias, gastronomía regional y manipulación de alimentos.',
    youtubeIdOrUrl: '',
    miniatura: '',
    carreraId: 'cocina-gastronomia',
    etiqueta: 'Taller de Gastronomía',
  },
  {
    id: 'carrera-confeccion-textil',
    titulo: 'Taller de Corte y Ensamblaje Textil',
    descripcion:
      'Espacio reservado para el video de patronaje, manejo de maquinaria industrial y confección de prendas.',
    youtubeIdOrUrl: '',
    miniatura: '',
    carreraId: 'corte-ensamblaje-textil',
    etiqueta: 'Taller Textil',
  },
  {
    id: 'carrera-estilismo',
    titulo: 'Taller de Estilismo e Imagen Personal',
    descripcion:
      'Espacio reservado para el video demostrativo de colorimetría técnica, maquillaje profesional y asesoría de imagen.',
    youtubeIdOrUrl: '',
    miniatura: '',
    carreraId: 'estilismo-avanzado',
    etiqueta: 'Taller de Estilismo',
  },
  {
    id: 'carrera-panaderia-pasteleria',
    titulo: 'Taller de Panadería y Pastelería',
    descripcion:
      'Espacio reservado para el video de elaboración de panes artesanales, masas leudadas y bollería comercial.',
    youtubeIdOrUrl: '',
    miniatura: '',
    carreraId: 'panaderia-pasteleria',
    etiqueta: 'Taller de Panificación',
  },
  {
    id: 'carrera-pasteleria-fina',
    titulo: 'Taller de Pastelería Fina',
    descripcion:
      'Espacio reservado para el video demostrativo de chocolatería, decoración artística y repostería de autor.',
    youtubeIdOrUrl: '',
    miniatura: '',
    carreraId: 'pasteleria-fina',
    etiqueta: 'Taller de Repostería',
  },
  {
    id: 'carrera-auxiliar-administrativo',
    titulo: 'Taller de Auxiliar Administrativo',
    descripcion:
      'Espacio reservado para el video de gestión documental, ofimática aplicada y atención administrativa.',
    youtubeIdOrUrl: '',
    miniatura: '',
    carreraId: 'auxiliar-administrativo',
    etiqueta: 'Taller de Gestión',
  },
];

export function getFeaturedInicioVideos(): InstitutionalVideo[] {
  return INSTITUTIONAL_VIDEOS.filter((video) => video.destacadoEnInicio).slice(0, 3);
}

export function getVideoForCareer(careerId: string): InstitutionalVideo | undefined {
  return INSTITUTIONAL_VIDEOS.find((video) => video.carreraId === careerId);
}
