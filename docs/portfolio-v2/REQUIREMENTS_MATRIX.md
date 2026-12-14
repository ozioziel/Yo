# Matriz de requisitos · rediseño oziel.dev (v2)

Estado: ✅ hecho y verificado en navegador · 🟡 hecho, falta confirmar algo con Oziel · ⏳ pendiente · ❌ no se hará sin autorización

| # | Requisito | Dónde | Estado | Cómo se verificó / nota |
|---|---|---|---|---|
| 1 | Inicio «película»: 11 escenas por scroll, cada una con diseño y transición propios; O gótica; acento amarillo con negro y blanco | `src/pages/Inicio.tsx`, `src/pages/inicio/film.ts`, `scenes1-3.tsx`, `site.css` (HOME · FILM) | ✅ | Revisado 1440×900 y 375×812, sin desborde horizontal. El Inicio anterior está en `Planificacion/versiones/inicio-v1-pendiente.zip` |
| 2 | Servicios presentados por escenas (mar 3D «Lo que hago», páginas web y sistemas en una sola escena, edición de video, IA) | `ocean.tsx`, `oceanGL.ts`, `scenes2.tsx` | 🟡 | Escena de video con 7 TikToks reales de @ozi_oziel y @myworkville (`src/data/videos.ts`) en el reproductor oficial; faltan los pitches |
| 3 | Negocios: persianas por rubro con mock web y CTA a WhatsApp; colores, formas, tipografía y decoración cambian por rubro | `scenes2.tsx` (Business), `src/data/industries.ts` | ✅ | Seis rubros verificados en navegador |
| 4 | Cierre tranquilo: botón grande «Contáctame» y debajo Conóceme más, Mis proyectos, Mis servicios, Relax Zone | `scenes3.tsx` (Closing) | ✅ | Frase literal en `CLOSING_LINE`; letra más pequeña y calmada |
| 5 | Sobre mí: retrato real + tipografía monumental | `SobreMi.tsx` | ✅ | Recorte del retrato sobre «OZIEL» |
| 6 | Galería de premios horizontal: el pingüino empuja con flechas (ambas direcciones), teclado, swipe, arrastre | `sobre-mi/AwardsGallery.tsx` | ✅ | Probado siguiente/anterior; usa los PNG del pingüino del Relax Zone (no redibujado) |
| 7 | Línea de tiempo con pingüino que acompaña el scroll (caminar, escaleras, ascensor) + reduced-motion + móvil | `sobre-mi/Timeline.tsx` | ✅ | Probado escritorio y móvil |
| 8 | Galería personal, redes con logos oficiales y contacto | `PersonalGallery.tsx`, `BrandIcon.tsx` | ✅ | URLs exactas en `src/data/contact.ts` |
| 9 | Fotos: inventario, duplicados, nombres SEO, recortes sin UI de redes, sin metadatos, galería de revisión | `resources-private/`, `public/images/` | ✅ | `resources-private/review/index.html` para las dudosas; originales intactos |
| 10 | Fotos GUILD Game Jam 2026 | `public/images/achievements/2026/guild-game-jam/` | ✅ | Tomadas de la página de Facebook de GUILD GAME DEV (tarjeta oficial del 2.º lugar + foto de ganadores, crédito GUILD) |
| 11 | No inferir identidades por el rostro | — | ✅ | Solo se nombra a Oziel; equipos por nombre de equipo |
| 12 | Proyectos: universo espacial, cuerpo celeste único por proyecto | `Proyectos.tsx`, `proyectos/*` | ✅ | 15 cuerpos distintos (rocoso, gaseoso, anillos, lava, hielo, grafo, púlsar, cometa…) |
| 13 | Cada proyecto: nombre visible, descripción, video/demo, stack, premios, enlaces, botón «Probar» si el deploy está verificado | `src/data/projects.ts` | ✅ | «Probar» verificado en Workville, Tilca Go!, PenguinGraph, NetScope TIC y Lifetime Sentence. Video o capturas reales en 9 proyectos; MAPIA, ControlHand y otros sin media pública |
| 14 | Redes con logos oficiales y URLs exactas | `src/data/contact.ts` | ✅ | Instagram, TikTok, GitHub, LinkedIn, WhatsApp, teléfono, correo |
| 15 | SEO: «Oziel», «Oziel Ramos», «Oziel Ramos Torrez», «Oziel Rodman Ramos Torrez» | `src/site/seo.ts` | ✅ | Títulos, descripciones, `alternateName`, h1 |
| 16 | SEO: «páginas web», «creación de páginas web», «editor de videos» | `seo.ts`, `services.ts`, `Inicio.tsx` | ✅ | Presentes en HTML prerenderizado de `/`, `/sobre-mi`, `/proyectos` y servicios |
| 17 | HTML rastreable (prerender) | `scripts/prerender.mjs`, `entry-server.tsx` | ✅ | `npm run build` genera 13 páginas + 404; hidratación sin errores en `vite preview` |
| 18 | JSON-LD Person / ProfilePage, canonical, OG | `seo.ts`, `HeadManager.tsx` | ✅ | Un solo bloque por página (se quitó el viejo de `index.html`) |
| 19 | Sitemap con imágenes + robots | generado en `dist/sitemap.xml` | ✅ | 13 URLs con `image:image` |
| 20 | Documentar pasos de Search Console | `docs/portfolio-v2/SEARCH_CONSOLE.md` | ✅ | |
| 21 | Home de pingüinos en `/relax-zone`, intacto y más rápido | `/relax-zone`, `nginx.conf`, `scripts/prerender.mjs` | ✅ | El juego no se tocó. Más rápido: gzip (Phaser 1,48 MB → 337 KB), caché de un año para bundles con hash, precarga en paralelo de Home/createGame/Phaser. Probado en build sin errores |
| 22 | Consola sin errores | — | ✅ | Escritorio y móvil, dev y build (se corrigió un error del sprite del pingüino) |
| 23 | Commits / autoría | — | ❌ | No se hizo ningún commit ni push (push a main despliega) |
| 24 | Datos privados (dossier, dirección, Ipas/SENTINEL, imágenes de terceros) | — | ✅ | Ipas: equipo SENTINEL y fotos publicados (autorizado); la app no se muestra |
| 25 | Todo el texto visible en primera persona («Estos son mis proyectos», «Lo adapto a tu negocio», «Mi diario») | `Proyectos.tsx`, `inicio/*`, `RelaxFallback.tsx`, `Servicio.tsx` | ✅ | Revisado en el HTML prerenderizado; metas SEO mantienen el nombre completo |
| 26 | Relax Zone con botón claro «Volver» en el estilo original | `RelaxBack.tsx`, `App.tsx`, `site.css` | ✅ | Visible sobre el juego; `Home.tsx` y `src/game/**` sin cambios |
