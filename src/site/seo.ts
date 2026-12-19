import { PERSON, SAME_AS, SITE_URL } from '../data/contact';
import { SERVICES, serviceBySlug } from '../data/services';
import { PHOTOS } from '../data/photoIndex';

/**
 * One table of head metadata per public route. Used by the client (navigation)
 * and by scripts/prerender.mjs (static HTML for crawlers).
 */
export interface RouteMeta {
  path: string;
  title: string;
  description: string;
  image: string;
  imageAlt: string;
  type: 'website' | 'profile' | 'article';
  jsonLd: object[];
  /** pages that must not be indexed (none today) */
  noindex?: boolean;
}

export const PORTRAIT_URL = `${SITE_URL}/images/portraits/oziel-ramos-torrez-retrato-01.webp`;
export const OG_IMAGE = `${SITE_URL}/og-oziel-ramos-torrez.jpg`;
const PERSON_ID = `${SITE_URL}/#person`;
const WEBSITE_ID = `${SITE_URL}/#website`;

/** Portraits of Oziel, with the same URLs the pages and the sitemap use. */
const portraitsLd = () =>
  PHOTOS.filter(p => /^retrato-0\d$/.test(p.id) && p.verification === 'confirmada').map(p => ({
    '@type': 'ImageObject',
    '@id': `${SITE_URL}${p.src}`,
    url: `${SITE_URL}${p.src}`,
    contentUrl: `${SITE_URL}${p.src}`,
    width: p.width,
    height: p.height,
    name: 'Oziel Rodman Ramos Torrez',
    caption: p.alt,
  }));

export const personLd = () => ({
  '@type': 'Person',
  '@id': PERSON_ID,
  name: PERSON.name,
  givenName: PERSON.givenName,
  familyName: PERSON.familyName,
  alternateName: PERSON.alternateNames,
  url: `${SITE_URL}/sobre-mi`,
  image: portraitsLd(),
  jobTitle: 'Desarrollador de software full stack',
  description:
    'Desarrollador de software full stack de La Paz, Bolivia: páginas web, software a medida, diseño UI/UX, edición de video, backend, cloud y chatbots con IA.',
  email: `mailto:${PERSON.email}`,
  telephone: '+59178831211',
  address: { '@type': 'PostalAddress', addressLocality: 'La Paz', addressCountry: 'BO' },
  alumniOf: { '@type': 'CollegeOrUniversity', name: 'Universidad Católica Boliviana "San Pablo"', sameAs: 'https://lpz.ucb.edu.bo/' },
  knowsAbout: ['Desarrollo web', 'Creación de páginas web', 'React', 'TypeScript', 'Node.js', 'NestJS', 'PostgreSQL', 'Flutter', 'Python', 'Edición de video', 'Diseño UI/UX', 'Inteligencia artificial', 'RAG', 'Docker', 'Stellar'],
  award: [
    '1.er lugar — InnovaHack Santa Cruz 2026 (equipo NexoLab)',
    '1.er lugar entre 46 egresados — Stellar Elite Bolivia 2026 (Workville)',
    'Ganador de categoría — Ideatón Stellar Bolivia 2026 (Tilca Go!)',
    '2.º lugar — GUILD Game Jam 2026 (Artika, Lifetime Sentence)',
    '2.º lugar — Hackathon de Innovación Digital Ipas Bolivia 2026',
    '2.º lugar — FUNCTEC 2024 (Mathville)',
  ],
  sameAs: SAME_AS,
});

const websiteLd = () => ({
  '@type': 'WebSite',
  '@id': WEBSITE_ID,
  url: `${SITE_URL}/`,
  name: 'Oziel Ramos Torrez',
  alternateName: ['Oziel', 'Oziel Rodman Ramos Torrez', 'oziel.dev'],
  inLanguage: 'es',
  publisher: { '@id': PERSON_ID },
});

const breadcrumb = (items: [string, string][]) => ({
  '@type': 'BreadcrumbList',
  itemListElement: items.map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: `${SITE_URL}${path}` })),
});

const graph = (...nodes: object[]) => [{ '@context': 'https://schema.org', '@graph': nodes }];

const offerCatalog = () => ({
  '@type': 'ProfessionalService',
  '@id': `${SITE_URL}/#servicios`,
  name: 'Oziel Ramos Torrez — desarrollo de software, páginas web y edición de video',
  url: `${SITE_URL}/`,
  image: OG_IMAGE,
  telephone: '+59178831211',
  email: PERSON.email,
  areaServed: [{ '@type': 'Country', name: 'Bolivia' }, { '@type': 'Place', name: 'Remoto, todo el mundo' }],
  address: { '@type': 'PostalAddress', addressLocality: 'La Paz', addressCountry: 'BO' },
  founder: { '@id': PERSON_ID },
  hasOfferCatalog: {
    '@type': 'OfferCatalog',
    name: 'Servicios',
    itemListElement: SERVICES.map(s => ({
      '@type': 'Offer',
      itemOffered: { '@type': 'Service', name: s.title, url: `${SITE_URL}/servicios/${s.slug}`, description: s.pitch },
    })),
  },
});

export const STATIC_ROUTES = ['/', '/sobre-mi', '/proyectos', '/contacto', '/relax-zone', ...SERVICES.map(s => `/servicios/${s.slug}`)];

export function normalizePath(pathname: string) {
  const p = pathname.replace(/\/+$/, '') || '/';
  if (p === '/portafolio') return '/proyectos';
  return p;
}

export function routeMeta(pathname: string): RouteMeta {
  const path = normalizePath(pathname);
  const base = { image: OG_IMAGE, imageAlt: 'Oziel Rodman Ramos Torrez, desarrollador de software full stack', type: 'website' as const };
  if (path === '/') {
    return {
      ...base,
      path,
      title: 'Oziel Ramos Torrez · Creación de páginas web, software a medida y edición de video',
      description:
        'Oziel Rodman Ramos Torrez, desarrollador full stack de La Paz, Bolivia: creación de páginas web, software a medida, diseño UI/UX, edición de video, ERP/CRM, cloud y chatbots con IA. Proyectos premiados y trabajo remoto.',
      jsonLd: graph(websiteLd(), personLd(), offerCatalog()),
    };
  }
  if (path === '/sobre-mi') {
    return {
      ...base,
      path,
      type: 'profile',
      image: PORTRAIT_URL,
      imageAlt: 'Retrato de Oziel Rodman Ramos Torrez',
      title: 'Sobre mí · Oziel Rodman Ramos Torrez | Trayectoria, premios y fotos',
      description:
        'Quién es Oziel Rodman Ramos Torrez (Oziel Ramos): estudiante de Ingeniería de Sistemas en la UCB, desarrollador full stack, ganador de InnovaHack 2026 y Stellar Elite Bolivia 2026. Trayectoria, premios, fotos y contacto.',
      jsonLd: graph(
        websiteLd(),
        {
          '@type': 'ProfilePage',
          '@id': `${SITE_URL}/sobre-mi#profilepage`,
          url: `${SITE_URL}/sobre-mi`,
          name: 'Sobre mí · Oziel Rodman Ramos Torrez',
          inLanguage: 'es',
          dateModified: '2026-12-19',
          isPartOf: { '@id': WEBSITE_ID },
          mainEntity: { '@id': PERSON_ID },
          primaryImageOfPage: { '@id': PORTRAIT_URL },
        },
        personLd(),
        breadcrumb([['Inicio', '/'], ['Sobre mí', '/sobre-mi']]),
      ),
    };
  }
  if (path === '/proyectos') {
    return {
      ...base,
      path,
      title: 'Mis proyectos | Oziel Ramos Torrez · Workville, Tilca Go!, HyperFlow, Lifetime Sentence',
      description:
        'Universo de proyectos de Oziel Rodman Ramos Torrez: Workville (1.er lugar Stellar Elite), Tilca Go! (Ideatón Stellar), HyperFlow (InnovaHack), Lifetime Sentence (GUILD Game Jam), MAPIA, PenguinGraph y más, con demos y código.',
      jsonLd: graph(websiteLd(), personLd(), breadcrumb([['Inicio', '/'], ['Proyectos', '/proyectos']])),
    };
  }
  if (path === '/contacto') {
    return {
      ...base,
      path,
      title: 'Contacto · Oziel Ramos Torrez | WhatsApp, correo y redes',
      description: 'Escríbele a Oziel Rodman Ramos Torrez por WhatsApp (+591 78831211) o correo (roziel147@gmail.com) para tu página web, sistema, video o chatbot. La Paz, Bolivia y remoto.',
      jsonLd: graph(websiteLd(), personLd(), { '@type': 'ContactPage', url: `${SITE_URL}/contacto`, about: { '@id': PERSON_ID } }),
    };
  }
  if (path === '/relax-zone') {
    return {
      ...base,
      path,
      title: 'Relax Zone · mis pingüinos | Oziel Ramos Torrez',
      description: 'Relax Zone: un pequeño mundo interactivo de pingüinos creado por Oziel Rodman Ramos Torrez con React y Phaser. Arrastra pingüinos, cambia la estación y corta la cuerda.',
      jsonLd: graph(websiteLd()),
    };
  }
  const m = path.match(/^\/servicios\/([a-z0-9-]+)$/);
  const service = m ? serviceBySlug(m[1]) : undefined;
  if (service) {
    return {
      ...base,
      path,
      title: service.seoTitle,
      description: service.seoDescription,
      jsonLd: graph(
        websiteLd(),
        {
          '@type': 'Service',
          name: service.title,
          serviceType: service.label,
          description: service.seoDescription,
          url: `${SITE_URL}${path}`,
          provider: { '@id': PERSON_ID },
          areaServed: ['Bolivia', 'Remoto'],
        },
        personLd(),
        breadcrumb([['Inicio', '/'], ['Servicios', '/#servicios'], [service.label, path]]),
        {
          '@type': 'FAQPage',
          mainEntity: service.faq.map(f => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
        },
      ),
    };
  }
  return {
    ...base,
    path,
    noindex: true,
    title: 'Página no encontrada · Oziel Ramos Torrez',
    description: 'Esta página no existe. Vuelve al inicio del portafolio de Oziel Rodman Ramos Torrez.',
    jsonLd: [],
  };
}
