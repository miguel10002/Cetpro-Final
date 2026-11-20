import type { ModuloConfig } from '../iniciarsesion/dashboard-directivo/carreras-modulos/carreras-modulos';

export type AcademicLevel = 'auxiliar-tecnico' | 'tecnico';

/**
 * CONFIGURACIÓN EDITABLE DE NIVEL FORMATIVO POR CARRERA
 * -------------------------------------------------------------------------
 * Reemplaza `null` por `'auxiliar-tecnico'` o `'tecnico'` según la
 * resolución académica oficial vigente del CETPRO La Libertad.
 * Mientras permanezca en `null`, el sistema mostrará "Nivel por confirmar"
 * sin inventar una clasificación.
 */
export const CAREER_ACADEMIC_LEVEL_CONFIG: Record<string, AcademicLevel | null> = {
  'sistemas-electronicos': null,
  'plataformas-ti': null,
  'peluqueria-barberia': null,
  'cuidados-nino-adulto': null,
  'cocina-gastronomia': null,
  'corte-ensamblaje-textil': null,
  'estilismo-avanzado': null,
  'panaderia-pasteleria': null,
  'pasteleria-fina': null,
  'auxiliar-administrativo': null,
};

export function getAcademicLevelLabel(level: AcademicLevel | null | undefined): string {
  if (level === 'auxiliar-tecnico') return 'Auxiliar Técnico';
  if (level === 'tecnico') return 'Técnico';
  return 'Nivel por confirmar';
}

export interface Career {
  id: string;
  routeSlug: string;
  numero: number;
  nombre: string;
  category: 'computacion' | 'gastronomia' | 'belleza' | 'servicios';
  badge: string;
  icono: string;
  materialIcon: string;
  horas: string;
  duracion?: string | null;
  cupoTotal: number;
  certificacion?: string | null;
  nivelFormativo?: AcademicLevel | null;
  nivelFormativoLabel?: string;
  imagen: string;
  summary: string;
  modules: string[];
  laboral: string;
  activa?: boolean;
  costoModulo?: number;
  modulosConfig?: ModuloConfig[];
}

export const CAREER_SISTEMAS_ELECTRONICOS: Career = {
  id: 'sistemas-electronicos',
  routeSlug: 'sistemas-electronicos',
  numero: 1,
  nombre: 'Mantenimiento de Sistemas Electrónicos',
  category: 'computacion',
  badge: 'Tecnología',
  icono: 'fa-microchip',
  materialIcon: 'memory',
  horas: '1,020 hrs',
  cupoTotal: 25,
  imagen: '/imagenes/Carreras/Mantenimiento de sistemas electricos.jpg',
  summary:
    'Instalación, mantenimiento preventivo y correctivo, y reparación de circuitos, audio, video, control automatizado y sistemas de domótica comercial y residencial.',
  modules: [
    'Diagnóstico electrónico con instrumentos de medición de alta precisión (osciloscopios, multímetros digitales).',
    'Instalación y configuración de circuitos lógicos, transistores y microcontroladores.',
    'Mantenimiento integral de sistemas de audio profesional, video y periféricos multimedia.',
    'Automatización básica y sistemas domóticos para residencias y locales comerciales en Ayacucho.',
    'Normas de seguridad eléctrica y gestión de residuos de aparatos eléctricos y electrónicos (RAEE).',
  ],
  laboral:
    'El egresado puede desempeñarse en talleres de servicio técnico, empresas de telecomunicaciones, industrias con plantas automatizadas, servicios de post-venta de equipos electrónicos o fundar su propia microempresa de soluciones de domótica y servicio técnico especializado.',
};

export const CAREER_PLATAFORMAS_TI: Career = {
  id: 'plataformas-ti',
  routeSlug: 'plataformas-ti',
  numero: 2,
  nombre: 'Plataformas de Servicios de TI (Informática)',
  category: 'computacion',
  badge: 'Tecnología',
  icono: 'fa-network-wired',
  materialIcon: 'terminal',
  horas: '1,020 hrs',
  cupoTotal: 30,
  imagen: '/imagenes/Carreras/Plataformas de Servicios de TI (Informática).jpg',
  summary:
    'Manejo de software ofimático, sistemas operativos, mantenimiento de hardware, redes, diseño gráfico institucional y soluciones digitales.',
  modules: [
    'Ofimática avanzada para la gestión empresarial y administración pública (Word, Excel financiero, Access).',
    'Arquitectura y ensamblaje de computadoras, diagnóstico de hardware y mantenimiento correctivo.',
    'Instalación, soporte y configuración de redes LAN/WLAN para empresas y colegios.',
    'Herramientas de diseño gráfico y producción de contenido digital publicitario.',
    'Administración de plataformas colaborativas en la nube y seguridad informática básica.',
  ],
  laboral:
    'Alta demanda en instituciones públicas de la región Ayacucho, empresas privadas comerciales, estudios de soporte computarizado, colegios y desarrollo independiente de servicios informáticos y consultoría digital.',
};

export const CAREER_PELUQUERIA_BARBERIA: Career = {
  id: 'peluqueria-barberia',
  routeSlug: 'peluqueria-barberia',
  numero: 3,
  nombre: 'Peluquería y Barbería (Servicios de Belleza)',
  category: 'belleza',
  badge: 'Belleza',
  icono: 'fa-scissors',
  materialIcon: 'content_cut',
  horas: '1,020 hrs',
  cupoTotal: 25,
  imagen: '/imagenes/Carreras/Peluquería y Barbería (Servicios de Belleza).jpg',
  summary:
    'Corte clásico y urbano, afeitado, diseño de barba, peinados, tratamientos capilares intensivos, colorimetría y atención al cliente.',
  modules: [
    'Corte masculino moderno (fade, degradados, texturizado) y afeitado tradicional con toallas calientes.',
    'Cortes femeninos vanguardistas, simétricos y texturizados según visagismo facial.',
    'Aplicación de tratamientos capilares: botox capilar, keratina, cauterización e hidratación profunda.',
    'Colorimetría básica y avanzada: decoloración, tinturación y matices.',
    'Bioseguridad, esterilización instrumental y gestión de negocios de barbería.',
  ],
  laboral:
    'Inserción rápida en barberías consolidadas, salones de belleza, spas, empresas de eventos y modelaje, además de una alta tasa de autoempleo mediante la apertura de barbershops y peluquerías familiares en la provincia de Huamanga.',
};

export const CAREER_CUIDADOS_NINO_ADULTO: Career = {
  id: 'cuidados-nino-adulto',
  routeSlug: 'cuidados-nino-adulto',
  numero: 4,
  nombre: 'Cuidados del Niño y del Adulto Mayor',
  category: 'servicios',
  badge: 'Salud y Cuidados',
  icono: 'fa-hand-holding-heart',
  materialIcon: 'volunteer_activism',
  horas: '1,020 hrs',
  cupoTotal: 25,
  imagen: '/imagenes/Carreras/Cuidados del Niño y del Adulto Mayor.jpg',
  summary:
    'Estimulación temprana infantil, higiene geriátrica, nutrición adaptada, primeros auxilios, soporte vital y bienestar integral comunitario.',
  modules: [
    'Estimulación temprana infantil, psicomotricidad y acompañamiento pedagógico en la primera infancia.',
    'Nutrición y dietética adaptada para niños y ancianos con dietas especiales.',
    'Atención geriátrica: higiene integral, cambios posturales, prevención de escaras y movilidad asistida.',
    'Primeros auxilios básicos, control de signos vitales y administración segura de medicamentos.',
    'Psicología del desarrollo, empatía y resolución de situaciones de emergencia familiar.',
  ],
  laboral:
    'Cunas infantiles, jardines, centros de estimulación temprana, asilos y centros de atención residencial para adultos mayores, clínicas privadas, agencias de cuidadores domiciliarios o servicio independiente.',
};

export const CAREER_COCINA_GASTRONOMIA: Career = {
  id: 'cocina-gastronomia',
  routeSlug: 'cocina-gastronomia',
  numero: 5,
  nombre: 'Cocina y Servicios Gastronómicos',
  category: 'gastronomia',
  badge: 'Gastronomía',
  icono: 'fa-utensils',
  materialIcon: 'restaurant_menu',
  horas: '1,020 hrs',
  cupoTotal: 30,
  imagen: '/imagenes/Carreras/Cocina y Servicios Gastronómicos.jpg',
  summary:
    'Técnicas culinarias profesionales, inocuidad alimentaria BPM, gastronomía típica regional de Ayacucho y cocina internacional.',
  modules: [
    'Buenas Prácticas de Manipulación (BPM) y control de calidad alimentaria.',
    'Cocina tradicional ayacuchana (Puca Picante, Mondongo, Cuy chactado, Qapchi) y valorización de insumos andinos.',
    'Cocina criolla peruana, marina, chifa y técnicas contemporáneas de sartenes y fondos.',
    'Cocina internacional: pastas, carnes, técnicas francesas y mediterráneas.',
    'Costeo de recetas, diseño de menús y gestión de brigadas de cocina.',
  ],
  laboral:
    'Restaurantes turísticos de Ayacucho, hoteles, empresas de catering, servicios de alimentación para proyectos mineros y de construcción, comedores corporativos o creación de un restaurante propio.',
};

export const CAREER_CONFECCION_TEXTIL: Career = {
  id: 'corte-ensamblaje-textil',
  routeSlug: 'confeccion-textil',
  numero: 6,
  nombre: 'Corte y Ensamblaje (Confección Textil)',
  category: 'belleza',
  badge: 'Textil',
  icono: 'fa-shirt',
  materialIcon: 'styler',
  horas: '1,020 hrs',
  cupoTotal: 25,
  imagen: '/imagenes/Carreras/Corte y confeccion.jpg',
  summary:
    'Diseño de moldes, patronaje industrial, confección de prendas de vestir, manejo de maquinaria pesada y control de calidad textil.',
  modules: [
    'Trazado, patronaje plano y escalado de patrones para prendas de damas, caballeros y niños.',
    'Operación, enhebrado y calibración de maquinaria industrial: recta, remalladora, recubridora y collaretera.',
    'Confección de ropa deportiva, uniformes escolares, pantalones, camisas y vestidos.',
    'Técnicas de control de calidad textil, ojales, pegado de botones y acabados profesionales.',
    'Costeo de insumos textiles y gestión de talleres de confección a pequeña y mediana escala.',
  ],
  laboral:
    'Talleres de confección textil, fábricas de uniformes institucionales, empresas de ropa deportiva, microempresas de confección a pedido y emprendimiento independiente con taller propio.',
};

export const CAREER_ESTILISMO: Career = {
  id: 'estilismo-avanzado',
  routeSlug: 'estilismo',
  numero: 7,
  nombre: 'Estilismo (Imagen Personal Avanzada)',
  category: 'belleza',
  badge: 'Belleza',
  icono: 'fa-wand-magic-sparkles',
  materialIcon: 'face',
  horas: '1,020 hrs',
  cupoTotal: 25,
  imagen: '/imagenes/galeria/slider4-estilismo.webp',
  summary:
    'Coloración técnica, mechas y visagismo, maquillaje profesional para eventos, consultoría y diseño integral de la imagen personal.',
  modules: [
    'Colorimetría de alta precisión: balayage, babylights, platinados y corrección de color.',
    'Tratamientos capilares avanzados de reconstrucción molecular y alisados permanentes orgánicos.',
    'Maquillaje profesional HD: novias, quinceañeras, eventos sociales y fotografía publicitaria.',
    'Asesoría de imagen integral, visagismo, morfología facial y etiqueta.',
    'Administración, marketing digital para salones de belleza y atención premium.',
  ],
  laboral:
    'Salones de belleza de alta gama, estudios de fotografía y productoras de televisión, asesoría independiente a figuras públicas, spas y centros de imagen integral.',
};

export const CAREER_PANADERIA_PASTELERIA: Career = {
  id: 'panaderia-pasteleria',
  routeSlug: 'panaderia-pasteleria',
  numero: 8,
  nombre: 'Panadería y Pastelería',
  category: 'gastronomia',
  badge: 'Gastronomía',
  icono: 'fa-bread-slice',
  materialIcon: 'bakery_dining',
  horas: '1,020 hrs',
  cupoTotal: 25,
  imagen: '/imagenes/Carreras/Pastelería Fina.jpg',
  summary:
    'Producción artesanal e industrial de panes tradicionales y comerciales, bollería fina, masas leudadas y bases reposteras de alta rotación.',
  modules: [
    'Técnicas de fermentación, amasado, formado y horneado de panes clásicos y andinos.',
    'Elaboración del tradicional pan Chapla ayacuchano, panes integrales y panes enriquecidos con quinua y kiwicha.',
    'Bollería dulce y salada: croissants, empanadas, cachitos y masa de hojaldre.',
    'Pastelería básica comercial: queques esponjosos, piononos, alfajores y tartas clásicas.',
    'Higiene industrial, control de mermas y costos de panificación.',
  ],
  laboral:
    'Panificadoras industriales, panaderías de barrio, cafeterías gourmet, supermercados regionales o apertura de una panadería-cafetería propia con valor artesanal.',
};

export const CAREER_PASTELERIA_FINA: Career = {
  id: 'pasteleria-fina',
  routeSlug: 'pasteleria-fina',
  numero: 9,
  nombre: 'Pastelería Fina',
  category: 'gastronomia',
  badge: 'Gastronomía',
  icono: 'fa-cake-candles',
  materialIcon: 'cake',
  horas: '1,020 hrs',
  cupoTotal: 25,
  imagen: '/imagenes/Carreras/Pastelería Fina.jpg',
  summary:
    'Repostería creativa de autor, chocolatería fina templada, modelado artístico en fondant y montaje de mesas dulces temáticas para eventos.',
  modules: [
    'Técnicas avanzadas de bombonería, templado de chocolate de cobertura y bombones rellenos.',
    'Decoración artística de tortas en fondant, técnicas de drapeado, encajes comestibles y flores de azúcar.',
    'Postres al plato, mousses gourmet, cheesecakes de autor con frutos nativos y macarons.',
    'Montaje, montaje temático y preservación de mesas de dulces y bocaditos finos para eventos.',
    'Costeo de productos de lujo repostero y catálogo digital de productos.',
  ],
  laboral:
    'Empresas de eventos y wedding planners, pastelerías gourmet, hoteles de lujo, servicio de catering para eventos corporativos y negocios de pastelería personalizada a pedido por redes sociales.',
};

export const CAREER_AUXILIAR_ADMINISTRATIVO: Career = {
  id: 'auxiliar-administrativo',
  routeSlug: 'auxiliar-administrativo',
  numero: 10,
  nombre: 'Auxiliar Administrativo',
  category: 'servicios',
  badge: 'Gestión',
  icono: 'fa-folder-tree',
  materialIcon: 'badge',
  horas: '1,020 hrs',
  cupoTotal: 30,
  imagen:
    'https://lh3.googleusercontent.com/aida-public/AB6AXuDMlL5AiiSJW3PC1aCioGVEKPKMj_rARVh0vNFMoJ-EWFdgPzfl4RB-zoFTrmzO4x3KgdYI1MT9aUyNu_LZDj_DkKBn6BKtGY4jRG3g2eKOQIRgdwg90jUYbdcTmUxafmFdkHQP3EhrBXvAPbWpZRPP-SWKUmHOQONvQBsopiCIQtMtyHyc10C2GLBTPMSV5Zdy2d46qc4gW3sdAE_4JRyDLWG8RGgrXbp9QzV1rrucmA892WpAZMSzcA',
  summary:
    'Gestión documental digital y física, archivo normado, software administrativo contable, redacción ejecutiva y atención de soporte en oficina.',
  modules: [
    'Redacción de documentos comerciales y oficiales: cartas, oficios, memorándums e informes según normas.',
    'Técnicas de digitación rápida, archivo documentario físico y organización de repositorios en la nube.',
    'Gestión de caja chica, control de inventario de suministros y facturación electrónica.',
    'Atención y servicio de calidad al cliente y protocolos de recepción presencial y telefónica.',
    'Software de soporte administrativo (Hojas de cálculo para reportes, ERPs básicos y bases de datos).',
  ],
  laboral:
    'Oficinas gubernamentales (UGEL, Municipalidades, Direcciones Regionales), empresas comerciales de Huamanga, notarías, estudios contables, entidades financieras y clínicas médicas.',
};

const RAW_OFFICIAL_CAREERS: Career[] = [
  CAREER_SISTEMAS_ELECTRONICOS,
  CAREER_PLATAFORMAS_TI,
  CAREER_PELUQUERIA_BARBERIA,
  CAREER_CUIDADOS_NINO_ADULTO,
  CAREER_COCINA_GASTRONOMIA,
  CAREER_CONFECCION_TEXTIL,
  CAREER_ESTILISMO,
  CAREER_PANADERIA_PASTELERIA,
  CAREER_PASTELERIA_FINA,
  CAREER_AUXILIAR_ADMINISTRATIVO,
];

export const OFFICIAL_CAREERS: Career[] = RAW_OFFICIAL_CAREERS.map((career) => {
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
