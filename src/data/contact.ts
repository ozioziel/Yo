/** Public contact channels given by Oziel (master doc §13.4). Exact URLs, do not edit without his OK. */
export const SITE_URL = 'https://oziel.dev';

export const PERSON = {
  name: 'Oziel Rodman Ramos Torrez',
  short: 'Oziel Ramos Torrez',
  givenName: 'Oziel Rodman',
  familyName: 'Ramos Torrez',
  alternateNames: ['Oziel', 'Oziel Ramos', 'Oziel Ramos Torrez', 'Oziel Rodman', 'ozioziel'],
  role: 'Desarrollador de software full stack, diseñador y editor de video',
  city: 'La Paz',
  country: 'Bolivia',
  phone: '+591 78831211',
  phoneHref: 'tel:+59178831211',
  email: 'roziel147@gmail.com',
  emailHref: 'mailto:roziel147@gmail.com',
};

export type SocialId = 'instagram' | 'tiktok' | 'github' | 'linkedin' | 'whatsapp' | 'email' | 'phone';

export interface Social {
  id: SocialId;
  label: string;
  handle: string;
  href: string;
  /** brand colour used for hover light */
  color: string;
  external: boolean;
}

export const SOCIALS: Social[] = [
  { id: 'instagram', label: 'Instagram', handle: '@oziel_ramos_torrez', href: 'https://www.instagram.com/oziel_ramos_torrez/', color: '#E4405F', external: true },
  { id: 'tiktok', label: 'TikTok', handle: '@ozi_oziel', href: 'https://www.tiktok.com/@ozi_oziel', color: '#25F4EE', external: true },
  { id: 'github', label: 'GitHub', handle: 'ozioziel', href: 'https://github.com/ozioziel', color: '#f0f6fc', external: true },
  { id: 'linkedin', label: 'LinkedIn', handle: 'Oziel Rodman Ramos Torrez', href: 'https://www.linkedin.com/in/oziel-rodman-ramos-torrez/', color: '#0A66C2', external: true },
  { id: 'whatsapp', label: 'WhatsApp', handle: '+591 78831211', href: 'https://wa.me/59178831211', color: '#25D366', external: true },
  { id: 'email', label: 'Correo', handle: 'roziel147@gmail.com', href: 'mailto:roziel147@gmail.com', color: '#EA4335', external: false },
  { id: 'phone', label: 'Teléfono', handle: '+591 78831211', href: 'tel:+59178831211', color: '#efb83d', external: false },
];

/** Profiles that belong to the same person (JSON-LD sameAs, rel=me). */
export const SAME_AS = SOCIALS.filter(s => ['instagram', 'tiktok', 'github', 'linkedin'].includes(s.id)).map(s => s.href);

export function whatsappLink(text: string) {
  return `https://wa.me/59178831211?text=${encodeURIComponent(text)}`;
}

/** Closing sentence of the home page (master doc §9), also used in /contacto. */
export const CLOSING_LINE =
  'Contáctame y coordinamos para hacer tu página, sistema, o todo lo que se te ocurre en el mundo digital, desde cualquier parte del mundo.';
