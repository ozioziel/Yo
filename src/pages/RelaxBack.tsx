import { Link, useNavigate } from 'react-router-dom';

/**
 * A clear way out of the Relax Zone, drawn like the original "Ver portafolio"
 * button. Lives outside src/pages/Home.tsx so the game stays untouched.
 */
export default function RelaxBack() {
  const navigate = useNavigate();
  return (
    <Link
      to="/"
      className="relax-back"
      onClick={ev => {
        const idx = (window.history.state as { idx?: number } | null)?.idx ?? 0;
        if (idx > 0) {
          ev.preventDefault();
          navigate(-1);
        }
      }}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M19 12H6M11 6l-6 6 6 6" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      Volver
    </Link>
  );
}
