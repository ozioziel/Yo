/**
 * Public milestones for /sobre-mi, curated from the private dossier v8.
 * Rules (master doc §11): team results are shown as team results, no invented
 * places, second places stay second places. Ipas: the team name SENTINEL is public
 * (Oziel, 2026-12-13); the app itself is not shown.
 * Photos are linked by `eventSlug` to src/data/photos.json (only confirmed/authorised ones).
 */
export type Verification = 'verificado' | 'declarado' | 'pendiente';

export interface Award {
  id: string;
  date: string; // ISO date of the event or award
  dateLabel: string;
  event: string;
  result: string;
  rank: 1 | 2 | 'categoria';
  project: string;
  team?: string;
  description: string;
  role?: string;
  evidence: { label: string; href: string }[];
  eventSlug: string;
  verificationStatus: Verification;
  /** when no authorised photo exists */
  fallbackVisual?: string;
}

export const AWARDS: Award[] = [
  {
    id: 'functec-2024',
    date: '2024-10-04',
    dateLabel: '4 oct 2024',
    event: 'FUNCTEC 2024 · Feria de Ciencia y Tecnología UCB',
    result: '2.º lugar — primer ciclo',
    rank: 2,
    project: 'Mathville',
    description: 'Proyecto de ingeniería y matemáticas con identidad de pingüinos, presentado en la XXI Feria Universitaria de Ciencia y Tecnología de la Universidad Católica Boliviana.',
    evidence: [{ label: 'Tabla oficial UCB', href: 'https://lpz.ucb.edu.bo/xxi-feria-universitaria-de-ciencia-y-tecnologia-ing-roberto-carranza-estivariz-2024/' }],
    eventSlug: 'functec-2024',
    verificationStatus: 'verificado',
  },
  {
    id: 'ipas-2026',
    date: '2026-03-23',
    dateLabel: 'mar 2026',
    event: 'Hackathon de Innovación Digital · Ipas Bolivia',
    result: '2.º lugar',
    rank: 2,
    project: 'Solución digital de impacto social',
    team: 'SENTINEL',
    description: 'Prototipo de impacto social construido en equipo. Después del hackathon presté una consultoría de software remunerada para fortalecer y entregar el producto mínimo viable. Los detalles del proyecto son confidenciales.',
    evidence: [],
    eventSlug: 'ipas-2026',
    verificationStatus: 'verificado',
  },
  {
    id: 'innovahack-2026',
    date: '2026-05-31',
    dateLabel: '30–31 may 2026',
    event: 'InnovaHack Santa Cruz 2026 · reto Hipermaxi',
    result: '1.er lugar general',
    rank: 1,
    project: 'Asistente Maxi → HyperFlow',
    team: 'NexoLab',
    description: 'Asistente inteligente para el portal de proveedores de Hipermaxi. El prototipo ganador siguió evolucionando hacia HyperFlow, un widget embebible con servicios de IA desacoplados.',
    evidence: [
      { label: 'CAINCO (organizador)', href: 'https://www.cainco.org.bo/innovahack-2026-corona-a-nexolab-como-gran-ganador-de-la-segunda-edicion-del-hackathon-mas-importante-de-bolivia/' },
      { label: 'UPSA', href: 'https://www.upsa.edu.bo/innovahack-2026-reunio-en-la-upsa-a-talento-joven-boliviano-para-desarrollar-soluciones-tecnologicas-a-desafios-reales/' },
    ],
    eventSlug: 'innovahack-2026',
    verificationStatus: 'verificado',
  },
  {
    id: 'stellar-elite-2026',
    date: '2026-10-10',
    dateLabel: '10 oct 2026',
    event: 'Stellar Elite Bolivia 2026 · Demo Day',
    result: '1.er lugar entre 46 egresados',
    rank: 1,
    project: 'Workville',
    description: 'Plataforma de oportunidades laborales con pagos protegidos (escrow) sobre Stellar, desarrollada durante el programa de seis semanas de BAF × Stellar. Versión en testnet.',
    evidence: [{ label: 'Stellar (publicación oficial)', href: 'https://stellar.org/blog/ecosystem/stellar-ambassador-program-september-october-2026' }],
    eventSlug: 'stellar-elite-2026',
    verificationStatus: 'verificado',
  },
  {
    id: 'stellar-ideathon-2026',
    date: '2026-10-18',
    dateLabel: '17–18 oct 2026',
    event: 'Ideatón Stellar Bolivia 2026',
    result: 'Ganador de categoría',
    rank: 'categoria',
    project: 'Tilca Go!',
    description: 'Retiro de efectivo en bolivianos para turistas que pagan con USDC en Stellar, con garantía en un contrato Soroban. MVP en testnet.',
    evidence: [
      { label: 'Stellar (ganadores de categoría)', href: 'https://stellar.org/blog/ecosystem/stellar-ambassador-program-september-october-2026' },
      { label: 'Repositorio', href: 'https://github.com/ozioziel/Tilca-Go-' },
    ],
    eventSlug: 'stellar-ideathon-2026',
    verificationStatus: 'verificado',
  },
  {
    id: 'guild-game-jam-2026',
    date: '2026-11-21',
    dateLabel: '21 nov 2026',
    event: 'GUILD Game Jam 2026 · La Paz',
    result: '2.º lugar',
    rank: 2,
    project: 'Lifetime Sentence',
    team: 'Artika',
    description: 'Videojuego 3D de terror psicológico en una prisión abandonada, sobre memoria, culpa y corrupción. Temática de la jam: «Al otro lado de la ley».',
    evidence: [
      { label: 'Resultados (Global Leadership Makers)', href: 'https://es.linkedin.com/posts/global-leadership-makers_guildgamedevjam2026-pixelplay-videojuegosbolivia-activity-7531837682239348736-NjYH' },
      { label: 'Juego en itch.io', href: 'https://ozioziel.itch.io/lifetime-sentence' },
      { label: 'Jam oficial', href: 'https://itch.io/jam/guild-gam-jam-2026' },
      { label: 'Fotos de la premiación (GUILD GAME DEV)', href: 'https://www.facebook.com/GUILD.gameDev/' },
    ],
    eventSlug: 'guild-game-jam-2026',
    verificationStatus: 'verificado',
  },
];

export type TimelineKind = 'estudios' | 'premio' | 'proyecto' | 'experiencia' | 'comunidad' | 'certificacion' | 'personal';

export interface TimelineItem {
  year: string;
  dateLabel: string;
  title: string;
  kind: TimelineKind;
  text: string;
  href?: string;
  /** dossier verification tag */
  status: Verification;
}

export interface Chapter {
  id: string;
  number: string;
  title: string;
  years: string;
  intro: string;
  items: TimelineItem[];
}

/** Chronology grouped in chapters; the companion penguin travels between them. */
export const CHAPTERS: Chapter[] = [
  {
    id: 'raices',
    number: '01',
    title: 'Raíces',
    years: '2018 — 2023',
    intro: 'Antes del código: ciencia, tablero, escenario y tatami.',
    items: [
      { year: '2018', dateLabel: 'sep–oct 2018', title: 'Medalla de bronce · Olimpiada Científica Escolar de Biología', kind: 'premio', text: 'Organizada por la FCPN.', status: 'declarado' },
      { year: '2018', dateLabel: '2018', title: 'Finalista de ajedrez infanto-juvenil ARUSA', kind: 'personal', text: 'También puestos en campeonatos macrodistritales de San Antonio y experiencia como co-árbitro.', status: 'declarado' },
      { year: '2022', dateLabel: 'dic 2022', title: 'Poesía en la Navidad Cultural «La Paz en Paz»', kind: 'personal', text: 'Participación artística certificada por la Secretaría Municipal de Culturas.', status: 'declarado' },
    ],
  },
  {
    id: 'ingenieria',
    number: '02',
    title: 'Ingeniería',
    years: '2024',
    intro: 'Empiezo Ingeniería de Sistemas y aprendo a explicar lo que sé.',
    items: [
      { year: '2024', dateLabel: 'feb 2024 — hoy', title: 'Ingeniería de Sistemas · Universidad Católica Boliviana «San Pablo»', kind: 'estudios', text: 'Sede La Paz. Algoritmos, bases de datos, desarrollo web y móvil, cloud e inteligencia artificial.', status: 'verificado' },
      { year: '2024', dateLabel: 'feb — may 2024', title: 'Instructor de cubo de Rubik', kind: 'experiencia', text: 'Clases grupales para personas de distintas edades: explicar paso a paso, con paciencia.', status: 'verificado' },
      { year: '2024', dateLabel: '4 oct 2024', title: '2.º lugar FUNCTEC 2024 con Mathville', kind: 'premio', text: 'Primer ciclo, feria de ciencia y tecnología de la UCB.', href: 'https://lpz.ucb.edu.bo/xxi-feria-universitaria-de-ciencia-y-tecnologia-ing-roberto-carranza-estivariz-2024/', status: 'verificado' },
    ],
  },
  {
    id: 'disciplina',
    number: '03',
    title: 'Disciplina',
    years: '2025',
    intro: 'Un año de entrenar el cuerpo y la cabeza al mismo tiempo.',
    items: [
      { year: '2025', dateLabel: '2025', title: 'Ninjutsu · 9 kyu y entrenador suplente', kind: 'personal', text: 'Dojo Tora Budo Ryu: cinturón amarillo y tres meses apoyando clases.', status: 'declarado' },
      { year: '2025', dateLabel: '2025', title: 'Danza · gala de 8 años de Dance With Me', kind: 'personal', text: 'Participación como estudiante.', status: 'declarado' },
      { year: '2025', dateLabel: '2025', title: 'Hacking ético con Python y Bash · ENABOL', kind: 'certificacion', text: 'Formación práctica complementaria.', status: 'declarado' },
      { year: '2025', dateLabel: '2025', title: 'Participante FUNCTEC 2025 y Google IA Summit for Education', kind: 'comunidad', text: 'Ferias y conferencias sobre tecnología e IA en educación.', status: 'declarado' },
      { year: '2025', dateLabel: 'nov — dic 2025', title: 'Voluntariado en ASPAR', kind: 'comunidad', text: 'Acompañamiento a personas con necesidades especiales en La Paz.', status: 'verificado' },
    ],
  },
  {
    id: 'construir',
    number: '04',
    title: 'Construir',
    years: '2026 · primer semestre',
    intro: 'De la idea al prototipo, y del prototipo a algo que alguien usa.',
    items: [
      { year: '2026', dateLabel: 'mar 2026', title: '2.º lugar · Hackathon de Innovación Digital Ipas Bolivia', kind: 'premio', text: 'Prototipo de impacto social en equipo.', status: 'verificado' },
      { year: '2026', dateLabel: 'abr 2026', title: 'Consultoría de software para Ipas Bolivia', kind: 'experiencia', text: 'Consultoría independiente remunerada para ajustar, documentar y entregar un producto mínimo viable. Detalles confidenciales.', status: 'verificado' },
      { year: '2026', dateLabel: '2026', title: 'Google Cloud Data Analytics · Cisco Networking Basics e Introduction to Cybersecurity · Microsoft 365 Copilot', kind: 'certificacion', text: 'Formación en datos, redes, ciberseguridad e IA generativa.', href: 'https://www.credly.com/badges/2077fe64-ee88-488a-ba3a-6f04930aabbb/public_url', status: 'verificado' },
      { year: '2026', dateLabel: '30–31 may 2026', title: '1.er lugar · InnovaHack Santa Cruz con NexoLab', kind: 'premio', text: 'Reto Hipermaxi. El prototipo evolucionó hacia HyperFlow.', href: 'https://www.cainco.org.bo/innovahack-2026-corona-a-nexolab-como-gran-ganador-de-la-segunda-edicion-del-hackathon-mas-importante-de-bolivia/', status: 'verificado' },
      { year: '2026', dateLabel: 'jun 2026', title: 'Build with AI La Paz 2026 · GDG La Paz', kind: 'comunidad', text: 'Hackathon de soluciones construidas con IA.', status: 'declarado' },
      { year: '2026', dateLabel: 'jul — ago 2026', title: 'Hackathon de acceso a la justicia · Fundación CONSTRUIR', kind: 'comunidad', text: 'Prototipo para registrar evidencia y orientar rutas de denuncia.', status: 'declarado' },
      { year: '2026', dateLabel: '2026', title: 'Boxeo · cinturón celeste WAKO Bolivia', kind: 'personal', text: 'Primer cinturón, convalidado por WAKO Bolivia.', status: 'declarado' },
    ],
  },
  {
    id: 'ecosistema',
    number: '05',
    title: 'Ecosistema',
    years: '2026 · segundo semestre',
    intro: 'Web3, comunidad, emprendimiento y videojuegos.',
    items: [
      { year: '2026', dateLabel: 'sep 2026', title: 'Seleccionado para Stellar Elite Bolivia', kind: 'comunidad', text: '50 seleccionados entre casi 140 postulantes para construir sobre Stellar y Soroban.', status: 'verificado' },
      { year: '2026', dateLabel: 'sep 2026', title: 'Buildathon Ethereum Bolivia · SeedFi', kind: 'comunidad', text: 'Participación en Cochabamba.', status: 'declarado' },
      { year: '2026', dateLabel: '10 oct 2026', title: '1.er lugar entre 46 egresados de Stellar Elite · Workville', kind: 'premio', text: 'Plataforma de trabajo con pagos protegidos en testnet.', href: 'https://stellar.org/blog/ecosystem/stellar-ambassador-program-september-october-2026', status: 'verificado' },
      { year: '2026', dateLabel: '17–18 oct 2026', title: 'Ganador de categoría · Ideatón Stellar Bolivia · Tilca Go!', kind: 'premio', text: 'Pagos y remesas para turistas.', href: 'https://stellar.org/blog/ecosystem/stellar-ambassador-program-september-october-2026', status: 'verificado' },
      { year: '2026', dateLabel: 'oct 2026', title: 'oziel.dev · PenguinLab', kind: 'proyecto', text: 'Este portafolio: React, Phaser, Three.js, Docker y despliegue continuo en Oracle Cloud.', status: 'verificado' },
      { year: '2026', dateLabel: 'nov 2026', title: 'Fundador de Bell7738 y MyWorkville · Embajador de la comunidad Stellar Bolivia', kind: 'comunidad', text: 'Emprendimiento propio y difusión del ecosistema.', href: 'https://bell7738.com/', status: 'declarado' },
      { year: '2026', dateLabel: '21 nov 2026', title: '2.º lugar · GUILD Game Jam 2026 con Artika', kind: 'premio', text: 'Lifetime Sentence, terror psicológico en 3D.', href: 'https://ozioziel.itch.io/lifetime-sentence', status: 'verificado' },
    ],
  },
];

export const PASSIONS = [
  { title: 'Ajedrez', text: 'Finalista ARUSA y co-árbitro de campeonatos.' },
  { title: 'Deportes de combate', text: 'Ninjutsu (9 kyu, entrenador suplente) y boxeo WAKO.' },
  { title: 'Danza', text: 'Estudiante de Dance With Me.' },
  { title: 'Poesía', text: 'Navidad Cultural «La Paz en Paz».' },
  { title: 'Cubo de Rubik', text: 'Instructor de clases grupales.' },
  { title: 'Pingüinos', text: 'La mascota de todo lo que construyo.' },
];
