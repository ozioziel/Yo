/**
 * Server/loading view of the Relax Zone (the penguin experience is client-only).
 * Gives crawlers and slow connections a real description.
 */
export default function RelaxFallback() {
  return (
    <div className="relax-fallback route-loading" role="status">
      <h1>Relax Zone · mis pingüinos</h1>
      <p>Un mundo interactivo de pingüinos animados, estaciones del año y pequeñas historias, que creé con React, TypeScript y Phaser.</p>
      <p>Cargando…</p>
    </div>
  );
}
