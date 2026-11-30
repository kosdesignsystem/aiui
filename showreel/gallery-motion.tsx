import { useEffect, useLayoutEffect, useRef, type PointerEvent, type ReactNode } from 'react';
import { useLocation } from 'react-router-dom';

const easing = 'cubic-bezier(.22,.85,.18,1)';
const coverEasing = 'cubic-bezier(.32,.06,.2,1)';
const motionPreference = '(prefers-reduced-motion: reduce)';
const galleryTiles = '.gallery-screen__thumb, .album-slider__card, .gallery-grid__photo';
const galleryControl = 'button:not(:disabled), input[type="range"], .gallery-view__spines';
const selectedStackTab = '.gallery2-file[aria-selected="true"], .gallery-file__tab[aria-current="page"]';
const stackDuration = 620;

function moveCursor(host: HTMLElement, cursor: HTMLElement, x: number, y: number) {
  const frame = host.getBoundingClientRect();
  cursor.style.setProperty('--gallery-cursor-x', `${(x - frame.left) / frame.width * 100}%`);
  cursor.style.setProperty('--gallery-cursor-y', `${(y - frame.top) / frame.height * 100}%`);
  cursor.dataset.visible = 'true';
}

function aimAt(host: HTMLElement, cursor: HTMLElement, target: HTMLElement) {
  const frame = host.getBoundingClientRect();
  const bounds = target.getBoundingClientRect();
  const left = Math.max(frame.left, bounds.left);
  const right = Math.min(frame.right, bounds.right);
  const top = Math.max(frame.top, bounds.top);
  const bottom = Math.min(frame.bottom, bounds.bottom);
  if (right <= left || bottom <= top) return;
  cursor.dataset.mode = 'demo';
  moveCursor(host, cursor, (left + right) / 2, (top + bottom) / 2);
}

function revealTiles(container: HTMLElement | null, delay = 0, sequence: 'default' | 'cover' | 'stack' = 'default') {
  if (!container) return [];

  const { duration, rowDelay, columnDelay, offset, scale } = {
    default: { duration: 375, rowDelay: 37, columnDelay: 15, offset: 13, scale: '1' },
    cover: { duration: 570, rowDelay: 65, columnDelay: 24, offset: 18, scale: '.96' },
    stack: { duration: 320, rowDelay: 55, columnDelay: 22, offset: 24, scale: '.95' },
  }[sequence];
  const columns = container.matches('.album-grid') ? 2 : 4;
  return Array.from(container.querySelectorAll<HTMLElement>(galleryTiles)).slice(0, 12).map((tile, index) =>
    tile.animate([
      { opacity: 0, translate: `0 ${offset}px`, scale },
      { opacity: 1, translate: '0 0', scale: '1' },
    ], {
      duration,
      delay: delay + Math.floor(index / columns) * rowDelay + index % columns * columnDelay,
      easing: sequence === 'cover' ? coverEasing : easing,
      fill: 'backwards',
    }));
}

function animateStackSwitch(host: HTMLElement, tab: HTMLElement, previousTab: HTMLElement, originTop?: number) {
  const card = tab.closest<HTMLElement>('.gallery-file') ?? tab;
  const previousCard = previousTab.closest<HTMLElement>('.gallery-file') ?? previousTab;
  const separateBody = card === tab ? host.querySelector<HTMLElement>('.gallery2-screen .gallery-screen__grid') : null;
  const photos = separateBody ?? card.querySelector<HTMLElement>('.gallery-grid');
  const travel = separateBody && originTop !== undefined ? originTop - card.offsetTop : 0;
  const restingShadow = getComputedStyle(card).boxShadow;
  const raisedShadow = restingShadow === 'none' ? '0 9px 22px #141b2638' : `${restingShadow}, 0 9px 22px #141b2638`;
  const folderMotion: Keyframe[] = [
    { translate: `0 ${travel}px`, rotate: '0deg', scale: '1', easing: 'ease-out' },
    { translate: `3.5% ${travel * .72 - 24}px`, rotate: '2.4deg', scale: '.985', offset: .27, easing: 'ease-in-out' },
    { translate: '-.8% 9px', rotate: '-.65deg', scale: '1.012', offset: .72, easing },
    { translate: '0 0', rotate: '0deg', scale: '1' },
  ];
  const foreground = card.animate(folderMotion.map((frame, index) => ({
    ...frame,
    boxShadow: index === 1 ? raisedShadow : restingShadow,
  })), { duration: stackDuration });
  const background = previousCard.animate([
    { translate: '0 0', rotate: '0deg' },
    { translate: '-2% -8px', rotate: '-1.1deg', offset: .35 },
    { translate: '0 0', rotate: '0deg' },
  ], { duration: 530, easing });

  const animations = [foreground, background];
  if (separateBody) {
    // The grid starts at the tab's bottom edge. Rotate both pieces around the tab's center.
    const transformOrigin = `50% ${-card.offsetHeight / 2}px`;
    const clipPaths = [
      'inset(0 0 calc(100% - 12px) 0)',
      'inset(0 0 calc(100% - 104px) 0)',
      'inset(0)',
      'inset(0)',
    ];
    const body = separateBody.animate(folderMotion.map((frame, index) => ({
      ...frame,
      transformOrigin,
      clipPath: clipPaths[index],
      backgroundColor: index < 2 ? 'var(--background-primary)' : 'var(--background-secondary)',
    })), { duration: stackDuration });
    foreground.startTime = body.startTime = document.timeline.currentTime;
    animations.push(body);
  } else if (photos) {
    animations.push(photos.animate([
      { opacity: 0, translate: '0 -16px' },
      { opacity: 1, translate: '0 0' },
    ], { duration: 350, delay: 165, easing, fill: 'backwards' }));
  }
  animations.push(...revealTiles(photos, 180, 'stack'));
  return { foreground, animations };
}

function expandCover(cover: HTMLElement, origin: DOMRect) {
  const destination = cover.getBoundingClientRect();
  if (!destination.width || !destination.height || !origin.width || !origin.height) return;

  const scale = Math.max(origin.width / destination.width, origin.height / destination.height);
  const x = (origin.x + origin.width / 2 - destination.x - destination.width / 2) * cover.offsetWidth / destination.width;
  const y = (origin.y + origin.height / 2 - destination.y - destination.height / 2) * cover.offsetHeight / destination.height;
  const clipX = (1 - origin.width / (destination.width * scale)) * 50;
  const clipY = (1 - origin.height / (destination.height * scale)) * 50;
  cover.animate([
    { transform: `translate3d(${x}px, ${y}px, 0) scale(${scale})`, clipPath: `inset(${clipY}% ${clipX}% round ${16 / scale}px)` },
    { transform: 'translate3d(0, 0, 0) scale(1)', clipPath: 'inset(0% 0% round 0px)' },
  ], { duration: 780, easing: coverEasing });
}

export function GalleryDemo({ active, cues, onInteract, children, coverSequence = false, albumControls, showCursor = true }: {
  active: boolean;
  cues: readonly (readonly [number, string])[];
  onInteract: () => void;
  children: ReactNode;
  coverSequence?: boolean;
  albumControls?: string;
  showCursor?: boolean;
}) {
  const host = useRef<HTMLDivElement>(null);
  const cursor = useRef<HTMLElement>(null);
  const ripple = useRef<HTMLElement>(null);
  const cueTimers = useRef<number[]>([]);
  const coverOrigin = useRef<DOMRect>();
  const stackOrigin = useRef<{ tab: HTMLElement; top: number }>();
  const location = useLocation();
  const route = location.pathname + location.search;
  const previousRoute = useRef(route);

  useLayoutEffect(() => {
    if (host.current) host.current.inert = !active;
  }, [active]);

  useLayoutEffect(() => {
    const node = host.current;
    if (!node || route === previousRoute.current) return;

    previousRoute.current = route;
    const origin = coverOrigin.current;
    coverOrigin.current = undefined;
    if (matchMedia(motionPreference).matches) return;

    const cover = node.querySelector<HTMLElement>('.gallery-screen__cover');
    if (cover && origin) expandCover(cover, origin);
    const tiles = coverSequence ? node.querySelector<HTMLElement>('.album-grid, .gallery-screen__grid') : node;
    const delay = cover ? 265 : coverSequence ? 75 : 0;
    revealTiles(tiles, delay, coverSequence ? 'cover' : 'default');
  }, [route, coverSequence]);

  useEffect(() => {
    const node = host.current;
    const pointer = cursor.current;
    if (!active || !node) return;

    const tapLead = coverSequence ? 850 : 320;
    const targetFor = (selector: string) => node.querySelector<HTMLElement>(selector);
    cueTimers.current = cues.flatMap(([time, selector], index) => {
      const click = window.setTimeout(() => {
        const target = targetFor(selector);
        if (!target) return;
        if (pointer && !matchMedia(motionPreference).matches) aimAt(node, pointer, target);
        target.click();
      }, time);
      if (!pointer) return [click];

      const aim = window.setTimeout(() => {
        const target = targetFor(selector);
        if (target && !matchMedia(motionPreference).matches) aimAt(node, pointer, target);
      }, time - tapLead);
      const nextTime = cues[index + 1]?.[0] ?? Infinity;
      const hide = coverSequence ? nextTime === Infinity : nextTime - time > 1500;
      return hide
        ? [aim, click, window.setTimeout(() => {
          if (pointer.dataset.mode === 'demo') pointer.dataset.visible = 'false';
        }, time + (coverSequence ? 285 : 470))]
        : [aim, click];
    });

    return () => {
      cueTimers.current.forEach(clearTimeout);
      if (!pointer) return;
      pointer.dataset.visible = 'false';
      delete pointer.dataset.mode;
      delete pointer.dataset.pressed;
    };
  }, [active, cues, coverSequence, showCursor]);

  useEffect(() => {
    const node = host.current;
    if (!node || !active) return;

    const mosaicTitle = node.querySelector('.gallery3-albums__title');
    let stackTab = node.querySelector<HTMLElement>(selectedStackTab);
    let stackAnimations: Animation[] = [];
    const observer = new MutationObserver(records => {
      const reduceMotion = matchMedia(motionPreference).matches;

      for (const { target, attributeName } of records) {
        if (target instanceof HTMLElement && target !== stackTab
          && (attributeName === 'aria-selected' || attributeName === 'aria-current')
          && target.matches(selectedStackTab)) {
          stackAnimations.forEach(animation => animation.cancel());
          if (!reduceMotion && stackTab) {
            node.dataset.stackSwitching = 'true';
            const origin = stackOrigin.current;
            const { foreground, animations } = animateStackSwitch(node, target, stackTab, origin?.tab === target ? origin.top : undefined);
            stackAnimations = animations;
            foreground.onfinish = () => {
              if (stackAnimations === animations) delete node.dataset.stackSwitching;
            };
          } else {
            stackAnimations = [];
            delete node.dataset.stackSwitching;
          }
          stackOrigin.current = undefined;
          stackTab = target;
        }
        if (reduceMotion) continue;

        if (mosaicTitle && (target === mosaicTitle || target.parentNode === mosaicTitle)) {
          mosaicTitle.animate([{ opacity: .35, translate: '0 7px' }, { opacity: 1, translate: '0 0' }], { duration: 300, easing });
        }
        if (attributeName === 'src' && target instanceof HTMLElement && target.matches('.gallery-viewer__media img')) {
          target.animate([{ opacity: .35, scale: '1.025' }, { opacity: 1, scale: '1' }], { duration: 260, easing });
        }
      }
    });
    observer.observe(node, { subtree: true, attributeFilter: ['aria-selected', 'aria-current', 'src'] });
    if (mosaicTitle) observer.observe(mosaicTitle, { childList: true, characterData: true, subtree: true });
    return () => {
      observer.disconnect();
      stackAnimations.forEach(animation => animation.cancel());
      stackOrigin.current = undefined;
      delete node.dataset.stackSwitching;
    };
  }, [active, route]);

  const takeControl = () => {
    cueTimers.current.forEach(clearTimeout);
    cueTimers.current = [];
    const pointer = cursor.current;
    if (pointer?.dataset.mode === 'demo') {
      pointer.dataset.visible = 'false';
      delete pointer.dataset.mode;
    }
    onInteract();
  };

  const showPointer = (event: PointerEvent<HTMLDivElement>) => {
    const pointer = cursor.current;
    if (!pointer || !event.isPrimary || matchMedia(motionPreference).matches) return;
    const target = event.target instanceof Element && event.target.closest(galleryControl);
    pointer.dataset.mode = event.pointerType === 'mouse' ? 'mouse' : 'touch';
    pointer.dataset.target = target ? 'control' : 'surface';
    moveCursor(event.currentTarget, pointer, event.clientX, event.clientY);
  };

  const releasePointer = (event: PointerEvent<HTMLDivElement>) => {
    const pointer = cursor.current;
    if (!pointer || !event.isPrimary) return;
    delete pointer.dataset.pressed;
    if (event.pointerType !== 'mouse') pointer.dataset.visible = 'false';
  };

  return <div ref={host} className="gallery-demo" data-active={active} data-cover-sequence={coverSequence || undefined}
    onPointerMove={event => { if (event.pointerType === 'mouse' || cursor.current?.dataset.pressed) showPointer(event); }}
    onPointerDownCapture={event => {
      if (!event.isPrimary) return;
      takeControl();
      showPointer(event);
      if (cursor.current) cursor.current.dataset.pressed = 'true';
    }}
    onPointerUpCapture={releasePointer}
    onPointerCancelCapture={releasePointer}
    onPointerLeave={event => {
      releasePointer(event);
      if (cursor.current?.dataset.mode === 'mouse') cursor.current.dataset.visible = 'false';
    }}
    onWheelCapture={takeControl}
    onKeyDown={event => {
      takeControl();
      const { key, currentTarget } = event;
      if (key !== 'Escape' && key !== 'ArrowLeft' && key !== 'ArrowRight') return;
      event.stopPropagation();
      if (event.defaultPrevented || event.target instanceof HTMLInputElement) return;
      const selected = currentTarget.querySelector('.gallery-viewer__rail-item[aria-selected="true"]');
      const close = currentTarget.querySelector('.gallery3-controls.is-viewer .gallery3-leading__close')
        ?? currentTarget.querySelector('.is-viewer-mode .gallery-controls__button[aria-label="Назад"]');
      const control = key === 'Escape' ? close
        : key === 'ArrowLeft' ? selected?.previousElementSibling : selected?.nextElementSibling;
      if (control instanceof HTMLElement) {
        event.preventDefault();
        control.click();
      }
    }}
    onClickCapture={event => {
      if (!(event.target instanceof Element)) return;
      const target = event.target.closest<HTMLElement>(galleryControl);
      if (!target) return;
      if (albumControls && !target.closest(albumControls)) {
        event.preventDefault();
        event.stopPropagation();
        return;
      }
      if (target.matches('.album-slider__card')) coverOrigin.current = target.getBoundingClientRect();
      if (matchMedia(motionPreference).matches) return;

      if (target.matches('.gallery2-file[aria-selected="false"]')) {
        stackOrigin.current = { tab: target, top: target.offsetTop };
      } else {
        target.animate([{ filter: 'brightness(.78)' }, { filter: 'none' }], { duration: 230, easing });
      }
      const pointer = cursor.current;
      const mode = pointer?.dataset.mode;
      if (pointer && (mode === 'demo' || (event.detail > 0 && (mode === 'touch' || pointer.dataset.visible === 'true')))) {
        ripple.current?.animate([
          { opacity: .85, scale: '.72' },
          { opacity: 0, scale: '1.85' },
        ], { duration: coverSequence ? 490 : 410, easing });
        pointer.firstElementChild?.animate([
          { scale: coverSequence ? '1' : '.72' },
          coverSequence ? { scale: '.82', offset: .3 } : { scale: '1.1', offset: .55 },
          { scale: '1' },
        ], { duration: coverSequence ? 330 : 260, easing: coverSequence ? coverEasing : easing });
      }
    }}>
    {children}
    {showCursor && <i ref={cursor} className="gallery-cursor" aria-hidden="true">
      <span className="touch-indicator gallery-cursor__dot"/>
      <span ref={ripple} className="gallery-cursor__ripple"/>
    </i>}
  </div>;
}
