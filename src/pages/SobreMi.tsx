import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { PERSON, SOCIALS } from '../data/contact';
import { PASSIONS } from '../data/milestones';
import { PORTRAIT_CUTOUT } from '../data/photoIndex';
import BrandIcon from '../site/BrandIcon';
import AwardsGallery from './sobre-mi/AwardsGallery';
import Timeline from './sobre-mi/Timeline';
import PersonalGallery from './sobre-mi/PersonalGallery';

/** `/sobre-mi` — editorial, cinematic profile (master doc §10). */
export default function SobreMi() {
  const hero = useRef<HTMLElement>(null);

  // portrait and monumental type drift apart while scrolling out of the hero
  useEffect(() => {
    const el = hero.current!;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let raf = 0;
    const onScroll = () => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        const k = Math.min(1, Math.max(0, window.scrollY / el.offsetHeight));
        el.style.setProperty('--k', k.toFixed(4));
      });
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <div className="page page-about">
      <section className="ab-hero" ref={hero} aria-labelledby="ab-h1">
        <div className="ab-grain" aria-hidden="true" />
        <p className="ab-hero-kicker">Sobre mí · La Paz, Bolivia</p>
        <h1 id="ab-h1" className="ab-h1">
          <span className="ab-mega" data-text="Oziel">
            Oziel
          </span>
          <span className="ab-rest">Rodman Ramos Torrez</span>
        </h1>
        <img
          className="ab-portrait"
          src={PORTRAIT_CUTOUT.src}
          width={PORTRAIT_CUTOUT.width}
          height={PORTRAIT_CUTOUT.height}
          alt={PORTRAIT_CUTOUT.alt}
          fetchPriority="high"
          decoding="async"
        />
        <dl className="ab-meta">
          <div>
            <dt>Hago</dt>
            <dd>Software full stack, diseño UI/UX y edición de video</dd>
          </div>
          <div>
            <dt>Estudio</dt>
            <dd>Ingeniería de Sistemas, Universidad Católica Boliviana</dd>
          </div>
          <div>
            <dt>Premios</dt>
            <dd>3 primeros lugares · 3 segundos lugares</dd>
          </div>
        </dl>
        <a href="#historia" className="ab-down" aria-label="Bajar a mi historia">
          ↓
        </a>
      </section>

      <section id="historia" className="ab-bio" aria-labelledby="ab-bio-title">
        <p className="ab-kicker">(01) — Quién soy</p>
        <h2 id="ab-bio-title" className="ab-bio-title">
          Construyo cosas que la gente usa, <em>y me gusta que se sientan bien.</em>
        </h2>
        <div className="ab-bio-cols">
          <p>
            Me llamo <strong>{PERSON.name}</strong>. Estudio Ingeniería de Sistemas en la Universidad Católica Boliviana «San Pablo» en La Paz, y trabajo como desarrollador
            full stack, diseñador de interfaces y editor de video. Hago páginas web, aplicaciones móviles, sistemas a medida, backends y asistentes con inteligencia
            artificial, y me encargo de que lleguen a producción.
          </p>
          <p>
            Antes del código hubo ajedrez, ciencia, poesía, artes marciales y un cubo de Rubik que terminé enseñando. Esa mezcla está en todo lo que hago: disciplina para
            terminar, paciencia para explicar y un pingüino que se cuela en cada proyecto. En hackatones trabajo en equipo y lo cuento así: los premios son del equipo.
          </p>
        </div>
      </section>

      <AwardsGallery />
      <Timeline />
      <PersonalGallery />

      <section className="ab-passions" aria-labelledby="ab-passions-title">
        <p className="ab-kicker">(05) — Fuera de la pantalla</p>
        <h2 id="ab-passions-title" className="ab-passions-title">Lo que me formó</h2>
        <ul>
          {PASSIONS.map((p, i) => (
            <li key={p.title}>
              <span className="ab-passion-n">{String(i + 1).padStart(2, '0')}</span>
              <strong>{p.title}</strong>
              <span>{p.text}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="ab-social" aria-labelledby="ab-social-title">
        <p className="ab-kicker">(06) — Redes y contacto</p>
        <h2 id="ab-social-title" className="ab-social-title">
          Encuéntrame <em>en todas partes.</em>
        </h2>
        <ul className="ab-social-grid">
          {SOCIALS.map(s => (
            <li key={s.id}>
              <a href={s.href} {...(s.external ? { target: '_blank', rel: 'me noopener noreferrer' } : {})} style={{ ['--brand' as string]: s.color }}>
                <BrandIcon id={s.id} size={34} />
                <span className="ab-social-label">{s.label}</span>
                <span className="ab-social-handle">{s.handle}</span>
              </a>
            </li>
          ))}
        </ul>
        <Link to="/contacto" className="ab-social-cta">
          Cuéntame tu proyecto →
        </Link>
      </section>
    </div>
  );
}
