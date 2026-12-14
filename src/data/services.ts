/**
 * Services catalog (master doc §7). Each service is a scene in the Inicio panel
 * and has its own crawlable page at /servicios/<slug> with real content, so the
 * site can rank for searches like "creación de páginas web" or "editor de videos".
 */
export type ServiceId =
  | 'software'
  | 'uiux'
  | 'video'
  | 'backend'
  | 'frontend'
  | 'erp'
  | 'cloud'
  | 'ai';

export interface ServiceTheme {
  /** page background (gradient stops) */
  bg: [string, string];
  ink: string;
  muted: string;
  accent: string;
  /** CSS font-family for the service title */
  font: string;
  /** letter-spacing / transform for the title */
  titleStyle?: 'serif' | 'mono' | 'grotesk' | 'condensed' | 'italic';
}

export interface Service {
  id: ServiceId;
  slug: string;
  /** label used in the selector */
  label: string;
  /** H1 / long name */
  title: string;
  /** short line inside the panel */
  pitch: string;
  /** keywords phrase that appears in the page as natural text */
  seoTitle: string;
  seoDescription: string;
  deliverables: string[];
  stack: string[];
  /** paragraphs for the service page */
  body: string[];
  /** questions people actually search */
  faq: { q: string; a: string }[];
  /** projects in /proyectos that prove it */
  proof: string[];
  theme: ServiceTheme;
}

export const SERVICES: Service[] = [
  {
    id: 'software',
    slug: 'software-a-medida',
    label: 'Software a medida',
    title: 'Software a medida, stack completo',
    pitch: 'Una solución completa para tu negocio: idea, diseño, código, base de datos y puesta en línea, construida para lo que tú haces.',
    seoTitle: 'Desarrollo de software a medida en Bolivia | Oziel Ramos Torrez',
    seoDescription:
      'Desarrollo de software a medida, de punta a punta: aplicaciones web y móviles, APIs, bases de datos e inteligencia artificial. Oziel Rodman Ramos Torrez, La Paz, Bolivia, trabajo remoto para todo el mundo.',
    deliverables: [
      'Análisis del proceso de tu negocio y propuesta técnica',
      'Aplicación web o móvil con panel de administración',
      'API y base de datos diseñadas para crecer',
      'Despliegue, dominio, HTTPS y acompañamiento',
    ],
    stack: ['React', 'TypeScript', 'Node.js', 'NestJS', 'PostgreSQL', 'Flutter', 'Python', 'Docker'],
    body: [
      'Construyo software a la medida de cada negocio: desde el primer boceto hasta el sistema funcionando en internet. Trabajo el frontend, el backend, la base de datos y el despliegue, así una sola persona entiende el sistema completo y no se pierde nada entre equipos.',
      'He llevado prototipos de hackathon a entregables reales: un asistente para el portal de proveedores de Hipermaxi que ganó InnovaHack Santa Cruz 2026 con el equipo NexoLab, una plataforma de trabajo con pagos protegidos en Stellar (Workville, primer lugar entre 46 egresados de Stellar Elite Bolivia 2026) y aplicaciones móviles con mapas y geolocalización.',
    ],
    faq: [
      {
        q: '¿Cuánto tarda un software a medida?',
        a: 'Depende del alcance. Un primer producto usable (MVP) suele construirse en semanas; después se mejora por etapas con tu retroalimentación.',
      },
      {
        q: '¿Trabajas con clientes fuera de Bolivia?',
        a: 'Sí. Trabajo de forma remota con reuniones por videollamada y avances visibles cada semana.',
      },
    ],
    proof: ['hyperflow-asistente-maxi', 'myworkville', 'tilca-go', 'mapia'],
    theme: { bg: ['#0b1220', '#16233b'], ink: '#eaf1ff', muted: '#8ea3c7', accent: '#5aa2ff', font: "'JetBrains Mono Variable', ui-monospace, monospace", titleStyle: 'mono' },
  },
  {
    id: 'uiux',
    slug: 'diseno-ui-ux',
    label: 'Diseño UI/UX',
    title: 'Diseño UI/UX para web y móvil',
    pitch: 'Interfaces que se entienden a la primera: investigación, composición y prototipos para tu página web y tu aplicación móvil.',
    seoTitle: 'Diseño UI/UX de páginas web y apps móviles | Oziel Ramos Torrez',
    seoDescription:
      'Diseño de interfaces UI/UX para páginas web y aplicaciones móviles: flujos, prototipos y sistemas visuales con criterio estético. Oziel Rodman Ramos Torrez, La Paz, Bolivia.',
    deliverables: ['Mapa de flujos y arquitectura de información', 'Prototipo navegable de escritorio y móvil', 'Sistema visual: tipografía, color y componentes', 'Diseño listo para desarrollar'],
    stack: ['Figma', 'Prototipado', 'Design systems', 'Accesibilidad', 'Motion'],
    body: [
      'Diseño la experiencia antes de escribir código: qué ve primero la persona, qué necesita hacer y cómo llega ahí sin pensar. Cada pantalla se prueba en escritorio y en teléfono.',
      'El resultado no es una plantilla: es una identidad visual propia para tu marca, con componentes que después se implementan igual que en el diseño.',
    ],
    faq: [{ q: '¿Diseñas solo o también desarrollas?', a: 'Las dos cosas. Puedo entregarte solo el diseño o llevarlo hasta la página o app funcionando.' }],
    proof: ['myworkville', 'penguingraph', 'geta'],
    theme: { bg: ['#f4efe6', '#e9dfcf'], ink: '#1c1712', muted: '#7a6a58', accent: '#e2552f', font: "'Fraunces Variable', Georgia, serif", titleStyle: 'italic' },
  },
  {
    id: 'video',
    slug: 'edicion-de-video',
    label: 'Edición audiovisual',
    title: 'Edición de video y producción audiovisual',
    pitch: 'Editor de videos para marcas y creadores: ritmo, historia, color, sonido y motion graphics para redes, anuncios y presentaciones.',
    seoTitle: 'Editor de videos en Bolivia: edición para redes y marcas | Oziel Ramos Torrez',
    seoDescription:
      'Edición de video profesional: reels, TikTok, anuncios, presentaciones de producto y motion graphics. Editor de videos en La Paz, Bolivia, con trabajo remoto. Oziel Rodman Ramos Torrez.',
    deliverables: ['Reels, TikTok y Shorts verticales', 'Anuncios y videos de producto', 'Motion graphics y textos animados', 'Corrección de color y diseño de sonido'],
    stack: ['Edición no lineal', 'Motion graphics', 'Color', 'Sonido', 'Blender', 'HyperFrames'],
    body: [
      'Edito videos con ritmo y una historia clara: el gancho en los primeros segundos, el mensaje en pantalla para quien ve sin sonido y un cierre que invita a actuar.',
      'Combino edición, animación de texto, 3D y diseño de sonido para que tu marca se vea profesional en Instagram, TikTok, YouTube o en una presentación.',
    ],
    faq: [{ q: '¿Qué formatos entregas?', a: 'Vertical 9:16 para redes, horizontal 16:9 y cuadrado, listos para publicar, con subtítulos si los necesitas.' }],
    proof: ['lifetime-sentence'],
    theme: { bg: ['#0a0706', '#1d0f0b'], ink: '#fff3e6', muted: '#b99a86', accent: '#ff4b2b', font: "'Anton', Impact, sans-serif", titleStyle: 'condensed' },
  },
  {
    id: 'backend',
    slug: 'desarrollo-backend',
    label: 'Backend',
    title: 'Backend, bases de datos y seguridad',
    pitch: 'La parte que no se ve y sostiene todo: usuarios, contraseñas cifradas, permisos, datos sincronizados y lógica de negocio confiable.',
    seoTitle: 'Desarrollo backend, APIs y bases de datos | Oziel Ramos Torrez',
    seoDescription:
      'Desarrollo backend con Node.js, NestJS y PostgreSQL: APIs REST, autenticación, permisos, automatización y sistemas internos seguros y escalables. Oziel Rodman Ramos Torrez.',
    deliverables: ['APIs REST documentadas', 'Autenticación, roles y permisos', 'Modelado de bases de datos', 'Automatización e integraciones'],
    stack: ['Node.js', 'NestJS', 'Express', 'PostgreSQL', 'PostGIS', 'Supabase', 'Prisma', 'Swagger'],
    body: [
      'Diseño la lógica de negocio y los datos para que tu sistema sea confiable: contraseñas cifradas, sesiones seguras, permisos por rol y registros de lo que pasa.',
      'Aquí entran los sistemas internos, la automatización de tareas repetitivas, los paneles de gestión y las integraciones con otros servicios.',
    ],
    faq: [{ q: '¿Puedes conectar mi sistema con otro que ya uso?', a: 'Sí, mediante APIs o integraciones; primero reviso qué permite el sistema actual.' }],
    proof: ['mapia', 'tilca-go', 'myworkville'],
    theme: { bg: ['#04110d', '#082219'], ink: '#e6fff4', muted: '#7fb8a1', accent: '#2ee6a6', font: "'Inter Tight Variable', system-ui, sans-serif", titleStyle: 'grotesk' },
  },
  {
    id: 'frontend',
    slug: 'creacion-de-paginas-web',
    label: 'Frontend',
    title: 'Creación de páginas web y desarrollo frontend',
    pitch: 'Páginas web rápidas, modernas e interactivas: lo que tus clientes ven y tocan, hecho para cargar rápido y verse bien en cualquier pantalla.',
    seoTitle: 'Creación de páginas web modernas en Bolivia | Oziel Ramos Torrez',
    seoDescription:
      'Creación de páginas web profesionales, landing pages, tiendas y sitios interactivos con React y animaciones 3D. Rápidas, adaptadas a celular y listas para Google. Oziel Rodman Ramos Torrez, La Paz, Bolivia.',
    deliverables: ['Página web o landing page a medida', 'Adaptación a celular, tablet y escritorio', 'SEO técnico y velocidad de carga', 'Animaciones e interacciones 3D cuando aportan'],
    stack: ['React', 'TypeScript', 'Vite', 'Three.js', 'GSAP', 'CSS moderno', 'Accesibilidad'],
    body: [
      'Hago páginas web que se sienten hechas para tu marca: rápidas, claras y fáciles de usar en el celular. Este mismo portafolio es un ejemplo de lo que construyo: HTML que Google puede leer, con 3D y animación como mejora.',
      'Puede ser una landing page para vender un producto, el sitio de tu negocio con reservas o pedidos, o una experiencia interactiva para destacar.',
    ],
    faq: [
      { q: '¿Mi página aparecerá en Google?', a: 'La construyo con buenas prácticas de SEO técnico (HTML rastreable, velocidad, metadatos, sitemap). El posicionamiento depende también del contenido y del tiempo; nadie puede garantizar un puesto.' },
      { q: '¿Puedo editar el contenido después?', a: 'Sí, si lo necesitas incluyo un panel para que actualices textos, fotos o productos.' },
    ],
    proof: ['penguingraph', 'geta', 'hyperflow-asistente-maxi'],
    theme: { bg: ['#0d0a1f', '#1b1240'], ink: '#f1ecff', muted: '#a597d6', accent: '#9b7bff', font: "'Inter Tight Variable', system-ui, sans-serif", titleStyle: 'grotesk' },
  },
  {
    id: 'erp',
    slug: 'erp-y-crm',
    label: 'ERP y CRM',
    title: 'Sistemas ERP y CRM a medida',
    pitch: 'Inventario, ventas, clientes y reportes en un solo lugar, adaptado a cómo trabaja tu empresa y no al revés.',
    seoTitle: 'Sistemas ERP y CRM a medida para empresas | Oziel Ramos Torrez',
    seoDescription:
      'Desarrollo de sistemas ERP y CRM a medida: inventario, ventas, clientes, facturación y reportes en paneles claros. Oziel Rodman Ramos Torrez, La Paz, Bolivia.',
    deliverables: ['Inventario y control de stock', 'Clientes, ventas y seguimiento', 'Reportes y paneles con indicadores', 'Roles para cada área de la empresa'],
    stack: ['React', 'NestJS', 'PostgreSQL', 'Reportes', 'Automatización'],
    body: [
      'Un sistema de gestión hecho a medida evita pagar por funciones que no usas y te da las que realmente necesitas: control de inventario, cartera de clientes, ventas y reportes listos para decidir.',
      'Empiezo por entender el flujo real de tu empresa y lo convierto en pantallas simples para cada área.',
    ],
    faq: [{ q: '¿Puedo migrar mis datos de Excel?', a: 'Sí, preparo la importación de tus planillas para que no empieces de cero.' }],
    proof: ['hyperflow-asistente-maxi', 'myworkville'],
    theme: { bg: ['#f2f0eb', '#dcd8cf'], ink: '#15171a', muted: '#6b6f76', accent: '#1f6feb', font: "'Inter Tight Variable', system-ui, sans-serif", titleStyle: 'grotesk' },
  },
  {
    id: 'cloud',
    slug: 'despliegue-cloud-devops',
    label: 'Cloud y DevOps',
    title: 'Despliegue, Cloud y DevOps',
    pitch: 'Tu sistema publicado y disponible: servidores, contenedores, dominios, HTTPS y despliegue automático en cada cambio.',
    seoTitle: 'Despliegue en la nube, Docker y CI/CD | Oziel Ramos Torrez',
    seoDescription:
      'Despliegue de aplicaciones en la nube con Docker, GitHub Actions, dominios y HTTPS; servidores Linux en Oracle Cloud y Vercel. Oziel Rodman Ramos Torrez, La Paz, Bolivia.',
    deliverables: ['Servidor Linux o plataforma en la nube', 'Contenedores Docker', 'Despliegue automático con GitHub Actions', 'Dominio, HTTPS y monitoreo básico'],
    stack: ['Docker', 'GitHub Actions', 'Linux', 'Oracle Cloud', 'Vercel', 'Nginx', 'Cloudflare'],
    body: [
      'Llevo tu aplicación a producción con un flujo repetible: cada cambio se construye en una imagen Docker, se publica y se despliega en el servidor sin pasos manuales.',
      'Este portafolio se despliega así: GitHub Actions construye la imagen para ARM64, la publica en GitHub Container Registry y la entrega a un servidor de Oracle Cloud.',
    ],
    faq: [{ q: '¿Dónde conviene alojar mi sistema?', a: 'Depende del tráfico y del presupuesto; te propongo la opción más simple que cumpla con lo que necesitas.' }],
    proof: ['mapia'],
    theme: { bg: ['#dff0ff', '#a9d2f5'], ink: '#06223a', muted: '#3d6585', accent: '#0a84ff', font: "'Inter Tight Variable', system-ui, sans-serif", titleStyle: 'grotesk' },
  },
  {
    id: 'ai',
    slug: 'chatbots-ia-rag',
    label: 'LLMs, RAG y chatbots',
    title: 'Chatbots con IA, LLMs y RAG',
    pitch: 'Asistentes que responden con la información de tu negocio: preguntas frecuentes, atención a clientes y búsqueda en tus documentos.',
    seoTitle: 'Chatbots con inteligencia artificial y RAG para negocios | Oziel Ramos Torrez',
    seoDescription:
      'Creación de chatbots con inteligencia artificial conectados a la información de tu negocio (RAG): atención al cliente, preguntas frecuentes y asistentes internos. Oziel Rodman Ramos Torrez.',
    deliverables: ['Chatbot conectado a tus documentos y datos', 'Respuestas a preguntas frecuentes 24/7', 'Integración en tu web, WhatsApp o sistema', 'Control de lo que el asistente puede responder'],
    stack: ['LLMs', 'RAG', 'Groq', 'Gemini', 'Python', 'FAISS', 'Embeddings'],
    body: [
      'Un chatbot útil no inventa: responde con tu información. Con RAG (generación aumentada con recuperación) el asistente busca primero en tus documentos, catálogos o base de datos y luego redacta la respuesta.',
      'Así nació Asistente Maxi para el portal de proveedores de Hipermaxi, proyecto de equipo que ganó InnovaHack Santa Cruz 2026 y siguió evolucionando como HyperFlow.',
    ],
    faq: [{ q: '¿El chatbot puede equivocarse?', a: 'Se reduce mucho al limitarlo a tu información y mostrar de dónde sale cada respuesta; siempre conviene revisar sus límites antes de publicarlo.' }],
    proof: ['hyperflow-asistente-maxi', 'pinguino-sabio'],
    theme: { bg: ['#0c0b1d', '#221a3d'], ink: '#fff7ea', muted: '#b7a8d8', accent: '#ffb547', font: "'Fraunces Variable', Georgia, serif", titleStyle: 'serif' },
  },
];

export const serviceBySlug = (slug: string) => SERVICES.find(s => s.slug === slug);
