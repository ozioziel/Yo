import { Link, useParams } from 'react-router-dom';
import { SERVICES, serviceBySlug } from '../data/services';
import { projectBySlug } from '../data/projects';
import { whatsappLink } from '../data/contact';
import NotFound from './NotFound';

/** `/servicios/:slug` — a real landing per service, written for people and search engines. */
export default function Servicio() {
  const { slug = '' } = useParams();
  const s = serviceBySlug(slug);
  if (!s) return <NotFound />;
  const proofs = s.proof.map(projectBySlug).filter(Boolean);
  const others = SERVICES.filter(x => x.id !== s.id);
  const style = {
    ['--svc-bg-a' as string]: s.theme.bg[0],
    ['--svc-bg-b' as string]: s.theme.bg[1],
    ['--svc-ink' as string]: s.theme.ink,
    ['--svc-muted' as string]: s.theme.muted,
    ['--svc-accent' as string]: s.theme.accent,
    ['--svc-font' as string]: s.theme.font,
  };
  return (
    <div className="page page-service" style={style} data-style={s.theme.titleStyle}>
      <nav className="sv-crumbs" aria-label="Ruta">
        <Link to="/">Inicio</Link> <span aria-hidden="true">/</span> <Link to="/#servicios">Servicios</Link> <span aria-hidden="true">/</span>{' '}
        <span aria-current="page">{s.label}</span>
      </nav>
      <header className="sv-hero">
        <p className="sv-kicker">Lo que hago por ti</p>
        <h1 className="sv-title">{s.title}</h1>
        <p className="sv-pitch">{s.pitch}</p>
        <div className="sv-actions">
          <a className="sv-cta" href={whatsappLink(`Hola Oziel, me interesa: ${s.title}.`)} target="_blank" rel="noopener noreferrer">
            Cotizar por WhatsApp ↗
          </a>
          <Link className="sv-ghost" to="/contacto">
            Otros medios de contacto
          </Link>
        </div>
      </header>

      <section className="sv-body" aria-labelledby="sv-what">
        <h2 id="sv-what">Cómo trabajo</h2>
        {s.body.map(p => (
          <p key={p}>{p}</p>
        ))}
      </section>

      <section className="sv-grid">
        <div>
          <h2>Qué recibes</h2>
          <ul className="sv-list">
            {s.deliverables.map(d => (
              <li key={d}>{d}</li>
            ))}
          </ul>
        </div>
        <div>
          <h2>Tecnologías</h2>
          <ul className="sv-chips">
            {s.stack.map(t => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        </div>
      </section>

      {proofs.length > 0 && (
        <section className="sv-proof" aria-labelledby="sv-proof-title">
          <h2 id="sv-proof-title">Proyectos que lo respaldan</h2>
          <ul>
            {proofs.map(p => (
              <li key={p!.slug} style={{ ['--pj' as string]: p!.color }}>
                <Link to={`/proyectos#${p!.slug}`}>
                  <strong>{p!.name}</strong>
                  <span>{p!.tagline}</span>
                  {p!.award && <em>★ {p!.award}</em>}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="sv-faq" aria-labelledby="sv-faq-title">
        <h2 id="sv-faq-title">Preguntas frecuentes</h2>
        {s.faq.map(f => (
          <details key={f.q}>
            <summary>{f.q}</summary>
            <p>{f.a}</p>
          </details>
        ))}
      </section>

      <nav className="sv-others" aria-label="Otros servicios">
        <h2>Otros servicios</h2>
        <ul>
          {others.map(o => (
            <li key={o.id}>
              <Link to={`/servicios/${o.slug}`}>{o.title}</Link>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
