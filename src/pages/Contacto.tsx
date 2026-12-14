import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CLOSING_LINE, PERSON, SOCIALS, whatsappLink } from '../data/contact';
import { SERVICES } from '../data/services';
import BrandIcon from '../site/BrandIcon';

/**
 * `/contacto` — no backend: the brief is composed here and sent through the
 * visitor's own WhatsApp or e-mail app (nothing is stored by the site).
 */
export default function Contacto() {
  const [name, setName] = useState('');
  const [need, setNeed] = useState<string>(SERVICES[0].title);
  const [msg, setMsg] = useState('');
  const text = `Hola Oziel${name ? `, soy ${name}` : ''}. Me interesa: ${need}.${msg ? `\n\n${msg}` : ''}`;

  return (
    <div className="page page-contact">
      <header className="ct-hero">
        <p className="ct-kicker">Contacto</p>
        <h1 className="ct-title">
          Hablemos de tu <em>proyecto.</em>
        </h1>
        <p className="ct-line">{CLOSING_LINE}</p>
      </header>

      <div className="ct-grid">
        <form
          className="ct-form"
          onSubmit={e => {
            e.preventDefault();
            window.open(whatsappLink(text), '_blank', 'noopener');
          }}
        >
          <label>
            <span>Tu nombre</span>
            <input value={name} onChange={e => setName(e.target.value)} autoComplete="name" placeholder="Cómo te llamas" />
          </label>
          <label>
            <span>Qué necesitas</span>
            <select value={need} onChange={e => setNeed(e.target.value)}>
              {SERVICES.map(s => (
                <option key={s.id}>{s.title}</option>
              ))}
              <option>Otra idea</option>
            </select>
          </label>
          <label>
            <span>Cuéntame un poco más</span>
            <textarea value={msg} onChange={e => setMsg(e.target.value)} rows={5} placeholder="Tu negocio, qué quieres lograr, plazos…" />
          </label>
          <div className="ct-send">
            <button type="submit" className="ct-wa">
              <BrandIcon id="whatsapp" size={20} /> Enviar por WhatsApp
            </button>
            <a className="ct-mail" href={`mailto:${PERSON.email}?subject=${encodeURIComponent(`Proyecto: ${need}`)}&body=${encodeURIComponent(text)}`}>
              <BrandIcon id="email" size={20} /> Enviar por correo
            </a>
          </div>
          <p className="ct-privacy">El mensaje se abre en tu WhatsApp o tu correo; este sitio no guarda nada.</p>
        </form>

        <aside className="ct-direct" aria-label="Contacto directo">
          <a href={PERSON.phoneHref} className="ct-big">
            <span>Teléfono / WhatsApp</span>
            <strong>{PERSON.phone}</strong>
          </a>
          <a href={PERSON.emailHref} className="ct-big">
            <span>Correo</span>
            <strong>{PERSON.email}</strong>
          </a>
          <ul className="ct-social">
            {SOCIALS.filter(s => s.external).map(s => (
              <li key={s.id}>
                <a href={s.href} target="_blank" rel="me noopener noreferrer" style={{ ['--brand' as string]: s.color }}>
                  <BrandIcon id={s.id} size={22} />
                  <span>{s.label}</span>
                </a>
              </li>
            ))}
          </ul>
          <p className="ct-where">
            {PERSON.city}, {PERSON.country} · trabajo remoto con clientes de cualquier país.
          </p>
          <Link to="/sobre-mi" className="ct-about">
            Conoce mi historia →
          </Link>
        </aside>
      </div>
    </div>
  );
}
