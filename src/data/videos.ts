/**
 * Videos públicos de Oziel en TikTok que se muestran en el Inicio (escena «Edición de video").
 * Se reproducen con el reproductor oficial de TikTok (iframe), no se descargan ni se copian.
 * Para sumar un pitch: añadir { kind: 'pitch' } con su id de TikTok.
 */
export interface ReelVideo {
  id: string;
  account: string;
  /** nombre corto para el clip de la línea de tiempo */
  clip: string;
  title: string;
  tag: string;
  kind: 'edit' | 'evento' | 'pitch';
}

export const TIKTOK_PROFILE = 'https://www.tiktok.com/@ozi_oziel';

export const REELS: ReelVideo[] = [
  { id: '7718791885107580166', account: 'ozi_oziel', clip: 'Edit sistemas', title: '«Te love you mucho, sistemas»', tag: '#edit #sistemas', kind: 'edit' },
  { id: '7712601051035225364', account: 'ozi_oziel', clip: 'GUILD · DevFest', title: 'GUILD Game Jam en DevFest', tag: '#guildgamejam #devfest', kind: 'evento' },
  { id: '7715963799093644545', account: 'ozi_oziel', clip: 'GUILD · PixelPlay', title: 'GUILD Game Jam · PixelPlay', tag: '#guild #pixelplay', kind: 'evento' },
  { id: '7710000828991556916', account: 'ozi_oziel', clip: 'Gen E', title: 'Build & Chill con Gen E', tag: '#buildandchill #gene', kind: 'evento' },
  { id: '7708200969745550613', account: 'ozi_oziel', clip: 'Pingüinos IA', title: 'Pingüinos con IA', tag: '#IA', kind: 'edit' },
  { id: '7648690272137776405', account: 'ozi_oziel', clip: 'InnovaHack', title: 'Mi segunda hackathon: InnovaHack Santa Cruz', tag: '#innovahack #upsa', kind: 'evento' },
  { id: '7708182117007543604', account: 'myworkville', clip: 'Pitch Workville', title: 'Presentación de Workville', tag: '@myworkville', kind: 'pitch' },
];

export const tiktokUrl = (v: ReelVideo) => `https://www.tiktok.com/@${v.account}/video/${v.id}`;

export const tiktokPlayer = (id: string) =>
  `https://www.tiktok.com/player/v1/${id}?autoplay=1&muted=1&loop=1&controls=0&progress_bar=0&play_button=0&volume_control=0&fullscreen_button=0&timestamp=0&music_info=0&description=0&rel=0&native_context_menu=0&closed_caption=0`;
