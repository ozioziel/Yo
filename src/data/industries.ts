/**
 * Third section of Inicio (master doc §8): cinematic commercial scenes that sell
 * "we adapt to your business". Never framed as "examples".
 */
export type IndustryId = 'cafe' | 'skincare' | 'restaurante' | 'academia' | 'gimnasio' | 'musica';

export interface Industry {
  id: IndustryId;
  label: string;
  /** big line over the scene */
  headline: string;
  /** what we build for this kind of business */
  build: string[];
  /** pre-filled WhatsApp text */
  whatsapp: string;
  /** duration of the cinematic sequence (s) */
  duration: number;
  palette: { bg: string; ink: string; accent: string };
  font: string;
  /** advertising techniques referenced (documented in docs/portfolio-v2/INDUSTRIES_RESEARCH.md) */
  references: string;
}

export const INDUSTRIES: Industry[] = [
  {
    id: 'cafe',
    label: 'Cafetería',
    headline: 'Que tu café se sienta antes de probarlo.',
    build: ['Menú digital con fotos que abren el apetito', 'Pedidos y reservas desde el celular', 'Programa de puntos para clientes frecuentes'],
    whatsapp: 'Hola Oziel, tengo una cafetería y quiero una experiencia digital como la de tu portafolio.',
    duration: 14,
    palette: { bg: '#120a06', ink: '#fbefe2', accent: '#d9a066' },
    font: "'Fraunces Variable', Georgia, serif",
    references: 'Macro de grano, vertido en cámara lenta, luz cálida de contra, contrapicado del producto, sonido ASMR de gotas.',
  },
  {
    id: 'skincare',
    label: 'Skincare',
    headline: 'Limpio, fresco y claro, como tu marca.',
    build: ['Tienda en línea con fichas de producto', 'Diagnóstico de piel guiado', 'Suscripciones y recordatorios de rutina'],
    whatsapp: 'Hola Oziel, tengo una marca de skincare y quiero una experiencia digital como la de tu portafolio.',
    duration: 13,
    palette: { bg: '#eef5f3', ink: '#14302b', accent: '#79c7b5' },
    font: "'Inter Tight Variable', system-ui, sans-serif",
    references: 'Luz difusa high-key, vidrio con refracción, gotas en cámara lenta, niebla fina y fondo pastel.',
  },
  {
    id: 'restaurante',
    label: 'Restaurante',
    headline: 'Fuego, sartén y una mesa que se reserva sola.',
    build: ['Carta digital y reservas en línea', 'Pedidos para llevar y delivery', 'Panel de cocina y control de mesas'],
    whatsapp: 'Hola Oziel, tengo un restaurante y quiero una experiencia digital como la de tu portafolio.',
    duration: 14,
    palette: { bg: '#070504', ink: '#fff1e0', accent: '#ff7a1a' },
    font: "'Bodoni Moda Variable', Didot, serif",
    references: 'Low-key, contraluz naranja del fuego, humo y brasas, cámara lenta del sartén y sonido de chisporroteo.',
  },
  {
    id: 'academia',
    label: 'Academia',
    headline: 'Aprender se ve así de claro.',
    build: ['Plataforma de cursos con avance por alumno', 'Inscripciones y pagos en línea', 'Certificados y aula virtual'],
    whatsapp: 'Hola Oziel, tengo una academia y quiero una experiencia digital como la de tu portafolio.',
    duration: 12,
    palette: { bg: '#0b1630', ink: '#f6f1e4', accent: '#f2c14e' },
    font: "'Fraunces Variable', Georgia, serif",
    references: 'Luz de mañana, libros apilados, trazos que se dibujan solos, ritmo pausado y tipografía editorial.',
  },
  {
    id: 'gimnasio',
    label: 'Gimnasio',
    headline: 'Disciplina que se nota en cada repetición.',
    build: ['Membresías y pagos recurrentes', 'Reservas de clases y entrenadores', 'Seguimiento de progreso del socio'],
    whatsapp: 'Hola Oziel, tengo un gimnasio y quiero una experiencia digital como la de tu portafolio.',
    duration: 11,
    palette: { bg: '#050505', ink: '#f4f4f4', accent: '#c6ff3d' },
    font: "'Anton', Impact, sans-serif",
    references: 'Cortes rápidos, impactos con polvo de magnesio, luz dura lateral, latido en el sonido.',
  },
  {
    id: 'musica',
    label: 'Tienda de música',
    headline: 'Una tienda que suena cuando entras.',
    build: ['Catálogo de instrumentos con búsqueda', 'Reservas de clases y ensayos', 'Ventas en línea con envío'],
    whatsapp: 'Hola Oziel, tengo una tienda de música e instrumentos y quiero una experiencia digital como la de tu portafolio.',
    duration: 13,
    palette: { bg: '#071214', ink: '#f2efe9', accent: '#ff9a3c' },
    font: "'Bodoni Moda Variable', Didot, serif",
    references: 'Luces de escenario teal/naranja, vinilo girando, cuerdas que vibran, ecualizador reactivo.',
  },
];
