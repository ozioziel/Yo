import { renderToString } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom';
import { AppRoutes } from './App';
import RelaxFallback from './pages/RelaxFallback';
import { normalizePath, OG_IMAGE, routeMeta, STATIC_ROUTES } from './site/seo';
import { PHOTOS } from './data/photoIndex';
import { PROJECTS } from './data/projects';
import { SITE_URL } from './data/contact';

/** Used only by scripts/prerender.mjs at build time. */
export function render(url: string) {
  const html = renderToString(
    <StaticRouter location={url}>
      <AppRoutes relax={<RelaxFallback />} />
    </StaticRouter>,
  );
  return { html, meta: routeMeta(url) };
}

export const routes = STATIC_ROUTES;

export interface SitemapImage {
  loc: string;
  title: string;
  caption: string;
}

const abs = (src: string) => (src.startsWith('http') ? src : `${SITE_URL}${src}`);

/** Images listed in sitemap.xml for each route (Google Images). Only confirmed photos. */
export function sitemapImages(url: string): SitemapImage[] {
  const path = normalizePath(url);
  const confirmed = PHOTOS.filter(p => p.verification === 'confirmada');
  // only the portraits that the Inicio really shows
  const portraits = confirmed.filter(p => p.id === 'retrato-01' || p.id === 'retrato-01-recorte');
  const og: SitemapImage = { loc: OG_IMAGE, title: 'Oziel Rodman Ramos Torrez', caption: 'Oziel Ramos Torrez · desarrollador full stack, páginas web y edición de video' };
  if (path === '/') return [og, ...portraits.map(p => ({ loc: abs(p.src), title: 'Oziel Ramos Torrez', caption: p.alt }))];
  if (path === '/sobre-mi') return confirmed.filter(p => p.id !== 'retrato-01-duotono').map(p => ({ loc: abs(p.src), title: `Oziel Ramos Torrez · ${p.event}`, caption: p.alt }));
  if (path === '/proyectos')
    return PROJECTS.flatMap(pr =>
      pr.media
        .filter(m => m.type === 'image' && m.src.startsWith('/'))
        .map(m => ({ loc: abs(m.src), title: `${pr.name} · proyecto de Oziel Ramos Torrez`, caption: m.alt })),
    );
  return [];
}
