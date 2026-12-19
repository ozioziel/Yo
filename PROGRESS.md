# PROGRESS · rediseño oziel.dev (v2)

Última actualización: 2026-12-13. **Nada está commiteado** (instrucción de Oziel: sin commits ni autoría sin autorización).

## Cómo verlo

```
npm run dev        # http://localhost:5173  (desarrollo)
npm run build      # cliente + SSR + prerender -> dist/
npx vite preview --port 4173   # http://localhost:4173 (versión de producción)
```

## Mapa del sitio

| Ruta | Qué es |
|---|---|
| `/` | Inicio «película»: 11 escenas por scroll (holograma, papel rasgado, mar profundo 3D, páginas web y sistemas con el pingüino, editor de video con TikToks, chat IA, negocios que cambian de diseño por rubro, «Mi diario» de premios, muro de proyectos, todo el sitio, cierre tranquilo con «Contáctame») |
| `/sobre-mi` | Retrato monumental, premios con pingüino, línea de tiempo, fotos, pasiones, redes |
| `/proyectos` | Universo espacial (15 cuerpos) + panel de misión + tarjetas rastreables. `/portafolio` redirige aquí |
| `/servicios/<slug>` | 8 landings de servicio (FAQ, entregables, proyectos de respaldo) |
| `/contacto` | Formulario que abre WhatsApp o correo (no guarda datos) |
| `/relax-zone` | El Home de pingüinos original, **sin cambios** |

## Hecho

- Datos centralizados en `src/data/` (contacto, servicios, industrias, hitos, fotos, proyectos).
- SEO: `src/site/seo.ts` (metadatos + JSON-LD por ruta), `HeadManager.tsx` (navegación cliente),
  `scripts/prerender.mjs` (HTML estático, `sitemap.xml` con imágenes, `404.html`).
- Inicio: motor de scroll propio `src/pages/inicio/film.ts` (escenas sticky que se solapan, entradas
  wipe/iris/zoom/glitch/shutter/crt/pull/ink), escenas en `scenes1-3.tsx`, sin 3D ni modelos. La O del
  logo es gótica (UnifrakturMaguntia). El Inicio anterior (3D, Blender, ASMR) quedó comprimido en
  `Planificacion/versiones/inicio-v1-pendiente.zip` (solo local).
- 3D: `src/three/stage.ts` solo para el universo de proyectos (shader de planetas).
- Fotos procesadas por el agente de fotos: `public/images/`, originales y cola de revisión en
  `resources-private/` (ignorado por git).
- `nginx.conf`: sirve las páginas prerenderizadas, 404 real, 301 de `/portafolio`, caché de imágenes y modelos.
- Verificación en navegador (escritorio 1440×900 y móvil 375×812), dev y build, consola sin errores.

## Respuestas de Oziel aplicadas (2026-12-13)

- 10 fotos más publicadas (Ipas/SENTINEL, Build with AI, Stellar Elite, Ethereum Buildathon, FUNCTEC 2025, workshop UCB), con crédito de Oziel.
- GUILD Game Jam 2026: tarjeta oficial del 2.º lugar y foto de ganadores, tomadas de la página de Facebook de GUILD GAME DEV.
- Tilca Go!: botón «Probar» → https://tilcago.bell7738.com/
- Relax Zone más rápida: gzip + `gzip_static` (copias .gz generadas en el build), caché larga de bundles con hash y precarga de los chunks del juego.

- Investigación de proyectos integrada (`src/data/projects.research.json`, `public/media/projects/`, ~16 MB):
  videos de 8–10 s y capturas reales en el panel de cada proyecto. «Probar» verificado en Workville, Tilca Go!,
  PenguinGraph (Netlify), NetScope TIC y Lifetime Sentence (itch.io, descargable).
- Corregido: `grafos-algoritmos.vercel.app` **no es de Oziel** (lo firma otra persona) — se quitó como demo de PenguinGraph.
- Enlaces caídos o privados no se publican (repo `hipermaxi_innova`, API de MAPIA, La Razón 521).

## Avisos para Oziel (de la investigación, ver `docs/portfolio-v2/LINKS_REPORT.md`)

- **Seguridad:** hay archivos `.env` en repos públicos: `GeTa-Frontend/client/.env` y
  `HuellitasFind-TecnologiasWeb/.env` (este con un `WIT_TOKEN`). No se leyeron ni copiaron los valores.
  Conviene rotar ese token y quitar los `.env` del historial.
- `savia.oziel.dev` no responde bien (certificado TLS de otro dominio).
- PenguinGraph en Netlify: abrir `/graph` directo da 404 (falta `_redirects`); el botón apunta a la raíz.
- Montuno (jukora.oziel.dev) y Gold2Life tienen demo y capturas, pero aún no están en el universo de proyectos.

## Pendiente / en curso

- Modelos de Blender descartados (se veían low poly); `public/models/` borrado, copia en el zip de
  `Planificacion/versiones/`. `tools/blender/` sigue en el repo por si se quiere retomar.
- Acento del Inicio: amarillo `#ffd60a` (rojo solo en sellos y REC). Escena de video con TikToks reales
  (`src/data/videos.ts`, reproductor oficial de TikTok, solo se carga al llegar a la escena). En el navegador de
  pruebas TikTok devolvió 429 (límite por muchas cargas): no se pudo ver reproducir. Pitches: pendiente de enlaces.
- El build SSR ya no copia `public/` a `dist-ssr` (`copyPublicDir: !isSsrBuild`): ahorra ~165 MB de disco.
- Siguiente mejora posible para la Relax Zone: los atlas PNG de los personajes pesan ~6 MB al arrancar; convertirlos a WebP o cargar las estaciones bajo demanda requiere tocar el juego.
- Search Console: pasos en `docs/portfolio-v2/SEARCH_CONSOLE.md` (requiere su cuenta).

## Archivos de referencia

- `docs/portfolio-v2/REQUIREMENTS_MATRIX.md` — requisito por requisito, con estado.
- `docs/portfolio-v2/SEARCH_CONSOLE.md` — pasos de Google.
- `docs/portfolio-v2/QUESTIONS.md` — preguntas abiertas.
- `resources-private/REPORT.md` — informe de fotos (privado).
- 2026-12-14: escena 03 rehecha como mar profundo en three.js (`src/pages/inicio/oceanGL.ts`, chunk aparte):
  agua oscura con niebla, linterna que apunta el cursor, cardumen (1 de cada 3 peces se acerca, el clic los
  espanta), nieve marina, rayos de superficie, burbujas al mover el mouse y un casco de buzo de latón
  abandonado, pequeño y semienterrado en la esquina, con una luz adentro que sigue al cursor sin salir de la
  ventanilla. Las letras del input vuelan y caen en una capa 2D. Verificado en 1440×900 y 375×812.
- Escenas 4 y 5 unidas (Páginas web y sistemas); Negocios cambia colores, formas, tipografía y decoración por
  rubro; cierre con botón grande «Contáctame» y debajo Conóceme más, Mis proyectos, Mis servicios, Relax Zone.
- Textos en primera persona: «Estos son mis proyectos» en /proyectos, «Lo adapto a tu negocio», «Mi diario»,
  «Todo lo que hice», etiquetas de escenas y fallback de la Relax Zone. Las metas SEO siguen con el nombre completo.
- Relax Zone: botón «Volver» fijo abajo a la izquierda con el estilo del botón «Ver portafolio» original
  (`src/pages/RelaxBack.tsx`, montado desde `App.tsx`; el juego no se tocó).
- Build completo OK (13 URLs, 275 .gz). Pendiente: enlaces o archivos de los videos de pitches.
- 2026-12-19: SEO de imágenes: el retrato del Inicio tiene alt y deja de estar oculto; galería y recortes usan la
  misma URL que el sitemap; `Person.image` lista los 3 retratos; los fondos y sprites de la Relax Zone llevan
  `X-Robots-Tag: noindex`; `www` redirige a oziel.dev; `nginx -t` corre en el Dockerfile. Build OK (13 URLs).
  `nginx.conf` sin probar en local: se valida en el build de GitHub.
