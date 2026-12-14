import { lazy, Suspense, type ReactNode } from 'react';
import { Route, Routes } from 'react-router-dom';
import SiteLayout from './site/SiteLayout';
import Inicio from './pages/Inicio';
import SobreMi from './pages/SobreMi';
import Proyectos from './pages/Proyectos';
import Contacto from './pages/Contacto';
import Servicio from './pages/Servicio';
import NotFound from './pages/NotFound';
import RelaxFallback from './pages/RelaxFallback';
import RelaxBack from './pages/RelaxBack';

/**
 * Relax Zone = the original penguin Home (src/pages/Home.tsx), kept untouched.
 * It is client-only (Phaser), so the server renders a crawlable description.
 */
const RelaxZone = lazy(() => import('./pages/Home'));

export function AppRoutes({ relax }: { relax?: ReactNode }) {
  return (
    <Routes>
      <Route
        path="/relax-zone"
        element={
          <>
            {relax ?? (
              <Suspense fallback={<RelaxFallback />}>
                <RelaxZone />
              </Suspense>
            )}
            <RelaxBack />
          </>
        }
      />
      <Route element={<SiteLayout />}>
        <Route path="/" element={<Inicio />} />
        <Route path="/sobre-mi" element={<SobreMi />} />
        <Route path="/proyectos" element={<Proyectos />} />
        <Route path="/portafolio" element={<Proyectos />} />
        <Route path="/contacto" element={<Contacto />} />
        <Route path="/servicios/:slug" element={<Servicio />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
