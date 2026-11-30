import { useEffect, useState, type CSSProperties } from 'react';
import { createRoot } from 'react-dom/client';
import '../src/styles/main.scss';
import { albumConcepts, cameraDuration, Files, Goal, Intro, MediaSequence, Multitasking, OutroConfetti, Shade, Weather, type ConfettiOrigin } from './scenes';
import './film.scss';

const shots = [
  { id: 'opening', duration: 3100, Scene: Intro },
  { id: 'shade', duration: 4400, Scene: Shade, title: 'Пункт управления', detail: 'control center' },
  { id: 'weather', duration: 3150, Scene: Weather, title: 'Погода', detail: 'Progressive blur' },
  { id: 'recents', title: 'Многозадачность', detail: 'recent apps' },
  { id: 'camera', duration: cameraDuration, albumPhase: -1, title: 'Камера', detail: 'viewfinder' },
  ...albumConcepts.map((concept, albumPhase) => ({
    id: concept.id,
    duration: albumPhase === 0 ? 6500 : 5200,
    albumPhase,
    title: concept.title,
  })),
  { id: 'wallpapers', duration: 4700, title: 'Обои', detail: 'wallpaper carousel' },
  { id: 'files', duration: 8500, Scene: Files, title: 'Файлы', detail: 'batch move' },
  { id: 'goal', duration: 13500, title: 'Напоминания', detail: 'daily goal' },
  { id: 'closing' },
];

function scaleToWindow() {
  return Math.min(innerWidth / 1600, innerHeight / 900);
}

function chapterFromUrl() {
  const chapter = location.hash.slice(1);
  return Math.max(0, shots.findIndex(shot => shot.id === (chapter === 'success' ? 'goal' : chapter)));
}

function Film() {
  const [index, setIndex] = useState(chapterFromUrl);
  const [scale, setScale] = useState(scaleToWindow);
  const [confettiOrigin, setConfettiOrigin] = useState<ConfettiOrigin>();
  const [galleryInteraction, setGalleryInteraction] = useState(0);
  const shot = shots[index];
  const { id, title } = shot;
  const detail = 'detail' in shot ? shot.detail : undefined;
  const duration = 'duration' in shot ? shot.duration : undefined;
  const Scene = 'Scene' in shot ? shot.Scene : undefined;
  const albumPhase = 'albumPhase' in shot ? shot.albumPhase : undefined;
  const mediaPhase = id === 'wallpapers' ? 'wallpapers' : albumPhase;
  const showGoal = id === 'goal' || id === 'closing';
  const closing = confettiOrigin !== undefined;
  useEffect(() => {
    if (duration === undefined || closing) return;
    const timer = setTimeout(() => setIndex(i => i + 1), duration);
    return () => clearTimeout(timer);
  }, [index, duration, closing, galleryInteraction]);
  useEffect(() => {
    const resize = () => setScale(scaleToWindow());
    window.addEventListener('resize', resize);
    return () => window.removeEventListener('resize', resize);
  }, []);
  useEffect(() => {
    const jumpToChapter = () => {
      const chapter = chapterFromUrl();
      if (chapter === index) return;
      setConfettiOrigin(undefined);
      setIndex(chapter);
    };
    window.addEventListener('hashchange', jumpToChapter);
    return () => window.removeEventListener('hashchange', jumpToChapter);
  }, [index]);
  const openCamera = () => setIndex(i => shots[i].id === 'recents' ? i + 1 : i);
  return <main aria-label="Mobile UI 2026. Динамическая демонстрация мобильного интерфейса DRO">
    <div className={'film ' + (showGoal ? 'goal' : id)} data-closing={closing || undefined}
      style={{'--fit':scale, '--shot-time': duration === undefined ? undefined : `${duration}ms`} as CSSProperties}>
      <div className="grid" aria-hidden="true">{Array.from({length:24}, (_,i) => <i key={i} style={{left: (i%6)*20+'%', top: Math.floor(i/6)*100/3+'%'}}/>)}</div>
      <div className="film-content" aria-hidden={closing || undefined}>
        {(Scene || showGoal || id === 'recents') && <div key={id} className="shot" ref={node => node?.setAttribute('inert','')}>
          {Scene && <Scene/>}
          {showGoal && <Goal onCelebrate={setConfettiOrigin} startCompleted={id === 'closing'}/>}
          {id === 'recents' && <Multitasking onCameraOpened={openCamera}/>}
        </div>}
        {mediaPhase !== undefined && <div key={`media-${location.hash}`} className="shot gallery-scene">
          <MediaSequence phase={mediaPhase} onInteract={() => setGalleryInteraction(count => count + 1)}/>
        </div>}
        <div className="office">DRO_<small>design &amp; research<br/>office</small></div>
        {title && <div key={`caption-${id}`} className="caption">
          <small>{String(index).padStart(2, '0')}.</small><h2>{title}_</h2>{detail && <small>{detail}</small>}
        </div>}
      </div>
      {closing && <h2 className="end-title">KOS Design 2026</h2>}
    </div>
    {confettiOrigin && <OutroConfetti origin={confettiOrigin}/>}
  </main>;
}

createRoot(document.getElementById('root')!).render(<Film/>);
