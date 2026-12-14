import { Intro, Paper } from './inicio/scenes1';
import { Ocean } from './inicio/ocean';
import { AiChat, Business, VideoEdit, WebSystems } from './inicio/scenes2';
import { Awards, Closing, ProjectsWall, WholeSite } from './inicio/scenes3';

/**
 * `/` — a scroll film of 11 full-screen scenes (see inicio/film.ts):
 * intro, quién soy, lo que hago (mar), páginas web y sistemas, video, IA,
 * negocios, premios, proyectos, todo el sitio y cierre.
 */
export default function Inicio() {
  return (
    <div className="page page-inicio film">
      <Intro />
      <Paper />
      <Ocean />
      <WebSystems />
      <VideoEdit />
      <AiChat />
      <Business />
      <Awards />
      <ProjectsWall />
      <WholeSite />
      <Closing />
    </div>
  );
}
