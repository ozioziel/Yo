import '@fontsource-variable/fredoka';
import '@fontsource-variable/nunito';
import '@fontsource-variable/bodoni-moda';
import '@fontsource-variable/inter-tight';
import '@fontsource-variable/jetbrains-mono';
import '@fontsource-variable/fraunces';
import '@fontsource/anton';
import '@fontsource/unifrakturmaguntia/latin-400.css';
import { StrictMode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { AppRoutes } from './App';
import HeadManager from './site/HeadManager';
import './styles/global.css';
import './styles/site.css';

const container = document.getElementById('root')!;
const app = (
  <StrictMode>
    <BrowserRouter>
      <HeadManager />
      <AppRoutes />
    </BrowserRouter>
  </StrictMode>
);

// Pages prerendered by scripts/prerender.mjs are hydrated; the Relax Zone and
// the dev server render from scratch.
if (container.dataset.ssr === '1' && location.pathname.replace(/\/+$/, '') !== '/relax-zone') {
  hydrateRoot(container, app, {
    onRecoverableError: err => {
      if (import.meta.env.DEV) console.warn('[hydrate]', err);
    },
  });
} else {
  container.replaceChildren();
  createRoot(container).render(app);
}
