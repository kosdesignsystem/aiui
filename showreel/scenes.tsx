import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AlbumsScreen as CoverAlbums } from '../src/web/Gallery/albums';
import { PhotoScreen } from '../src/web/Gallery/screen';
import { galleryPhotos, galleryRoutes, type GalleryPhoto } from '../src/web/Gallery/model';
import { AlbumsScreen as TabAlbums } from '../src/web/Gallery2/albums';
import { gallery2Routes } from '../src/web/Gallery2/model';
import { AlbumsScreen as CatalogAlbums } from '../src/web/GalleryCatalog/albums';
import { AlbumsScreen as MosaicAlbums } from '../src/web/Gallery3/albums';
import { gallery3Routes } from '../src/web/Gallery3/model';
import { FlowPage, FlowPageList } from '../src/web/FlowPage';
import { PlanProgress, ReminderRow } from '../src/web/Reminders/components';
import { CongratulationsModal, GoalSetupModal } from '../src/web/Reminders/modals';
import { getRemindersByFilter, groupReminders, reminderSeeds } from '../src/web/Reminders/model';
import { DAILY_GOAL_DEFAULT } from '../src/web/Reminders/progress';
import { LauncherStatus } from '../src/web/MyPhone/chrome';
import { ControlShade } from '../src/web/MyPhone/shade';
import { RecentApps } from '../src/web/MyPhone/recents';
import { recentApps, type RecentTransitionBounds } from '../src/web/MyPhone/model';
import { Header } from '../src/ui/Header';
import { Icon } from '../src/ui/Icon';
import { List } from '../src/ui/List';
import '../src/web/MyPhone/launcher.scss';
import '../src/web/Reminders/screen.scss';
import emblem from './assets/title-emblem.png';
import blueDaisy from './source/image 182.png';
import lilacMeadow from './source/image 195.png';
import goldenMeadow from './source/image 191.png';
import bluePetals from './source/image 184.png';
import { FilesScreen, filesTimeline, filesTouchLead, type FilesTouch } from './files';
import { playConfetti } from './confetti';
import { GalleryDemo } from './gallery-motion';

const noop = () => {};
const weather = recentApps.find(app => app.id === 'weather')!;
const camera = recentApps.find(app => app.id === 'camera')!;

function useCues(actions: [number, () => void][], ready = true) {
  useEffect(() => {
    if (!ready) return;
    const timers = actions.map(([time, action]) => window.setTimeout(action, time));
    return () => timers.forEach(clearTimeout);
  }, [ready]); // Run the cues once when the scene is ready.
}

export function Intro() {
  return <><div className="spectrum"/><img className="emblem" src={emblem} alt=""/>
    <h1 className="film-title">Mobile UI_</h1><span className="edition">2026</span>
    <p className="credit">Команда_<br/>DRO Mobile<br/>UI / UX / Motion</p></>;
}

export type ConfettiOrigin = { x: number; y: number };

export function OutroConfetti({ origin }: { origin: ConfettiOrigin }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const { x, y } = origin;

  useEffect(() => {
    if (!canvas.current || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    return playConfetti(canvas.current, { x, y });
  }, [x, y]);

  return <canvas ref={canvas} className="end-confetti" aria-hidden="true"/>;
}

function Phone({ children, darkStatus = false, className = '', navigation = <i className="home-ring"/> }: {
  children: ReactNode;
  darkStatus?: boolean;
  className?: string;
  navigation?: ReactNode;
}) {
  return <div className={('device ' + className).trim()}><div className="surface launcher-screen">
    {children}<LauncherStatus dark={darkStatus}/><i className="lens"/>{navigation}
  </div></div>;
}

const hourlyForecast = [
  ['Сейчас', '☀️'], ['9:00', '☁️'], ['12:00', '🌦️'], ['15:45', '🌤️'],
];
const weeklyForecast = [
  ['Сегодня', '☀️'], ['Вторник', '☀️'], ['Среда', '☁️'], ['Четверг', '🌤️'],
  ['Пятница', '☁️'], ['Суббота', '🌦️'], ['Воскресенье', '🌤️'],
];

function ForecastNavigation() {
  return <div className="forecast-navigation" aria-hidden="true">
    <Icon name="mobile-back-outline" width={23} height={23} aria-hidden/>
    <Icon name="mobile-home" width={23} height={23} aria-hidden/>
    <i/>
  </div>;
}

function ForecastScreen() {
  return <div className="forecast-screen">
    <div className="forecast-content">
      <section className="forecast-current" aria-label="Текущая погода в Москве">
        <small>Обновлено в 12:30</small>
        <h3>Москва</h3>
        <div className="forecast-temperature">+30° <span aria-hidden="true">☀️</span></div>
        <p>Ощущается как +29°</p>
        <strong>Ясно</strong>
        <div className="forecast-metrics">
          <p>Ветер: 1 м/с, СЗ</p>
          <p>Давление: 744 мм рт. ст.</p>
          <p>Влажность: 63%</p>
        </div>
      </section>
      <section className="forecast-panel">
        <h4>Прогноз на 24 часа</h4>
        <ul className="forecast-hourly">
          {hourlyForecast.map(([time, icon]) => <li key={time}>
            <time>{time}</time><span className="forecast-condition" aria-hidden="true">{icon}</span><b>+12°</b>
          </li>)}
        </ul>
      </section>
      <section className="forecast-panel">
        <h4>Прогноз на 7 дней</h4>
        <ul className="forecast-weekly">
          {weeklyForecast.map(([day, icon], index) => <li key={day}>
            <span><time>{14 + index} сентября</time><b>{day}</b></span>
            <b>2 м/с</b><span className="forecast-condition" aria-hidden="true">{icon}</span><b>+13°</b><span>+13°</span>
          </li>)}
        </ul>
      </section>
    </div>
    <div className="forecast-blur forecast-blur--top" aria-hidden="true"><i/><i/><i/><i/></div>
    <div className="forecast-blur forecast-blur--bottom" aria-hidden="true"><i/><i/><i/><i/></div>
    <div className="forecast-toolbar" aria-hidden="true">
      <Icon name="menu" width={22} height={22} aria-hidden/>
      <div className="forecast-pages"><Icon name="place" width={15} height={15} aria-hidden/><i/><i/><i/><i/></div>
      <Icon name="arrow-repeat" width={24} height={24} aria-hidden/>
    </div>
  </div>;
}

function ForecastPhone({ className = '' }: { className?: string }) {
  return <Phone className={`forecast-phone ${className}`} navigation={<ForecastNavigation/>}>
    <ForecastScreen/>
  </Phone>;
}

export function Shade() {
  const ref = useRef<HTMLDivElement>(null);
  const toggle = (n: number) => ref.current?.querySelectorAll<HTMLButtonElement>('.launcher-shade__quick button')[n]?.click();
  useCues([[1100, () => toggle(0)], [1850, () => toggle(3)], [2550, () => toggle(2)]]);
  return <div ref={ref} className="weather-stage">
    <div className="forecast-glow" aria-hidden="true"/>
    <Phone className="departing-phone"><div className="launcher-wallpaper"/>
      <ControlShade onClose={noop} onSettings={noop}/>
    </Phone>
    <ForecastPhone className="arriving-phone"/>
  </div>;
}

export function Weather() {
  return <div className="weather-stage">
    <div className="forecast-glow" aria-hidden="true"/>
    <ForecastPhone/>
    <dl className="forecast-callouts">
      <div className="forecast-callout forecast-callout--status">
        <dt>Status bar</dt><dd>Поверх контента, с плавным размытием</dd>
      </div>
      <div className="forecast-callout forecast-callout--navigation">
        <dt>Navigation bar</dt><dd>Прогноз прокручивается под панелью</dd>
      </div>
    </dl>
  </div>;
}

const filesSwipe = { start: 850, dragDuration: 540, releaseDuration: 230 };

export function Multitasking({ onCameraOpened }: { onCameraOpened: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const foldRef = useRef<HTMLDivElement>(null);
  const [folding, setFolding] = useState(true);
  const [foldTarget, setFoldTarget] = useState<CSSProperties>();
  const [filesDismissal, setFilesDismissal] = useState<'swiping' | 'closed'>();

  function prepareWeatherFold(_: string, bounds: RecentTransitionBounds) {
    const frame = foldRef.current?.getBoundingClientRect();
    if (!frame?.width || !frame.height) {
      setFolding(false);
      return;
    }

    // RecentApps reports screen coordinates, including the showreel's viewport scale.
    setFoldTarget({
      '--fold-x': `${(bounds.left + bounds.width / 2) / frame.width * 100 - 50}%`,
      '--fold-y': `${(bounds.top + bounds.height / 2) / frame.height * 100 - 50}%`,
      '--fold-scale-x': bounds.width / frame.width,
      '--fold-scale-y': bounds.height / frame.height,
    } as CSSProperties);
  }

  function scrollToApp(id: string) {
    const track = ref.current?.querySelector<HTMLElement>('.launcher-recents__track');
    const card = track?.querySelector<HTMLElement>('[data-recent-id="' + id + '"]');
    const behavior = matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth';
    if (track && card) track.scrollTo({left: card.offsetLeft + (card.offsetWidth - track.clientWidth) / 2, behavior});
  }
  useCues([
    [160, () => scrollToApp('files')],
    [filesSwipe.start, () => setFilesDismissal('swiping')],
    [filesSwipe.start + filesSwipe.dragDuration + filesSwipe.releaseDuration, () => setFilesDismissal('closed')],
  ], !folding);

  useLayoutEffect(() => {
    if (filesDismissal !== 'closed') return;
    const track = ref.current?.querySelector('.launcher-recents__track');
    // The next slide takes the same scroll position, so the track may not emit scroll on its own.
    track?.dispatchEvent(new Event('scroll'));
  }, [filesDismissal]);

  return <div ref={ref} className="recents-stage" data-files-dismissal={filesDismissal}
    onAnimationEnd={event => { if (event.animationName === 'expand-camera') onCameraOpened(); }}
    style={{
      '--files-drag-time': `${filesSwipe.dragDuration}ms`,
      '--files-release-time': `${filesSwipe.releaseDuration}ms`,
    } as CSSProperties}><Phone navigation={<>
    {folding && <ForecastNavigation/>}<i className="home-ring"/>
  </>}>
    <div className="launcher-wallpaper"/>
    <RecentApps initialActiveId="weather" transitioningAppId={folding ? 'weather' : undefined}
      onTransitionReady={prepareWeatherFold} onOpen={noop} onEmpty={noop}/>
    {folding && <div ref={foldRef} className={foldTarget ? 'weather-fold is-moving' : 'weather-fold'} style={foldTarget}
      onAnimationEnd={event => { if (event.target === event.currentTarget) setFolding(false); }}>
      <div className="weather-fold__content">
        <ForecastScreen/>
        <img className="preview-img" src={weather.preview} alt=""/>
      </div>
    </div>}
    {folding && <i className="recents-touch recents-touch--tap" aria-hidden="true"/>}
    {filesDismissal === 'swiping' && <i className="recents-touch recents-touch--swipe" aria-hidden="true"/>}
    <CameraPreview className="expand-camera"/>
  </Phone></div>;
}

function CameraPreview({ className = '', alt = '' }: { className?: string; alt?: string }) {
  return <div className={`camera-preview ${className}`.trim()}
    style={{ '--camera-preview': `url("${camera.preview}")` } as CSSProperties}>
    <img className="preview-img" src={camera.preview} alt={alt}/>
    <div className="camera-viewfinder"/>
  </div>;
}

const shutterSpeeds = [250, 200, 160, 125, 100, 80, 60];
const shutterTicks = Array.from({ length: 35 }, (_, index) => index);
const kelvinFormat = new Intl.NumberFormat('ru-RU');
const settingsTap = { down: 620, activate: 810, up: 920 };
const warmthTap = { down: 1690, activate: 1880, up: 2000 };
const shutterTap = { down: 6450, activate: 6600, up: 6760 };
const thumbnailTap = { down: 7750, activate: 7910, up: 8060 };
const warmthDrag = { start: 3230, duration: 680 };
const exposureStart = 4070;
const exposureDrag = { start: 4590, duration: 820 };
const cursorFade = { start: thumbnailTap.activate, duration: 150 };
const cursorMoves = [
  { from: 'entry', to: 'settings', start: 140, end: settingsTap.down },
  { from: 'settings', to: 'warmth', start: settingsTap.up, end: warmthTap.down },
  { from: 'warmth', to: 'warmth-slider', start: warmthTap.up, end: 2390 },
  { from: 'warmth-slider', to: 'exposure-slider', start: exposureStart, end: 4440 },
  { from: 'exposure-slider', to: 'shutter', start: 5790, end: shutterTap.down },
  { from: 'shutter', to: 'thumbnail', start: 7080, end: thumbnailTap.down },
];
const cursorContacts = [
  settingsTap, warmthTap, shutterTap, thumbnailTap,
  { down: warmthDrag.start - 130, up: warmthDrag.start + warmthDrag.duration + 155 },
  { down: exposureDrag.start - 130, up: exposureDrag.start + exposureDrag.duration + 155 },
];
const dimmedLight = .77;
const capturedLight = 1.3;
export const cameraDuration = thumbnailTap.activate + 600;

function photoGrade(light: number, warmth: number) {
  return `brightness(${light.toFixed(4)}) sepia(${(warmth * .2).toFixed(4)}) saturate(${(1 + warmth * .18).toFixed(4)})`;
}

function replaceGridLine(pixels: Uint8ClampedArray, offset: number, length: number, along: number, across: number) {
  for (let i = 0; i < length; i++, offset += along) {
    for (let channel = 0; channel < 3; channel++) {
      const index = offset + channel;
      const before = pixels[index - across];
      const after = pixels[index + 2 * across];
      pixels[index] = (2 * before + after) / 3;
      pixels[index + across] = (before + 2 * after) / 3;
    }
  }
}

function capturePhoto(source: HTMLImageElement): GalleryPhoto | null {
  // The live image occupies rows 232–1191 of the camera preview asset.
  const canvas = document.createElement('canvas');
  const width = canvas.width = 720;
  const height = canvas.height = 960;
  const context = canvas.getContext('2d');
  if (!context || !source.naturalWidth) return null;

  context.drawImage(source, 0, 232, width, height, 0, 0, width, height);
  const frame = context.getImageData(0, 0, width, height);
  const rowBytes = width * 4;
  // Remove the two-pixel guide lines baked into the preview, including their intersections.
  for (const x of [239, 479]) replaceGridLine(frame.data, x * 4, height, rowBytes, 4);
  for (const y of [319, 639]) replaceGridLine(frame.data, y * rowBytes, width, 4, rowBytes);
  context.putImageData(frame, 0, 0);

  context.filter = photoGrade(capturedLight, 1);
  context.drawImage(canvas, 0, 0);

  return {
    id: 'camera-capture', title: 'Снимок с камеры', takenAtLabel: '12 ноября 2026 13:52',
    albumIds: [], width, height, imageSrc: canvas.toDataURL('image/jpeg', .94),
  };
}

type CameraMode = 'capture' | 'menu' | 'warmth' | 'exposure' | 'ready' | 'release';

function CameraGalleryPhone({ cameraActive, playing, concept, onInteract }: {
  cameraActive: boolean;
  playing: boolean;
  concept: AlbumConcept;
  onInteract: () => void;
}) {
  const screen = useRef<HTMLDivElement>(null);
  const cursor = useRef<HTMLElement>(null);
  const thumbnail = useRef<HTMLButtonElement>(null);
  const viewer = useRef<HTMLDivElement>(null);
  const dismissedCapture = useRef(false);
  const [mode, setMode] = useState<CameraMode>('capture');
  const [closeUp, setCloseUp] = useState(false);
  const [kelvin, setKelvin] = useState(8200);
  const [speed, setSpeed] = useState(shutterSpeeds[0]);
  const [photo, setPhoto] = useState<GalleryPhoto | null>(null);
  const [viewingPhoto, setViewingPhoto] = useState(playing);
  const needsPhoto = mode === 'release' || viewingPhoto;
  const rememberCaptureDismissal = useCallback(({ activePhoto }: { activePhoto: GalleryPhoto | null }) => {
    if (!activePhoto) dismissedCapture.current = true;
  }, []);

  useCues([
    [settingsTap.activate, () => setMode('menu')],
    [warmthTap.activate, () => setMode('warmth')],
    [2250, () => setCloseUp(true)],
    [exposureStart, () => setMode('exposure')],
    [5480, () => setCloseUp(false)],
    [5710, () => setMode('ready')],
    [shutterTap.activate, () => setMode('release')],
    [thumbnailTap.activate, () => setViewingPhoto(true)],
  ], cameraActive);

  useEffect(() => {
    if (!needsPhoto) return;
    const preview = screen.current?.querySelector<HTMLImageElement>('.camera-preview .preview-img');
    const source = preview ?? new Image();
    if (!preview) source.src = camera.preview;

    let cancelled = false;
    const savePhoto = () => {
      if (!cancelled) setPhoto(capturePhoto(source));
    };
    if (source.naturalWidth) savePhoto();
    else void source.decode().then(savePhoto, noop);
    return () => { cancelled = true; };
  }, [needsPhoto]);

  useLayoutEffect(() => {
    if (!viewingPhoto || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const target = viewer.current?.querySelector<HTMLElement>('.gallery-viewer__media-shell');
    const start = thumbnail.current?.getBoundingClientRect();
    if (!target || !start) return;

    const end = target.getBoundingClientRect();
    const viewportScale = end.width / target.offsetWidth;
    const scale = start.width / end.width;
    const x = (start.x + start.width / 2 - end.x - end.width / 2) / viewportScale;
    const y = (start.y + start.height / 2 - end.y - end.height / 2) / viewportScale;
    const crop = (1 - start.height / (end.height * scale)) * 50;
    const animation = target.animate([
      { transform: `translate(${x}px, ${y}px) scale(${scale})`, clipPath: `inset(${crop}% 0 round ${12 / scale}px)` },
      { transform: 'none', clipPath: 'inset(0 round 0px)' },
    ], { duration: 520, easing: 'cubic-bezier(.22,.85,.18,1)' });
    return () => animation.cancel();
  }, [viewingPhoto, photo]);

  useEffect(() => {
    const node = screen.current;
    const pointer = cursor.current;
    const surface = node?.parentElement;
    if (!node || !pointer || !surface) return;

    const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const targets = new Map(Array.from(node.querySelectorAll<HTMLElement>('[data-camera-target]'),
      target => [target.dataset.cameraTarget, target]));
    const end = reduceMotion ? exposureDrag.start + exposureDrag.duration : cursorFade.start + cursorFade.duration;
    const start = performance.now();
    let frame: number;
    let lastKelvin = 8200;
    let lastSpeed = shutterSpeeds[0];

    function progress(elapsed: number, start: number, duration: number) {
      return reduceMotion ? Number(elapsed >= start + duration) : smoothStep(elapsed, start, duration);
    }

    const moveCursor = (elapsed: number) => {
      const move = cursorMoves.find(segment => elapsed <= segment.end) ?? cursorMoves[cursorMoves.length - 1];
      const from = targets.get(move.from)?.getBoundingClientRect();
      const to = targets.get(move.to)?.getBoundingClientRect();
      if (!from || !to) return;

      const travel = smoothStep(elapsed, move.start, move.end - move.start);
      const x = from.left + from.width / 2;
      const y = from.top + from.height / 2;
      const viewportX = x + (to.left + to.width / 2 - x) * travel;
      const viewportY = y + (to.top + to.height / 2 - y) * travel;
      // Keep the cursor over the same controls as the phone zooms.
      const bounds = node.getBoundingClientRect();
      const localX = (viewportX - bounds.left) * node.clientWidth / bounds.width;
      const localY = (viewportY - bounds.top) * node.clientHeight / bounds.height;
      const contact = cursorContacts.find(({ down, up }) => elapsed >= down && elapsed < up);
      const pressure = contact ? smoothStep(elapsed, contact.down, 90) * (1 - smoothStep(elapsed, contact.up - 95, 95)) : 0;
      const opacity = smoothStep(elapsed, 140, 160) * (1 - smoothStep(elapsed, cursorFade.start, cursorFade.duration));

      pointer.style.transform = `translate3d(${localX.toFixed(2)}px, ${localY.toFixed(2)}px, 0)`;
      pointer.style.setProperty('--cursor-pressure', pressure.toFixed(3));
      pointer.style.opacity = opacity.toFixed(3);
    };

    const adjust = (now: number) => {
      const elapsed = now - start;
      const warmth = progress(elapsed, warmthDrag.start, warmthDrag.duration);
      const shutter = progress(elapsed, exposureDrag.start, exposureDrag.duration);
      const steps = shutter * (shutterSpeeds.length - 1);
      const light = 1 + (dimmedLight - 1) * progress(elapsed, exposureStart, 280) + (capturedLight - dimmedLight) * shutter;

      surface.style.setProperty('--warmth', warmth.toFixed(4));
      node.style.setProperty('--shutter-steps', steps.toFixed(4));
      surface.style.setProperty('--camera-photo-grade', photoGrade(light, warmth));

      const nextKelvin = 8200 - Math.round(warmth * 34) * 100;
      const nextSpeed = shutterSpeeds[Math.round(steps)];
      if (nextKelvin !== lastKelvin) {
        lastKelvin = nextKelvin;
        setKelvin(nextKelvin);
      }
      if (nextSpeed !== lastSpeed) {
        lastSpeed = nextSpeed;
        setSpeed(nextSpeed);
      }
      if (!reduceMotion) moveCursor(elapsed);
      if (elapsed < end) frame = requestAnimationFrame(adjust);
    };

    frame = requestAnimationFrame(adjust);
    return () => cancelAnimationFrame(frame);
  }, [cameraActive]);

  return <Phone className={closeUp ? 'camera-phone camera-close-up' : 'camera-phone'}>
    {cameraActive && <div ref={screen} className="camera-screen" data-mode={mode} data-viewing-photo={viewingPhoto && !!photo}>
      <CameraPreview alt="Видоискатель камеры"/>
      <i className="camera-cursor-entry" data-camera-target="entry" aria-hidden="true"/>
      <i className="camera-settings-target" data-camera-target="settings" aria-hidden="true"/>
      <i ref={cursor} className="touch-indicator camera-cursor" aria-hidden="true"/>
      <div className="camera-controls" aria-hidden="true">
        <i className="camera-shutter" data-camera-target="shutter"/>
      </div>
      <button ref={thumbnail} type="button" className="camera-thumbnail" data-camera-target="thumbnail"
        aria-label="Открыть снимок в Галерее" disabled={!photo} onClick={() => setViewingPhoto(true)}>
        {photo && <img src={photo.imageSrc} alt=""/>}
      </button>
      <div className="camera-settings" aria-hidden="true">
        <span><i>±</i>Выдержка</span>
        <span><i data-camera-target="warmth"><b className="camera-thermometer"/></i>Теплота</span>
        <span><i>4:3</i>Формат</span>
        <span><i>#</i>Сетка</span>
      </div>
      <div className="camera-adjustment" aria-hidden="true">
        <div className="camera-readout camera-warmth">
          <span>теплота_</span><strong>{kelvinFormat.format(kelvin)} K</strong>
        </div>
        <div className="camera-readout camera-exposure">
          <span>выдержка_</span><strong>1/{speed}</strong>
        </div>
        <div className="camera-rail">
          <i className="camera-rail-button"><Icon name="close" width={21} height={21} aria-hidden/></i>
          <div className="camera-track">
            <div className="camera-gradient camera-warmth">
              <i className="camera-thumb" data-camera-target="warmth-slider"/>
            </div>
            <div className="camera-dial camera-exposure">
              <div className="camera-ruler">{shutterTicks.map(tick => <i key={tick}/>)}</div>
              <i className="camera-marker"/>
              <i className="camera-exposure-target" data-camera-target="exposure-slider"/>
            </div>
          </div>
          <i className="camera-rail-button"><Icon name="arrow-repeat" width={21} height={21} aria-hidden/></i>
        </div>
      </div>
    </div>}
    <MemoryRouter initialEntries={[cameraActive || viewingPhoto ? galleryRoutes.all : concept.path]}
      future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <GalleryDemo active={playing} cues={concept.cues} onInteract={onInteract} coverSequence>
        <Routes>
          <Route path={galleryRoutes.all} element={viewingPhoto && photo && (
            <div ref={viewer} className="camera-gallery">
              <PhotoScreen title="Все фото" photos={[photo, ...galleryPhotos]}
                initialPhotoId={dismissedCapture.current ? undefined : photo.id}
                onViewerStateChange={rememberCaptureDismissal} showNav navRoutes={{ ...galleryRoutes, albums: concept.path }}/>
            </div>
          )}/>
          <Route path={galleryRoutes.albums} element={<CoverAlbums/>}/>
        </Routes>
      </GalleryDemo>
    </MemoryRouter>
  </Phone>;
}

type AlbumConcept = {
  id: string;
  label: string;
  title: string;
  path: string;
  Screen: typeof CoverAlbums;
  darkStatus?: boolean;
  albumControls?: string;
  showCursor?: boolean;
  cues: [number, string][];
};

const nextMosaic = '.gallery3-album-card.is-active + .gallery3-album-card';
const tapLead = 340;
const tapTail = 220;

type TapPosition = { x: string; y: string };

function tapCues(
  time: number,
  selector: string,
  host: { current: HTMLElement | null },
  setTap: (position: TapPosition | null) => void,
): [number, () => void][] {
  const button = () => host.current?.querySelector<HTMLButtonElement>(selector);
  const click: [number, () => void] = [time, () => button()?.click()];
  return [
    [time - tapLead, () => {
      const frame = host.current?.getBoundingClientRect();
      const target = button()?.getBoundingClientRect();
      if (!frame || !target) return;

      setTap({
        x: `${(target.left + target.width / 2 - frame.left) / frame.width * 100}%`,
        y: `${(target.top + target.height / 2 - frame.top) / frame.height * 100}%`,
      });
    }],
    click,
    [time + tapTail, () => setTap(null)],
  ];
}

export const albumConcepts: AlbumConcept[] = [
  {
    id: 'gallery', label: 'A', title: 'Галерея',
    path: `${galleryRoutes.albums}?view=list`, Screen: CoverAlbums,
    cues: [
      [1260, '.is-viewer-mode .gallery-controls__button[aria-label="Назад"]'],
      [2620, '.gallery-screen__nav .ui-nav__item:nth-child(2)'],
      [4180, '.album-grid .album-slider__card[aria-label^="Путешествия,"]'],
    ],
  },
  {
    id: 'gallery-b', label: 'B', title: 'Альбомы v1',
    path: gallery2Routes.albums, Screen: TabAlbums, darkStatus: true,
    albumControls: '.gallery2-file',
    cues: [[1200, '.gallery2-file:nth-child(4)'], [2600, '.gallery2-file:nth-child(3)'], [3980, '.gallery2-file:first-child']],
  },
  {
    id: 'gallery-c', label: 'C', title: 'Альбомы v2',
    path: '/app/GalleryCatalog/albums', Screen: CatalogAlbums, darkStatus: true,
    albumControls: '.gallery-file__tab',
    cues: [
      [1200, '.gallery-file__tab[aria-label="Путешествия"]'],
      [2600, '.gallery-file__tab[aria-label="Коллеги"]'],
      [3980, '.gallery-file__tab[aria-label="Все снимки"]'],
    ],
  },
  {
    id: 'gallery-d', label: 'D', title: 'Альбомы v3',
    path: gallery3Routes.albums, Screen: MosaicAlbums,
    albumControls: '.gallery3-album-card:not(.is-active), .gallery3-album-slider',
    showCursor: false,
    cues: [[900, nextMosaic], [1850, nextMosaic], [2800, nextMosaic], [3750, nextMosaic]],
  },
];

export function MediaSequence({ phase, onInteract }: { phase: number | 'wallpapers'; onInteract: () => void }) {
  const [startedInGallery] = useState(phase !== 'wallpapers');
  const [showGallery, setShowGallery] = useState(startedInGallery);
  const [wallpaperIndex, setWallpaperIndex] = useState(0);
  const wallpapers = phase === 'wallpapers';
  const albumPhase = wallpapers ? albumConcepts.length - 1 : phase;

  useCues([[1100, () => setShowGallery(false)]], wallpapers && startedInGallery);
  useCues(wallpaperDesigns.slice(1).map((_, i) => [1500 + i * 900, () => setWallpaperIndex(i + 1)]), wallpapers);

  return <div className="media-stage" data-count={albumPhase + 1} data-handoff={wallpapers && startedInGallery}>
    {wallpapers && <div className="wallpaper-backdrop" aria-hidden="true">
      {wallpaperDesigns.map((design, i) => (
        <img key={design.src} src={design.src} data-active={i === wallpaperIndex} alt=""/>
      ))}
    </div>}
    <div className="media-stack">
      {showGallery && <div className="album-comparison" data-theme="light">
        <AlbumPanel concept={albumConcepts[0]} depth={Math.max(0, albumPhase)}
          playing={phase === 0} cameraActive={phase === -1} onInteract={onInteract}/>
        {albumConcepts.slice(1, albumPhase + 1).map((concept, index) => (
          <AlbumPanel key={concept.id} concept={concept} depth={albumPhase - index - 1}
            playing={index + 1 === phase} onInteract={onInteract}/>
        ))}
      </div>}
      {wallpapers && <Wallpapers index={wallpaperIndex} fromGallery={startedInGallery}/>}
    </div>
  </div>;
}

function AlbumPanel({ concept, depth, playing, cameraActive, onInteract }: {
  concept: AlbumConcept;
  depth: number;
  playing: boolean;
  cameraActive?: boolean;
  onInteract: () => void;
}) {
  const { Screen } = concept;

  return <div className="media-card album-panel" data-depth={depth} data-variant={concept.label}>
    {cameraActive !== undefined ? (
      <CameraGalleryPhone cameraActive={cameraActive} playing={playing} concept={concept} onInteract={onInteract}/>
    ) : (
      <Phone darkStatus={concept.darkStatus}>
        <MemoryRouter initialEntries={[concept.path]} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
          <GalleryDemo active={playing} cues={concept.cues} onInteract={onInteract}
            albumControls={concept.albumControls} showCursor={concept.showCursor}>
            <Screen/>
          </GalleryDemo>
        </MemoryRouter>
      </Phone>
    )}
  </div>;
}

export function Files() {
  const [step, setStep] = useState(0);
  const [touch, setTouch] = useState<FilesTouch>();
  useCues(filesTimeline.flatMap((cue, index): [number, () => void][] => {
    if (index === 0) return [];
    const advance: [number, () => void] = [cue.at, () => setStep(index)];
    if (!('touch' in cue)) return [advance];
    return [[cue.at - filesTouchLead, () => setTouch(cue.touch)], advance];
  }));
  const { panel, selected } = filesTimeline[step];

  return <div className="files-stage" data-frame={panel ?? (selected ? 'selection' : 'overview')}>
    <div className="device"><FilesScreen step={step} touch={touch}/></div>
  </div>;
}

const weekdays = [0, 1, 2, 3, 4];
const goalNumbers = Array.from({ length: DAILY_GOAL_DEFAULT }, (_, index) => index + 1);
const demoTasks = getRemindersByFilter(reminderSeeds, 'today').slice(0, 3);
const demoTaskGroups = groupReminders(demoTasks);
const demoGoal = demoTasks.length;

function smoothStep(elapsed: number, start: number, duration: number) {
  const t = Math.min(1, Math.max(0, (elapsed - start) / duration));
  return t * t * (3 - 2 * t);
}

export function Goal({ onCelebrate, startCompleted = false }: {
  onCelebrate: (origin: ConfettiOrigin) => void;
  startCompleted?: boolean;
}) {
  const stage = useRef<HTMLDivElement>(null);
  const tapHost = useRef<HTMLDivElement>(null);
  const [value, setValue] = useState(startCompleted ? demoGoal : 1);
  const [days, setDays] = useState<number[]>(startCompleted ? weekdays : []);
  const [planGoal, setPlanGoal] = useState<number | null>(startCompleted ? demoGoal : null);
  const [completedIds, setCompletedIds] = useState<string[]>(() => startCompleted ? demoTasks.map(task => task.id) : []);
  const [celebrating, setCelebrating] = useState(startCompleted);
  const [tap, setTap] = useState<TapPosition | null>(null);
  const started = planGoal !== null;
  const completedCount = completedIds.length;

  useCues([
    ...weekdays.map<[number, () => void]>((_, i) => [4380 + i * 140, () => setDays(weekdays.slice(0, i + 1))]),
    ...tapCues(5650, '.goal-sheet .reminders-screen__modal-button', tapHost, setTap),
  ], !startCompleted);
  useCues(demoTasks.flatMap((_, i) =>
    tapCues(1250 + i * 900, '.reminders-screen__checkbox[aria-checked="false"]', tapHost, setTap)), started && !startCompleted);

  useEffect(() => {
    if (celebrating || planGoal === null || completedCount < planGoal) return;
    const timer = window.setTimeout(() => setCelebrating(true), 560);
    return () => clearTimeout(timer);
  }, [celebrating, completedCount, planGoal]);

  useEffect(() => {
    if (!celebrating) return;
    const timer = window.setTimeout(() => {
      const icon = tapHost.current?.querySelector('.reminders-screen__achievement-icon')?.getBoundingClientRect();
      onCelebrate(icon ? {
        x: (icon.left + icon.width / 2) / innerWidth * 100,
        y: (icon.top + icon.height / 2) / innerHeight * 100,
      } : { x: 50, y: 60 });
    }, 440);
    return () => clearTimeout(timer);
  }, [celebrating, onCelebrate]);

  useEffect(() => {
    if (startCompleted) return;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      stage.current?.style.setProperty('--dial', String(demoGoal));
      setValue(demoGoal);
      return;
    }
    const start = performance.now();
    let frame: number;
    let lastValue = 1;
    function drag(now: number) {
      const elapsed = now - start;
      const dial = 1 + (DAILY_GOAL_DEFAULT - 1) * smoothStep(elapsed, 1050, 2000)
        - (DAILY_GOAL_DEFAULT - demoGoal) * smoothStep(elapsed, 3150, 990);
      stage.current?.style.setProperty('--dial', dial.toFixed(4));
      const next = Math.round(dial);
      if (next !== lastValue) {
        lastValue = next;
        setValue(next);
      }
      if (elapsed < 4140) frame = requestAnimationFrame(drag);
    }
    frame = requestAnimationFrame(drag);
    return () => cancelAnimationFrame(frame);
  }, [startCompleted]);

  return <div ref={stage} className="goal-stage" data-phase={celebrating ? 'success' : started ? 'tasks' : 'setup'}>
    <div className="goal-readout" aria-hidden="true">
      <div className="goal-digits">
        <div className="goal-reel goal-tens"><span>0</span><span>1</span></div>
        <div className="goal-reel goal-ones">
          {goalNumbers.map(n => <span key={n}>{n % 10}</span>)}
        </div>
      </div>
      <div className="goal-ruler">{goalNumbers.map(n =>
        <i key={n} style={{ '--tick': n } as CSSProperties}/>
      )}</div>
      <span className="goal-unit">задач в день</span>
    </div>
    <Phone darkStatus={started && !celebrating}>
      <div ref={tapHost} className="goal-content" data-theme="light">
        <FlowPage
          header={<Header title="Напоминания" meta={<PlanProgress filter="today"
            completedCount={completedCount} planGoal={planGoal ?? demoGoal} selectedDays={days}/>}/>}
          overlayClassName="reminders-screen__modal-layer is-celebration"
          overlay={celebrating && planGoal !== null && <CongratulationsModal
            completedCount={completedCount} planGoal={planGoal} onClose={noop}/>}
        >
          <FlowPageList>
            {demoTaskGroups.map(group => <List key={group.id} title={group.title}>
              {group.reminders.map(task => <ReminderRow key={task.id}
                reminder={{ ...task, completed: completedIds.includes(task.id) }}
                onToggle={() => setCompletedIds(ids => ids.includes(task.id)
                  ? ids.filter(id => id !== task.id) : [...ids, task.id])}/>)}
            </List>)}
          </FlowPageList>
        </FlowPage>
        <div className="launcher-wallpaper goal-wallpaper"/>
        <div className="goal-sheet">
          <GoalSetupModal initialGoal={value} initialSelectedDays={days} onSave={setPlanGoal}/>
        </div>
        {tap && <i className="goal-tap" style={{ left: tap.x, top: tap.y,
          animationDuration: `${tapLead + tapTail}ms` }} aria-hidden="true"/>}
      </div>
    </Phone>
  </div>;
}

type WallpaperDesign = { src: string; clock: 'outline' | 'compact'; ink: 'light' | 'dark' };

const wallpaperDesigns: WallpaperDesign[] = [
  { src: blueDaisy, clock: 'compact', ink: 'light' },
  { src: lilacMeadow, clock: 'outline', ink: 'dark' },
  { src: goldenMeadow, clock: 'compact', ink: 'dark' },
  { src: bluePetals, clock: 'outline', ink: 'light' },
];

function WallpaperFace({ design, active }: { design: WallpaperDesign; active: boolean }) {
  return <div className="wallpaper-face" data-active={active} data-clock={design.clock} data-ink={design.ink}
    aria-hidden={!active}>
    <img className="wall-image" src={design.src} alt="" draggable={false}/>
    <div className="wallpaper-clock">
      <time dateTime="22:54" aria-label="22:54"><span>22</span><span>54</span></time>
      {design.clock === 'compact' && <div className="wallpaper-date">Вторник, <span>20 января</span></div>}
    </div>
  </div>;
}

function WallpaperShortcuts() {
  return <div className="wallpaper-shortcuts" aria-hidden="true">
    <i><Icon name="lighter" width={24} height={24} aria-hidden/></i>
    <span>Разблокируйте</span>
    <i><Icon name="photo" width={24} height={24} aria-hidden/></i>
  </div>;
}

function Wallpapers({ index, fromGallery }: { index: number; fromGallery: boolean }) {
  const phone = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const device = phone.current?.querySelector('.device');
    if (!device || (index === 0 && !fromGallery) || matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const bounce = device.animate([
      { scale: '1', easing: 'ease-out' },
      { scale: '1.035', offset: 0.38, easing: 'ease-in-out' },
      { scale: '1' },
    ], { duration: 480, delay: index === 0 ? 960 : 0 });
    return () => bounce.cancel();
  }, [index, fromGallery]);

  return <div className="wallpaper-stage">
    {wallpaperDesigns.slice(index + 1, index + 5).map(({ src }, depth) => (
      <div key={src} className="media-card wallpaper-tile" data-depth={depth + 1} aria-hidden="true">
        <img className="surface" src={src} alt="" draggable={false}/>
      </div>
    ))}
    <div ref={phone} className="media-card wallpaper-phone" data-depth="0">
      <Phone navigation={<i className="wallpaper-gesture"/>}>
        {wallpaperDesigns.map((design, i) => <WallpaperFace key={design.src} design={design} active={index === i}/>)}
        <WallpaperShortcuts/>
      </Phone>
    </div>
  </div>;
}
