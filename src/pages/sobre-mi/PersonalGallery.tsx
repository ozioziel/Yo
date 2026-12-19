import { useEffect, useRef, useState } from 'react';
import { PHOTOS, type Photo } from '../../data/photoIndex';

/** Personal gallery with a lightbox. Only confirmed photos, with real alt text. */
export default function PersonalGallery() {
  const photos = PHOTOS.filter(p => p.verification === 'confirmada' && !p.id.includes('recorte') && !p.id.includes('duotono'));
  const [open, setOpen] = useState<number | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (open !== null && !d.open) d.showModal();
    if (open === null && d.open) d.close();
  }, [open]);

  const move = (dir: number) => setOpen(o => (o === null ? o : (o + dir + photos.length) % photos.length));
  const p: Photo | null = open === null ? null : photos[open];

  return (
    <section className="pg" aria-labelledby="pg-title">
      <div className="pg-head">
        <p className="ab-kicker">(04) — Galería</p>
        <h2 id="pg-title" className="pg-title">
          Momentos, <em>equipos y escenarios.</em>
        </h2>
      </div>
      <ul className="pg-grid">
        {photos.map((ph, i) => (
          <li key={ph.id} className="pg-item" data-shape={ph.width > ph.height * 1.2 ? 'wide' : ph.height > ph.width * 1.2 ? 'tall' : 'square'}>
            <button type="button" onClick={() => setOpen(i)} aria-label={`Ampliar: ${ph.alt}`}>
              <img
                src={ph.src}
                srcSet={ph.srcsetAttr}
                sizes="(max-width: 700px) 92vw, 400px"
                width={ph.width}
                height={ph.height}
                alt={ph.alt}
                loading="lazy"
                decoding="async"
              />
              <span className="pg-cap">{ph.category === 'retrato' ? 'Oziel Rodman Ramos Torrez' : ph.event}</span>
            </button>
          </li>
        ))}
      </ul>

      <dialog
        ref={dialog}
        className="pg-lightbox"
        onClose={() => setOpen(null)}
        onClick={e => e.target === e.currentTarget && setOpen(null)}
        onKeyDown={e => {
          if (e.key === 'ArrowRight') move(1);
          if (e.key === 'ArrowLeft') move(-1);
        }}
        aria-label="Foto ampliada"
      >
        {p && (
          <figure>
            <img src={p.src} srcSet={p.srcsetAttr} sizes="92vw" alt={p.alt} width={p.width} height={p.height} />
            <figcaption>
              <strong>{p.event}</strong> {p.caption && p.caption !== p.event ? `· ${p.caption}` : ''}
              {p.credit && <span className="pg-credit">Foto: {p.credit}</span>}
            </figcaption>
          </figure>
        )}
        <button type="button" className="pg-btn pg-prev" onClick={() => move(-1)} aria-label="Foto anterior">
          ←
        </button>
        <button type="button" className="pg-btn pg-next" onClick={() => move(1)} aria-label="Foto siguiente">
          →
        </button>
        <button type="button" className="pg-btn pg-close" onClick={() => setOpen(null)} aria-label="Cerrar">
          ✕
        </button>
      </dialog>
    </section>
  );
}
