# Informe de enlaces — portafolio v2

Comprobado con `curl -sL` (GET, user-agent de navegador, seguimiento de redirecciones, timeout 25 s) el 2026-12-14T02:26Z. Los despliegues se abrieron además en Edge headless (Playwright) para confirmar que la app se dibuja, no solo que responde 200.

## Botones «Probar» verificados

| Proyecto | URL | Estado |
|---|---|---|
| workville | https://myworkville.com/ | 200, la app carga (banner «Modo de prueba: el dinero no es real») |
| tilca-go | https://tilcago.bell7738.com/ | 200, landing y prototipo `#/app` / `#/cajero` cargan (Stellar Testnet) |
| penguingraph | https://1penguingraph.netlify.app/ | 200, editor usable navegando desde Inicio. Ojo: las rutas profundas (`/graph`, `/algorithms`) dan 404 de Netlify si se abren directo (falta `_redirects` para la SPA) |
| netscope-tic | https://ozioziel.github.io/tic-network-hub/ | 200 (GitHub Pages) |
| montuno | https://jukora.oziel.dev/ | 200, MVP en testnet con catálogo DEMO |
| gold2life | https://gold2life.bell7738.com/ | 200, datos DEMO, testnet |
| lifetime-sentence | https://ozioziel.itch.io/lifetime-sentence | 200; juego descargable (no se juega en el navegador) |

## Enlaces rotos o con problemas

| URL | Problema | Recomendación |
|---|---|---|
| https://grafos-algoritmos.vercel.app/ | 200, pero el pie dice «creado por: Alejandro Alfonso Bobarin Marquez»: no es de Oziel aunque el README de PenguinGraph lo enlaza como «Demo V2» | No usarlo como demo de Oziel |
| https://savia.oziel.dev | Certificado TLS para otro nombre; por HTTP sirve la página por defecto de nginx | No mostrar «Probar» hasta corregirlo. Media capturada de la demo local (`pnpm --filter @savia/web dev`) |
| http://144.22.43.169:3001/api/v1/health y /docs (MAPIA) | Sin respuesta | Backend caído; MAPIA sin demo |
| https://github.com/daniel69zz/hipermaxi_innova | 404 público (repositorio privado) | Quitar el enlace «HyperFlow (etapa 2)» de projects.ts o pedir que se haga público |
| https://github.com/ozioziel/Petapult | 404 público (repositorio privado, proyecto Unity) | Sin enlace al código |
| https://hemeroteca.larazon.bo/…/nexolab-talento-joven-que-triunfa-en-la-innovahack-2026/ | 521 (Cloudflare: el servidor de origen no responde) | Usar CAINCO y UPSA como evidencia principal |
| https://raw.githubusercontent.com/Holorololo/ControlHand/HEAD/docs/media/controlhand-car.jpg | 404 (el README la referencia pero la imagen no existe) | ControlHand queda sin media |
| https://www.linkedin.com/in/… | 999: LinkedIn bloquea bots | No es enlace roto. El README del perfil de GitHub usa `/in/oziel-rodman-ramos-torrez-98b914403`; conviene confirmar cuál es el slug correcto |
| https://itch.io/jam/guild-gam-jam-2026/results | Redirige a la página de la jam (no hay ranking público en itch.io) | Usar el post de GLM en LinkedIn como evidencia del 2.º puesto |

## Evidencia de premios

| Premio | Evidencia oficial | Qué dice |
|---|---|---|
| WorkVille: 1.er lugar entre 46 graduados, Stellar Elite Bolivia 2026 | Blog de Stellar (200) | «1st place among 46 Stellar Elite graduates» |
| Tilca Go!: ganador de categoría, Stellar Bolivia Ideathon (17–18 oct 2026) | Blog de Stellar (200), enlaza al repo Tilca-Go- | «Both won their categories, along with Tilca Go! and BOBT» |
| Asistente Maxi / HyperFlow: 1.er lugar InnovaHack Santa Cruz 2026 (equipo NexoLab) | CAINCO (200) y UPSA (200); La Razón caída (521) | CAINCO nombra a Oziel Ramos entre los seis integrantes |
| Lifetime Sentence: 2.º puesto GUILD Game Jam 2026 (equipo Artika) | Post de Global Leadership Makers en LinkedIn (200 sin login) | «Lifetime Sentence, de Artika, obtuvo el segundo puesto» |
| Mathville: 2.º lugar (Primer Ciclo), XXI Feria Universitaria de Ciencia y Tecnología UCB 2024 | Nota de la UCB La Paz (200) | Lista «2do lugar Mathville — Ingeniería de Sistemas»; no nombra a los integrantes |
| SeedFi: solo participación (Ethereum Buildathon) | Sin evidencia pública encontrada | No mostrar premio |
| Credencial Google Cloud Data Analytics | Credly (200) | Emitida a OZIEL RODMAN RAMOS TORREZ |

## Notas

- Petapult, PenguinGamesStore y UnderConcreteBells son repositorios privados. hipermaxi_innova también es privado.
- dawg tiene un despliegue en un VPS y sale como zip para itch.io (DESPLIEGUE.md), pero no aparece en el perfil de itch.io de ozioziel (ahí solo está Lifetime Sentence) y no tiene dominio público verificable.
- Los repos públicos GeTa-Frontend (`client/.env`) y HuellitasFind-TecnologiasWeb (`.env` con `WIT_TOKEN`) tienen archivos `.env` en el historial. No se leyeron ni se copiaron los valores; se recomienda rotar el token de Wit.ai y quitar esos archivos.
- Workville y Tilca Go corren en Stellar Testnet: sin dinero real.

## Todas las URL comprobadas

| URL | Estado | URL final (si redirige) |
|---|---|---|
| http://144.22.43.169:3001/api/v1/health | sin respuesta |  |
| http://144.22.43.169:3001/docs | sin respuesta |  |
| https://1penguingraph.netlify.app | 200 |  |
| https://bell7738.com/ | 200 |  |
| https://es.linkedin.com/posts/global-leadership-makers_guildgamedevjam2026-pixelplay-videojuegosbolivia-activity-7531837682239348736-NjYH | 200 |  |
| https://es.linkedin.com/posts/myworkville_workville-freelancers-trabajoremoto-activity-7527487677366104064-k4cI | 200 |  |
| https://github.com/Holorololo/ControlHand | 200 |  |
| https://github.com/dan-tats-ozi/HuellitasFind | 200 |  |
| https://github.com/daniel69zz/hipermaxi_innova | 404 |  |
| https://github.com/ozioziel | 200 |  |
| https://github.com/ozioziel/GeTa-Frontend | 200 |  |
| https://github.com/ozioziel/Good4Gold---Frontend | 200 |  |
| https://github.com/ozioziel/HuellitasFind-TecnologiasWeb | 200 |  |
| https://github.com/ozioziel/Lifetime-Sentence | 200 |  |
| https://github.com/ozioziel/Montuno | 200 |  |
| https://github.com/ozioziel/NasaAppChallenge2026-Frontend | 200 |  |
| https://github.com/ozioziel/PenguinArcade | 200 |  |
| https://github.com/ozioziel/PenguinGraph | 200 |  |
| https://github.com/ozioziel/Petapult | 404 |  |
| https://github.com/ozioziel/PortalHipermaxi-Frontend | 200 |  |
| https://github.com/ozioziel/Rag-PinguinoSabio | 200 |  |
| https://github.com/ozioziel/Savia | 200 |  |
| https://github.com/ozioziel/Stellar-Build | 200 |  |
| https://github.com/ozioziel/Tilca-Go- | 200 |  |
| https://github.com/ozioziel/Workville | 200 |  |
| https://github.com/ozioziel/dawg | 200 |  |
| https://github.com/ozioziel/mapia | 200 |  |
| https://github.com/ozioziel/tic-network-hub | 200 |  |
| https://gold2life.bell7738.com | 200 |  |
| https://grafos-algoritmos.vercel.app/ | 200 |  |
| https://hemeroteca.larazon.bo/energias-negocios/2026/06/20/nexolab-talento-joven-que-triunfa-en-la-innovahack-2026/ | 521 |  |
| https://itch.io/jam/guild-gam-jam-2026 | 200 |  |
| https://itch.io/jam/guild-gam-jam-2026/results | 200 | https://itch.io/jam/guild-gam-jam-2026 |
| https://jukora.oziel.dev | 200 |  |
| https://jukora.oziel.dev/ | 200 |  |
| https://lpz.ucb.edu.bo/xxi-feria-universitaria-de-ciencia-y-tecnologia-ing-roberto-carranza-estivariz-2024/ | 200 |  |
| https://myworkville.com | 200 |  |
| https://myworkville.com/ | 200 |  |
| https://oziel.dev | 200 |  |
| https://ozioziel.github.io/tic-network-hub/ | 200 |  |
| https://ozioziel.itch.io/ | 200 |  |
| https://ozioziel.itch.io/lifetime-sentence | 200 |  |
| https://raw.githubusercontent.com/Holorololo/ControlHand/HEAD/docs/media/controlhand-car.jpg | 404 |  |
| https://savia.oziel.dev | sin respuesta |  |
| https://stellar.expert/explorer/testnet/contract/CB42MFK5XZJBXWAHYXI6VCP3N75GQBNPAX77JK6W3ARIRK7N6YKHHUVO | 200 |  |
| https://stellar.org/blog/ecosystem/stellar-ambassador-program-september-october-2026 | 200 |  |
| https://tilcago.bell7738.com/ | 200 |  |
| https://wa.me/59178831211 | 200 | https://api.whatsapp.com/send/?phone=59178831211&text&type=phone_number&app_absent=0 |
| https://www.cainco.org.bo/innovahack-2026-corona-a-nexolab-como-gran-ganador-de-la-segunda-edicion-del-hackathon-mas-importante-de-bolivia/ | 200 |  |
| https://www.credly.com/badges/2077fe64-ee88-488a-ba3a-6f04930aabbb/public_url | 200 |  |
| https://www.instagram.com/oziel_ramos_torrez/ | 200 (sitio que suele bloquear bots; la página carga como muro de inicio de sesión, perfil no comprobado) |  |
| https://www.linkedin.com/in/oziel-rodman-ramos-torrez-98b914403 | 999 · bloquea bots |  |
| https://www.linkedin.com/in/oziel-rodman-ramos-torrez/ | 999 · bloquea bots |  |
| https://www.tiktok.com/@ozi_oziel | 200 (sitio que suele bloquear bots; la página carga como muro de inicio de sesión, perfil no comprobado) |  |
| https://www.upsa.edu.bo/innovahack-2026-reunio-en-la-upsa-a-talento-joven-boliviano-para-desarrollar-soluciones-tecnologicas-a-desafios-reales/ | 200 |  |
| https://www.youtube.com/watch?v=tTSK7wsnArw | 200 |  |
