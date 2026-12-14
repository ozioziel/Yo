import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="page page-404">
      <p className="nf-code" aria-hidden="true">
        404
      </p>
      <h1 className="nf-title">Esta página se fue al espacio.</h1>
      <p className="nf-text">El enlace no existe o cambió de lugar.</p>
      <nav className="nf-links" aria-label="Volver">
        <Link to="/">Inicio</Link>
        <Link to="/proyectos">Proyectos</Link>
        <Link to="/sobre-mi">Sobre mí</Link>
        <Link to="/contacto">Contacto</Link>
      </nav>
    </div>
  );
}
