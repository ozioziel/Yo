# Google: pasos que solo puede hacer Oziel (requieren tu cuenta)

El sitio ya está preparado para buscadores. Lo que **no** se puede hacer desde el código es
demostrarle a Google que el dominio es tuyo y pedirle que lo rastree. Son ~15 minutos.

## Qué ya está hecho en el código

- **HTML completo por página** (prerender en `npm run build`): `/`, `/sobre-mi`, `/proyectos`,
  `/contacto`, `/relax-zone` y las 8 páginas `/servicios/...`. Google lee el texto sin ejecutar JavaScript.
- **Título y descripción por página** con «Oziel», «Oziel Ramos», «Oziel Ramos Torrez»,
  «Oziel Rodman Ramos Torrez», «creación de páginas web», «páginas web», «editor de videos /
  edición de video».
- **Datos estructurados (JSON-LD)**: `Person` (con nombres alternativos, premios, redes `sameAs`),
  `ProfilePage` en Sobre mí, `ProfessionalService` con el catálogo de servicios, `Service` +
  `FAQPage` en cada servicio, `BreadcrumbList`.
- **`sitemap.xml` con imágenes** (retratos y fotos confirmadas de premiaciones) y `robots.txt`.
- **Canonical** y **Open Graph / Twitter** por página; `og:image` nueva:
  `/og-oziel-ramos-torrez.jpg`.
- **404 real** (nginx devuelve estado 404, no la portada) y `/portafolio` redirige con 301 a `/proyectos`.
- Fotos con nombres descriptivos (`oziel-ramos-torrez-retrato-01.webp`, `innovahack-2026-...`) y `alt` en español.

## 1. Verificar el dominio en Search Console

1. Entra a <https://search.google.com/search-console> con tu cuenta de Google.
2. «Agregar propiedad» → **Dominio** → escribe `oziel.dev`.
3. Google te da un registro **TXT** (`google-site-verification=...`). Agrégalo en el DNS de tu
   dominio (donde compraste `oziel.dev`), espera unos minutos y pulsa «Verificar».

## 2. Enviar el sitemap

1. En la propiedad, menú **Sitemaps** → escribe `sitemap.xml` → Enviar.
2. Debe decir «Correcto» con 13 URLs descubiertas.

## 3. Pedir indexación de las páginas clave

En **Inspección de URLs**, pega cada una y pulsa «Solicitar indexación»:

- `https://oziel.dev/`
- `https://oziel.dev/sobre-mi`
- `https://oziel.dev/proyectos`
- `https://oziel.dev/servicios/creacion-de-paginas-web`
- `https://oziel.dev/servicios/edicion-de-video`

## 4. Señales externas (lo que más ayuda a aparecer por tu nombre)

- Pon `https://oziel.dev` en la bio de **Instagram, TikTok, GitHub y LinkedIn** (la web ya enlaza a
  esos perfiles con `rel="me"`; el enlace de vuelta confirma que son la misma persona).
- En GitHub: campo «Website» del perfil = `https://oziel.dev`.
- En LinkedIn: sección «Contacto» → sitio web personal.
- Si tienes **Google Business Profile** (opcional) para ofrecer servicios en La Paz, enlázalo a la web.

## 5. Después del deploy (1–4 semanas)

- Search Console → **Rendimiento**: revisa consultas como «oziel ramos torrez», «creación de páginas web
  la paz», «editor de videos bolivia».
- **Mejoras → Datos estructurados**: no debería haber errores en `Person`, `FAQPage`, `BreadcrumbList`.
- Prueba cualquier página en <https://search.google.com/test/rich-results>.

> Nota honesta: aparecer primero por tu nombre suele ser rápido (pocas personas compiten por
> «Oziel Ramos Torrez»). Para frases genéricas como «creación de páginas web» o «editor de videos»
> la competencia es grande: el sitio ya está optimizado, pero el posicionamiento depende también de
> enlaces externos, reseñas y tiempo.
