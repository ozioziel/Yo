import raw from './photos.json';

export interface Photo {
  id: string;
  src: string;
  srcset: { src: string; w: number }[];
  /** ready for <img srcset> */
  srcsetAttr: string;
  width: number;
  height: number;
  alt: string;
  caption: string;
  event: string;
  eventSlug: string;
  year: number;
  date: string;
  category: 'retrato' | 'premiacion' | 'evento' | string;
  credit: string;
  evidenceUrl: string;
  verification: 'confirmada' | 'probable' | string;
}

/** Curated public photos (resources-private holds the originals and the review queue). */
export const PHOTOS: Photo[] = (raw as Omit<Photo, 'srcsetAttr'>[]).map(p => ({
  ...p,
  srcsetAttr: p.srcset.map(s => `${s.src} ${s.w}w`).join(', '),
}));

const norm = (s: string) => s.replace(/-bolivia(?=-\d{4}$)/, '').replace(/-la-paz(?=-\d{4}$)/, '');

/** Confirmed photos of an event, best (premiación) first. */
export function photosForEvent(slug: string) {
  return PHOTOS.filter(p => p.verification === 'confirmada' && (p.eventSlug === slug || norm(p.eventSlug) === norm(slug))).sort(
    (a, b) => Number(b.category === 'premiacion') - Number(a.category === 'premiacion'),
  );
}

export const PORTRAIT_CUTOUT = PHOTOS.find(p => p.id === 'retrato-01-recorte')!;
export const PORTRAIT_DUOTONE = PHOTOS.find(p => p.id === 'retrato-01-duotono')!;
