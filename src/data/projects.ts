import { PROJECTS as LEGACY, type Project as LegacyProject } from '../pages/portfolio/projects';

/**
 * Projects for /proyectos. Texts come from each repository (pages/portfolio/
 * projects.ts, drafted from READMEs) plus the dossier; links are only shown
 * when public. `tryUrl` = verified deploy → big "Probar" button.
 * Media found by the research pass (public/media/projects/<slug>/) is merged
 * from projects.research.json when it exists.
 */
export type BodyKind =
  | 'terran'
  | 'gas'
  | 'lava'
  | 'ice'
  | 'graph'
  | 'cratered'
  | 'ringed'
  | 'pulsar'
  | 'trinary'
  | 'desert'
  | 'comet'
  | 'ocean'
  | 'nebula'
  | 'voxel'
  | 'asteroid';

export interface ProjectMediaItem {
  type: 'image' | 'video';
  src: string;
  poster?: string;
  alt: string;
}

export interface SiteProject {
  slug: string;
  name: string;
  tagline: string;
  summary: string[];
  highlights: string[];
  stack: string[];
  badges: string[];
  note?: string;
  award?: string;
  role?: string;
  team?: string;
  links: { label: string; href: string }[];
  tryUrl?: string;
  tryLabel?: string;
  color: string;
  body: BodyKind;
  year: string;
  media: ProjectMediaItem[];
}

const legacy = (repo: string): LegacyProject => LEGACY.find(p => p.repo === repo)!;

function from(repo: string, extra: Partial<SiteProject> & { slug: string; body: BodyKind; year: string }): SiteProject {
  const p = legacy(repo);
  return {
    name: p.name,
    tagline: p.tagline,
    summary: p.summary,
    highlights: p.highlights,
    stack: p.stack,
    badges: p.badges,
    note: p.note,
    links: p.links,
    color: p.color,
    media: (p.media ?? []).map(m => ({ type: m.type, src: m.src, alt: m.alt })),
    ...extra,
  };
}

const BASE: SiteProject[] = [
  from('Workville', {
    slug: 'myworkville',
    tryLabel: 'Probar Workville (testnet)',
    name: 'MyWorkville',
    body: 'terran',
    year: '2026',
    award: '1.er lugar entre 46 egresados · Stellar Élite Bolivia 2026',
    links: [{ label: 'Sitio de MyWorkville', href: 'https://myworkville.com/' }, ...legacy('Workville').links],
    badges: ['Stellar Testnet', 'Fundador'],
  }),
  from('Tilca-Go-', { slug: 'tilca-go', name: 'Tilca Go!', body: 'gas', year: '2026', award: 'Ganador de categoría · Stellar Ideathon 2026', tryUrl: 'https://tilcago.bell7738.com/', tryLabel: 'Probar Tilca Go! (testnet)' }),
  from('PortalHipermaxi-Frontend', {
    slug: 'hyperflow-asistente-maxi',
    name: 'HyperFlow · Asistente Maxi',
    body: 'ringed',
    year: '2026',
    team: 'NexoLab',
    award: '1.er lugar general InnovaHack Santa Cruz 2026 (equipo NexoLab)',
    note: 'Proyecto de equipo. El prototipo del hackatón evolucionó a HyperFlow; no implica adopción comercial confirmada.',
  }),
  {
    slug: 'lifetime-sentence',
    name: 'Lifetime Sentence',
    tagline: 'Videojuego creado en la GUILD Game Jam 2026 con el equipo Artika.',
    summary: [
      'Videojuego creado durante la GUILD Game Jam 2026 por el equipo Artika, publicado en itch.io desde la cuenta ozioziel.',
      'Obtuvo el segundo lugar de la jam, entregado el 21 de noviembre de 2026. Es un resultado de equipo.',
    ],
    highlights: ['Hecho en el tiempo límite de una game jam', 'Publicado y jugable en itch.io', 'Trabajo en equipo con Artika'],
    stack: ['Game jam', 'itch.io'],
    badges: ['2.º lugar GUILD Game Jam 2026'],
    award: '2.º lugar GUILD Game Jam 2026 (equipo Artika)',
    team: 'Artika',
    links: [{ label: 'Página en itch.io', href: 'https://ozioziel.itch.io/lifetime-sentence' }],
    tryUrl: 'https://ozioziel.itch.io/lifetime-sentence',
    tryLabel: 'Descargar en itch.io',
    color: '#ff5a4e',
    body: 'lava',
    year: '2026',
    media: [{ type: 'image', src: '/media/projects/lifetime-sentence/cover.webp', alt: 'Portada del juego Lifetime Sentence' }],
  },
  from('mapia', { slug: 'mapia', body: 'ice', year: '2025' }),
  from('PenguinGraph', {
    slug: 'penguingraph',
    body: 'graph',
    year: '2025',
  }),
  {
    slug: 'controlhand',
    name: 'ControlHand',
    tagline: 'Un auto físico que obedece a los gestos de tu mano.',
    summary: [
      'Prototipo de integración software y hardware: la cámara reconoce la mano con visión por computadora y cada gesto se convierte en una orden para un auto a escala.',
      'Una app en Flutter y un servicio en Python con OpenCV y MediaPipe interpretan los gestos; el auto, con Arduino, recibe las órdenes por Bluetooth.',
    ],
    highlights: ['Reconocimiento de gestos en tiempo real', 'Comunicación por Bluetooth con Arduino', 'App móvil de control'],
    stack: ['Flutter', 'Dart', 'Python', 'Flask', 'OpenCV', 'MediaPipe', 'Arduino', 'Bluetooth'],
    badges: ['Software + hardware'],
    note: 'Proyecto colaborativo; el repositorio está en la cuenta de un compañero.',
    links: [{ label: 'Código en GitHub', href: 'https://github.com/Holorololo/ControlHand' }],
    color: '#c9a27a',
    body: 'cratered',
    year: '2026',
    media: [],
  },
  from('Rag-PinguinoSabio', { slug: 'pinguino-sabio', body: 'pulsar', year: '2026' }),
  from('dawg', { slug: 'dawg', body: 'trinary', year: '2026' }),
  from('GeTa-Frontend', { slug: 'geta', body: 'desert', year: '2025' }),
  from('tic-network-hub', { slug: 'netscope-tic', body: 'comet', year: '2026' }),
  from('HuellitasFind-TecnologiasWeb', { slug: 'huellitasfind', body: 'ocean', year: '2025' }),
  from('Stellar-Build', { slug: 'stellar-build', body: 'nebula', year: '2026' }),
  from('PenguinArcade', { slug: 'penguinarcade', body: 'voxel', year: '2026' }),
  from('Lama', { slug: 'lama', body: 'asteroid', year: '2026' }),
];

// ---------------------------------------------------------------- research overlay

interface ResearchEntry {
  slug: string;
  tryUrl?: string | null;
  tryVerified?: boolean;
  links?: { label: string; href: string; status?: number }[];
  media?: ProjectMediaItem[];
  stack?: string[];
  role?: string;
}

const found = import.meta.glob<{ default: ResearchEntry[] | { projects: ResearchEntry[] } }>('./projects.research.json', { eager: true });
const research: ResearchEntry[] = (() => {
  const mod = Object.values(found)[0]?.default;
  if (!mod) return [];
  return Array.isArray(mod) ? mod : mod.projects ?? [];
})();

// the research used a few shorter slugs
const ALIAS: Record<string, string> = { workville: 'myworkville', hyperflow: 'hyperflow-asistente-maxi', 'penguin-arcade': 'penguinarcade' };
// a link that did not answer when checked (0, 404, 5xx) is not published; 999 = LinkedIn blocking bots
const alive = (l: { status?: number }) => l.status === undefined || l.status === 999 || (l.status >= 200 && l.status < 400);

// links checked as dead or private (docs/portfolio-v2/LINKS_REPORT.md)
const DEAD = new Set(['https://github.com/daniel69zz/hipermaxi_innova']);

export const PROJECTS: SiteProject[] = BASE.map(p0 => {
  const p = { ...p0, links: p0.links.filter(l => !DEAD.has(l.href)) };
  const r = research.find(x => (ALIAS[x.slug] ?? x.slug) === p.slug);
  if (!r) return p;
  const links = [...p.links];
  for (const l of r.links ?? [])
    if (alive(l) && !/^probar/i.test(l.label) && !links.some(x => x.href === l.href)) links.push({ label: l.label, href: l.href });
  return {
    ...p,
    links,
    media: r.media?.length ? [...r.media, ...p.media.filter(m => !r.media!.some(x => x.src === m.src))] : p.media,
    tryUrl: r.tryVerified === false ? undefined : (r.tryUrl ?? p.tryUrl) || undefined,
    role: r.role ?? p.role,
  };
});

export const projectBySlug = (slug: string) => PROJECTS.find(p => p.slug === slug);
