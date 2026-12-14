import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { PERSON, SOCIALS } from '../data/contact';
import { SERVICES } from '../data/services';
import BrandIcon from './BrandIcon';

export const NAV = [
  { to: '/', label: 'Inicio', end: true },
  { to: '/sobre-mi', label: 'Sobre mí' },
  { to: '/proyectos', label: 'Proyectos' },
  { to: '/contacto', label: 'Contacto' },
  { to: '/relax-zone', label: 'Relax Zone' },
];

function SiteHeader() {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  useEffect(() => setOpen(false), [pathname]);
  return (
    <header className="site-header" data-open={open}>
      <Link to="/" className="site-brand" aria-label="Oziel Rodman Ramos Torrez, inicio">
        <span className="site-brand-mark" aria-hidden="true">
          O
        </span>
        <span className="site-brand-name">Oziel Ramos Torrez</span>
      </Link>
      <button className="site-menu" aria-expanded={open} aria-controls="site-nav" onClick={() => setOpen(v => !v)}>
        <span className="sr-only">{open ? 'Cerrar menú' : 'Abrir menú'}</span>
        <span aria-hidden="true" />
        <span aria-hidden="true" />
      </button>
      <nav id="site-nav" className="site-nav" aria-label="Principal">
        {NAV.map(item => (
          <NavLink key={item.to} to={item.to} end={item.end} className={({ isActive }) => (isActive ? 'is-active' : undefined)}>
            {item.label}
          </NavLink>
        ))}
      </nav>
    </header>
  );
}

function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="site-footer-top">
        <p className="site-footer-claim">
          Páginas web, sistemas, video e inteligencia artificial,
          <br />
          <em>desde La Paz para cualquier parte del mundo.</em>
        </p>
        <ul className="site-footer-social" aria-label="Redes y contacto">
          {SOCIALS.map(s => (
            <li key={s.id}>
              <a href={s.href} {...(s.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})} style={{ ['--brand' as string]: s.color }}>
                <BrandIcon id={s.id} size={22} />
                <span>{s.label}</span>
              </a>
            </li>
          ))}
        </ul>
      </div>
      <div className="site-footer-grid">
        <nav aria-label="Secciones">
          <h2>Secciones</h2>
          {NAV.map(n => (
            <Link key={n.to} to={n.to}>
              {n.label}
            </Link>
          ))}
        </nav>
        <nav aria-label="Servicios">
          <h2>Servicios</h2>
          {SERVICES.map(s => (
            <Link key={s.slug} to={`/servicios/${s.slug}`}>
              {s.title}
            </Link>
          ))}
        </nav>
        <div>
          <h2>Contacto</h2>
          <a href={PERSON.phoneHref}>{PERSON.phone}</a>
          <a href={PERSON.emailHref}>{PERSON.email}</a>
          <p>
            {PERSON.city}, {PERSON.country} · trabajo remoto
          </p>
        </div>
      </div>
      <p className="site-footer-legal">
        © 2026 {PERSON.name}. Oziel Ramos Torrez · desarrollador de software, diseñador y editor de video.
      </p>
    </footer>
  );
}

export default function SiteLayout() {
  return (
    <div className="site">
      <a className="skip-link" href="#contenido">
        Saltar al contenido
      </a>
      <SiteHeader />
      <main id="contenido">
        <Outlet />
      </main>
      <SiteFooter />
    </div>
  );
}
