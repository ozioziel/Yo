#!/usr/bin/env node
/**
 * Static HTML for every public route, so search engines (and people on slow
 * connections) get the full page, its <head> metadata and JSON-LD without
 * running JavaScript. React hydrates it afterwards (src/main.tsx).
 *
 *   1. vite build              -> dist/ (client)
 *   2. vite build --ssr        -> dist-ssr/entry-server.js
 *   3. node scripts/prerender.mjs
 *
 * Writes dist/<route>/index.html, dist/404.html, dist/sitemap.xml and .gz copies
 * of every text file (nginx gzip_static).
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import zlib from 'node:zlib';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.join(ROOT, 'dist');
const SSR = path.join(ROOT, 'dist-ssr', 'entry-server.js');
const SITE = 'https://oziel.dev';

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
// JSON inside <script>: never let "</script" close the tag
const json = o => JSON.stringify(o).replace(/</g, '\\u003c');

const { render, routes, sitemapImages } = await import(pathToFileURL(SSR).href);
const template = fs.readFileSync(path.join(DIST, 'index.html'), 'utf8');
if (!template.includes('<!--ssr-head-->') || !template.includes('<!--ssr-app-->')) {
  throw new Error('[prerender] dist/index.html no tiene los marcadores <!--ssr-head--> / <!--ssr-app-->');
}

// The Relax Zone loads in a chain (app -> Home -> createGame -> Phaser). Telling
// the browser about those chunks up front downloads them in parallel.
const ASSETS = fs.readdirSync(path.join(DIST, 'assets'));
const RELAX_PRELOAD = ['Home', 'createGame', 'phaser'].flatMap(n =>
  ASSETS.filter(f => f.startsWith(n + '-') && /\.(js|css)$/.test(f)).map(f =>
    f.endsWith('.css') ? `<link rel="stylesheet" href="/assets/${f}" />` : `<link rel="modulepreload" href="/assets/${f}" />`,
  ),
);

function headFor(meta) {
  const url = SITE + (meta.path === '/' ? '/' : meta.path);
  const tags = [
    ...(meta.path === '/relax-zone' ? RELAX_PRELOAD : []),
    `<title>${esc(meta.title)}</title>`,
    `<meta name="description" content="${esc(meta.description)}" />`,
    `<meta name="robots" content="${meta.noindex ? 'noindex, follow' : 'index, follow, max-image-preview:large'}" />`,
    meta.noindex ? '' : `<link rel="canonical" href="${url}" />`,
    `<meta property="og:type" content="${meta.type}" />`,
    `<meta property="og:title" content="${esc(meta.title)}" />`,
    `<meta property="og:description" content="${esc(meta.description)}" />`,
    `<meta property="og:url" content="${url}" />`,
    `<meta property="og:image" content="${esc(meta.image)}" />`,
    `<meta property="og:image:alt" content="${esc(meta.imageAlt)}" />`,
    `<meta name="twitter:title" content="${esc(meta.title)}" />`,
    `<meta name="twitter:description" content="${esc(meta.description)}" />`,
    `<meta name="twitter:image" content="${esc(meta.image)}" />`,
    ...meta.jsonLd.map(b => `<script type="application/ld+json" data-ld="1">${json(b)}</script>`),
  ];
  return tags.filter(Boolean).join('\n    ');
}

function page(url) {
  const { html, meta } = render(url);
  const route = meta.path === '/' ? 'inicio' : meta.path.split('/')[1] || 'inicio';
  return {
    meta,
    out: template
      .replace(/<!--ssr-head-->[\s\S]*?<!--\/ssr-head-->/, headFor(meta))
      .replace('<html lang="es">', `<html lang="es" data-route="${route}">`)
      .replace('<div id="root"><!--ssr-app--></div>', `<div id="root" data-ssr="1">${html}</div>`),
  };
}

const today = new Date().toISOString().slice(0, 10);
const entries = [];
for (const url of routes) {
  const { meta, out } = page(url);
  const file = url === '/' ? path.join(DIST, 'index.html') : path.join(DIST, url.slice(1), 'index.html');
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, out);
  if (!meta.noindex) entries.push({ url, images: sitemapImages(url) });
  console.log(`[prerender] ${url} -> ${path.relative(ROOT, file)}`);
}

// 404 page (nginx serves it with status 404 for unknown paths)
fs.writeFileSync(path.join(DIST, '404.html'), page('/404').out);

const priority = url => (url === '/' ? '1.0' : url === '/sobre-mi' || url === '/proyectos' ? '0.9' : url.startsWith('/servicios/') ? '0.8' : '0.6');
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${entries
  .map(
    e => `  <url>
    <loc>${SITE}${e.url === '/' ? '/' : e.url}</loc>
    <lastmod>${today}</lastmod>
    <priority>${priority(e.url)}</priority>${e.images
      .map(
        i => `
    <image:image>
      <image:loc>${esc(i.loc)}</image:loc>
    </image:image>`,
      )
      .join('')}
  </url>`,
  )
  .join('\n')}
</urlset>
`;
fs.writeFileSync(path.join(DIST, 'sitemap.xml'), sitemap);
fs.rmSync(path.join(ROOT, 'dist-ssr'), { recursive: true, force: true });

// precompressed copies for nginx gzip_static
let gz = 0;
const walk = dir => {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const f = path.join(dir, e.name);
    if (e.isDirectory()) walk(f);
    else if (/\.(js|css|html|json|svg|xml|txt|gltf)$/.test(e.name) && fs.statSync(f).size > 1024) {
      fs.writeFileSync(f + '.gz', zlib.gzipSync(fs.readFileSync(f), { level: 9 }));
      gz++;
    }
  }
};
walk(DIST);
console.log(`[prerender] ${gz} archivos .gz`);
console.log(`[prerender] sitemap.xml con ${entries.length} URLs`);
