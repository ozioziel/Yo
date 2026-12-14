import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { SITE_URL } from '../data/contact';
import { routeMeta } from './seo';

function setMeta(attr: 'name' | 'property', key: string, value: string) {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.content = value;
}

/**
 * Keeps <head> in sync on client-side navigation. The first load already has
 * the right tags (prerendered); this mirrors scripts/prerender.mjs.
 */
export default function HeadManager() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    const meta = routeMeta(pathname);
    const url = SITE_URL + (meta.path === '/' ? '/' : meta.path);
    document.title = meta.title;
    setMeta('name', 'description', meta.description);
    setMeta('name', 'robots', meta.noindex ? 'noindex, follow' : 'index, follow, max-image-preview:large');
    setMeta('property', 'og:title', meta.title);
    setMeta('property', 'og:description', meta.description);
    setMeta('property', 'og:url', url);
    setMeta('property', 'og:type', meta.type);
    setMeta('property', 'og:image', meta.image);
    setMeta('property', 'og:image:alt', meta.imageAlt);
    setMeta('name', 'twitter:title', meta.title);
    setMeta('name', 'twitter:description', meta.description);
    setMeta('name', 'twitter:image', meta.image);
    let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!link) {
      link = document.createElement('link');
      link.rel = 'canonical';
      document.head.appendChild(link);
    }
    link.href = url;
    document.head.querySelectorAll('script[data-ld]').forEach(s => s.remove());
    for (const block of meta.jsonLd) {
      const s = document.createElement('script');
      s.type = 'application/ld+json';
      s.dataset.ld = '1';
      s.textContent = JSON.stringify(block);
      document.head.appendChild(s);
    }
    document.documentElement.dataset.route = meta.path === '/' ? 'inicio' : meta.path.split('/')[1] || 'inicio';
  }, [pathname]);

  useEffect(() => {
    if (hash) {
      const el = document.getElementById(decodeURIComponent(hash.slice(1)));
      if (el) {
        requestAnimationFrame(() => el.scrollIntoView({ behavior: 'smooth', block: 'start' }));
        return;
      }
    }
    window.scrollTo(0, 0);
  }, [pathname, hash]);

  return null;
}
