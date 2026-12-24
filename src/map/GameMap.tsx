// A game's own map on a canvas: pan, pinch, wheel, double tap, buttons, full
// screen and keyboard. The game draws it, in two parts: `paint`, whose lines
// can be many, and `over`, the names and pins.
import { ActionIcon } from '@mantine/core';
import { useFocusTrap } from '@mantine/hooks';
import {
  IconMaximize,
  IconMinimize,
  IconMinus,
  IconPlus,
  IconRefresh,
} from '@tabler/icons-react';
import clsx from 'clsx';
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { useLanguage } from '../i18n/LanguageProvider';
import { durations } from '../tokens';
import { between, covered, HOME_VIEW, zoomAt, type MapView } from './view';

export type MapFrame = {
  view: MapView;
  /** Canvas pixels per CSS pixel. */
  ratio: number;
  /** The size drawn, in CSS pixels. */
  width: number;
  height: number;
  now: number;
};

/**
 * Draws a frame. The context is cleared and scaled to CSS pixels; the game
 * applies the view. Returning true asks for another frame (something fades).
 */
export type MapPainter = (
  context: CanvasRenderingContext2D,
  frame: MapFrame,
) => boolean | void;

type Point = { x: number; y: number };

/** A place on the globe to the drawing and back, such as a d3 projection. */
type Projection = {
  (place: [number, number]): [number, number] | null;
  invert?: (point: [number, number]) => [number, number] | null;
};

export type GameMapProps = {
  /** The map itself. While it moves, its last picture moves instead. */
  paint: MapPainter;
  /** Names, dots and pins: drawn on top, sharp, in every frame. */
  over?: MapPainter;
  /** The frame's size, first and on every change; paint for that size. */
  onSize: (size: { width: number; height: number }) => void;
  /** Where the map starts. A new home is moved to gently. */
  home?: MapView;
  /** What the map shows, such as the country: a new one starts at home. */
  subject: string;
  /** Keeps the place in the middle when the frame changes size. */
  projection?: Projection | null;
  /** Least and greatest zoom. */
  zoom: readonly [number, number];
  clamp: (view: MapView, width: number, height: number) => MapView;
  /**
   * What one finger does: scroll the page past the map (two move it), or move
   * the map, for a map that is the game's board. In full screen it always
   * moves the map.
   */
  oneFinger?: 'page' | 'map';
  /**
   * A tap or click, at once. If it turns out to be the first of a double tap,
   * which zooms, the function it returned is called to take it back.
   */
  onTap?: (point: Point, view: MapView) => (() => void) | void;
  /** Any press on the map. */
  onPress?: () => void;
  /** Return true for a key the game has dealt with. */
  onKeyDown?: (event: React.KeyboardEvent, view: MapView) => boolean;
  onBlur?: () => void;
  /** The canvas's role and name. */
  role?: 'img' | 'application';
  label: string;
  className?: string;
  /** On top of the canvas: a legend, a note, a crosshair. */
  children?: ReactNode;
  'data-testid'?: string;
};

/** The longest press, and the longest pause between the two of a double tap. */
const TAP_MS = 300;
/** Pixels a finger may slip during a tap, and between the two. */
const TAP_SLACK = 10;
const DOUBLE_TAP_SLACK = 30;
/** The picture is this much wider than the frame, on each side. */
const MARGIN = 0.25;
const MAX_RATIO = 2.5;
/** Still for this long, the map is drawn sharp again. */
const SETTLE_MS = 120;
/** While it moves past its picture, a new one at most this often. */
const REPAINT_MS = 250;

const apart = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const reducedMotion = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

type Tap = Point & { time: number };

export function GameMap({
  paint,
  over,
  onSize,
  home = HOME_VIEW,
  subject,
  projection,
  zoom: limits,
  clamp,
  oneFinger = 'page',
  onTap,
  onPress,
  onKeyDown,
  onBlur,
  role = 'img',
  label,
  className,
  children,
  'data-testid': testId,
}: GameMapProps) {
  const { t } = useLanguage();
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [{ width, height }, setSize] = useState({ width: 0, height: 0 });
  const [moved, setMoved] = useState(false);
  // Shown while one finger drags on the map: that scrolls the page instead.
  const [hint, setHint] = useState(false);
  // Not the browser's own full screen, which iPhones only allow for video.
  const [full, setFull] = useState(false);
  const trap = useFocusTrap(full);
  const oneMoves = full || oneFinger === 'map';

  const view = useRef<MapView>(home);
  /** Draw soon. `moving`: the picture may stand in for the map. */
  const redraw = useRef<(moving?: boolean) => void>(() => {});
  const easing = useRef(0);
  const report = useRef(onSize);
  useLayoutEffect(() => {
    report.current = onSize;
  });

  useLayoutEffect(() => {
    const element = box.current!;
    const measure = () => {
      const size = { width: element.clientWidth, height: element.clientHeight };
      setSize((old) =>
        old.width === size.width && old.height === size.height ? old : size,
      );
      report.current(size);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  /** Move to a view gently, or at once when reduced motion is asked for. */
  const ease = useCallback((to: MapView, duration: number) => {
    cancelAnimationFrame(easing.current);
    if (reducedMotion()) {
      view.current = to;
      redraw.current();
      return;
    }
    const from = view.current;
    const start = performance.now();
    easing.current = requestAnimationFrame(function step(now) {
      const part = Math.min(1, Math.max(0, (now - start) / duration));
      // The last step is the view itself, not a rounding error beside it.
      view.current = part === 1 ? to : between(from, to, part * (2 - part));
      redraw.current(true);
      if (part < 1) easing.current = requestAnimationFrame(step);
    });
  }, []);
  useEffect(() => () => cancelAnimationFrame(easing.current), []);

  // Go home, unless only the frame changed size (full screen, the browser's
  // bars) under a player who had moved the map: then keep the place.
  const last = useRef<{
    subject: string;
    width: number;
    height: number;
    home: MapView;
    projection: Projection | null | undefined;
  } | null>(null);
  useLayoutEffect(() => {
    if (!width || !height) return;
    const before = last.current;
    last.current = { subject, width, height, home, projection };
    const resized = before?.width !== width || before.height !== height;
    const same = before?.subject === subject;
    cancelAnimationFrame(easing.current);
    if (same && moved && (resized || before.projection !== projection)) {
      const from = view.current;
      const place = before.projection?.invert?.([
        (before.width / 2 - from.x) / from.k,
        (before.height / 2 - from.y) / from.k,
      ]);
      const at = place && projection?.(place);
      if (at) {
        const k = (from.k / before.home.k) * home.k;
        view.current = clamp(
          { k, x: width / 2 - at[0] * k, y: height / 2 - at[1] * k },
          width,
          height,
        );
        redraw.current();
        return;
      }
    }
    setMoved(false);
    if (!same || resized || before.projection !== projection) {
      view.current = home;
      redraw.current();
    } else ease(home, durations.mapMove);
    // `moved` is read, not followed: moving the map must not send it home.
  }, [subject, width, height, home.k, home.x, home.y, projection]); // eslint-disable-line react-hooks/exhaustive-deps

  useLayoutEffect(() => {
    const element = canvas.current;
    if (!element || !width || !height) return;
    const ratio = Math.min(window.devicePixelRatio || 1, MAX_RATIO);
    // Whole canvas pixels, so that a still picture is copied one to one.
    const wide = Math.ceil(width * MARGIN * ratio);
    const high = Math.ceil(height * MARGIN * ratio);
    const margin = { x: wide / ratio, y: high / ratio };
    const context = element.getContext('2d')!;
    let picture: HTMLCanvasElement;
    let pictureContext: CanvasRenderingContext2D;
    const resize = () => {
      element.width = Math.round(width * ratio);
      element.height = Math.round(height * ratio);
      picture.width = element.width + 2 * wide;
      picture.height = element.height + 2 * high;
    };
    /** A new canvas for the picture: an old one can stay lost, or come back late. */
    const takePicture = () => {
      if (picture) {
        picture.removeEventListener('contextrestored', restore);
        // Safari counts a canvas's memory until it is collected.
        picture.width = picture.height = 0;
      }
      picture = document.createElement('canvas');
      picture.addEventListener('contextrestored', restore);
      pictureContext = picture.getContext('2d')!;
      resize();
    };
    /** The view the picture was drawn for, and when. */
    let drawn: { view: MapView; at: number } | null = null;
    let frame = 0;
    let settle: number | undefined;
    let still = true;
    /** Something in the picture is fading in: it is drawn anew, moving or not. */
    let fading = false;
    // Set on cleanup: the home effect above may still ask this drawing for a
    // frame before the next one takes over, and its picture is gone.
    let done = false;

    const render = () => {
      frame = 0;
      const now = performance.now();
      const at = view.current;
      let more = false;
      const stale =
        !drawn ||
        still ||
        fading ||
        (now - drawn.at > REPAINT_MS &&
          !covered(at, drawn.view, width, height, margin));
      if (stale) {
        pictureContext.setTransform(1, 0, 0, 1, 0, 0);
        pictureContext.globalAlpha = 1;
        pictureContext.clearRect(0, 0, picture.width, picture.height);
        pictureContext.scale(ratio, ratio);
        more =
          paint(pictureContext, {
            view: { k: at.k, x: at.x + margin.x, y: at.y + margin.y },
            ratio,
            width: width + 2 * margin.x,
            height: height + 2 * margin.y,
            now,
          }) === true;
        fading = more;
        drawn = { view: at, at: now };
      }
      const by = at.k / drawn!.view.k;
      context.setTransform(1, 0, 0, 1, 0, 0);
      context.globalAlpha = 1;
      context.clearRect(0, 0, element.width, element.height);
      context.drawImage(
        picture,
        (at.x - drawn!.view.x * by) * ratio - wide * by,
        (at.y - drawn!.view.y * by) * ratio - high * by,
        picture.width * by,
        picture.height * by,
      );
      if (over) {
        context.scale(ratio, ratio);
        if (over(context, { view: at, ratio, width, height, now })) {
          // Only the top layer changes: the picture can stay.
          if (!more) {
            still = false;
            // A running wait goes on, or a long fade would hold it off.
            if (settle === undefined) settled();
          }
          more = true;
        }
      }
      if (more) schedule();
    };
    const schedule = () => {
      if (!frame && !done) frame = requestAnimationFrame(render);
    };
    /** Sharp again once nothing has moved for a moment. */
    const settled = () => {
      window.clearTimeout(settle);
      settle = window.setTimeout(() => {
        settle = undefined;
        still = true;
        schedule();
      }, SETTLE_MS);
    };
    redraw.current = (moving = false) => {
      if (moving) {
        still = false;
        settled();
      } else {
        still = true;
        window.clearTimeout(settle);
        settle = undefined;
      }
      schedule();
    };
    // Phones throw away the pixels of a canvas in a background tab. Setting the
    // size makes a new one; draw again shortly after, as the first can be lost.
    let again: number | undefined;
    const renew = () => {
      if (document.visibilityState === 'hidden') return;
      takePicture();
      drawn = null;
      cancelAnimationFrame(frame);
      render();
    };
    const restore = () => {
      renew();
      window.clearTimeout(again);
      again = window.setTimeout(renew, 300);
    };
    const events = ['focus', 'pageshow'] as const;
    events.forEach((name) => window.addEventListener(name, restore));
    // `resume`: Chrome had frozen the page.
    const pageEvents = ['visibilitychange', 'resume'] as const;
    pageEvents.forEach((name) => document.addEventListener(name, restore));
    element.addEventListener('contextrestored', restore);
    takePicture();
    render();
    return () => {
      done = true;
      cancelAnimationFrame(frame);
      window.clearTimeout(settle);
      window.clearTimeout(again);
      picture.removeEventListener('contextrestored', restore);
      picture.width = picture.height = 0;
      events.forEach((name) => window.removeEventListener(name, restore));
      pageEvents.forEach((name) => document.removeEventListener(name, restore));
      element.removeEventListener('contextrestored', restore);
    };
  }, [paint, over, width, height]);

  const apply = (next: MapView) => {
    cancelAnimationFrame(easing.current);
    view.current = clamp(next, width, height);
    setMoved(true);
    redraw.current(true);
  };
  const zoom = (factor: number) =>
    apply(zoomAt(view.current, factor, width / 2, height / 2, limits));
  const reset = () => {
    cancelAnimationFrame(easing.current);
    view.current = home;
    setMoved(false);
    redraw.current();
  };
  /** A double tap zooms in on its spot, and from the closest zoom goes home. */
  const doubleTap = ({ x, y }: Point) => {
    const out = view.current.k >= limits[1] * 0.99;
    setMoved(!out);
    ease(
      out ? home : clamp(zoomAt(view.current, 2, x, y, limits), width, height),
      durations.mapZoom,
    );
  };

  const pointers = useRef(new Map<number, Point>());
  /** The press that may become a tap, and the tap that may become a double. */
  const press = useRef<Tap | null>(null);
  const tap = useRef<(Tap & { undo: (() => void) | void }) | null>(null);
  const position = (event: { clientX: number; clientY: number }): Point => {
    const rect = canvas.current!.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  };
  const onPointerDown = (event: React.PointerEvent) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    canvas.current!.setPointerCapture(event.pointerId);
    pointers.current.set(event.pointerId, position(event));
    // A second finger makes it a pinch, not a tap.
    press.current =
      pointers.current.size === 1
        ? { ...position(event), time: event.timeStamp }
        : null;
    onPress?.();
  };
  const onPointerMove = (event: React.PointerEvent) => {
    const previous = pointers.current.get(event.pointerId);
    if (!previous) return;
    const next = position(event);
    const pressed = press.current;
    if (pressed && apart(pressed, next) > TAP_SLACK) press.current = null;
    const other = [...pointers.current].find(([id]) => id !== event.pointerId);
    const current = view.current;
    if (!other) {
      // A press that may still be a tap must not nudge the map.
      if (press.current) return;
      pointers.current.set(event.pointerId, next);
      if (event.pointerType === 'touch' && !oneMoves) return;
      apply({
        k: current.k,
        x: current.x + next.x - previous.x,
        y: current.y + next.y - previous.y,
      });
      return;
    }
    pointers.current.set(event.pointerId, next);
    const [, fixed] = other;
    const before = apart(previous, fixed);
    const zoomed = zoomAt(
      current,
      before > 0 ? apart(next, fixed) / before : 1,
      (next.x + fixed.x) / 2,
      (next.y + fixed.y) / 2,
      limits,
    );
    apply({
      k: zoomed.k,
      x: zoomed.x + (next.x - previous.x) / 2,
      y: zoomed.y + (next.y - previous.y) / 2,
    });
  };
  const onPointerUp = (event: React.PointerEvent) => {
    const cancelled = event.type === 'pointercancel';
    // The browser took a single finger to scroll the page: say how to pan.
    if (
      cancelled &&
      !oneMoves &&
      event.pointerType === 'touch' &&
      pointers.current.size === 1
    ) {
      setHint(true);
    }
    pointers.current.delete(event.pointerId);
    const pressed = press.current;
    press.current = null;
    const first = tap.current;
    tap.current = null;
    if (!pressed || cancelled) return;
    const quick = event.timeStamp - pressed.time <= TAP_MS;
    if (
      quick &&
      first &&
      pressed.time - first.time < TAP_MS &&
      apart(first, pressed) < DOUBLE_TAP_SLACK
    ) {
      first.undo?.();
      doubleTap(pressed);
      return;
    }
    const undo = onTap?.({ x: pressed.x, y: pressed.y }, view.current);
    if (quick) tap.current = { ...pressed, time: event.timeStamp, undo };
  };

  // No dependencies: the listeners always see this render's limits and home.
  useEffect(() => {
    const element = canvas.current!;
    // Non-passive, so the page does not scroll while zooming.
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      const { x, y } = position(event);
      apply(zoomAt(view.current, Math.exp(-event.deltaY / 400), x, y, limits));
    };
    // The page must not scroll or zoom while the map has the gesture.
    const onTouchMove = (event: TouchEvent) => {
      if ((oneMoves || event.touches.length >= 2) && event.cancelable) {
        event.preventDefault();
      }
    };
    // Touch events go on after the browser takes the pointer, so the hint
    // leaves with the finger.
    const onTouchEnd = () => setHint(false);
    element.addEventListener('wheel', onWheel, { passive: false });
    element.addEventListener('touchmove', onTouchMove, { passive: false });
    element.addEventListener('touchend', onTouchEnd);
    element.addEventListener('touchcancel', onTouchEnd);
    return () => {
      element.removeEventListener('wheel', onWheel);
      element.removeEventListener('touchmove', onTouchMove);
      element.removeEventListener('touchend', onTouchEnd);
      element.removeEventListener('touchcancel', onTouchEnd);
    };
  });

  useEffect(() => {
    if (!full) return;
    const root = document.documentElement;
    const { overflow } = root.style;
    root.style.overflow = 'hidden';
    const onEscape = (event: KeyboardEvent) => {
      // Not when it already did something, such as hide a crosshair.
      if (event.key === 'Escape' && !event.defaultPrevented) setFull(false);
    };
    window.addEventListener('keydown', onEscape);
    return () => {
      root.style.overflow = overflow;
      window.removeEventListener('keydown', onEscape);
    };
  }, [full]);

  const keys = (event: React.KeyboardEvent) => {
    // The browser's own: zooming the page, going back.
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (onKeyDown?.(event, view.current)) return;
    const step = 40;
    const { k, x, y } = view.current;
    const moves: Record<string, () => void> = {
      '+': () => zoom(1.4),
      '=': () => zoom(1.4),
      '-': () => zoom(1 / 1.4),
      '0': reset,
      ArrowLeft: () => apply({ k, x: x + step, y }),
      ArrowRight: () => apply({ k, x: x - step, y }),
      ArrowUp: () => apply({ k, x, y: y + step }),
      ArrowDown: () => apply({ k, x, y: y - step }),
    };
    const move = moves[event.key];
    if (move) {
      event.preventDefault();
      move();
    }
  };

  const button = (name: string, icon: ReactNode, run: () => void) => (
    <ActionIcon size="lg" variant="default" aria-label={t(name)} onClick={run}>
      {icon}
    </ActionIcon>
  );

  return (
    <div
      ref={trap}
      className={clsx('mgk-map', full && 'mgk-map-full', className)}
      {...(full && {
        role: 'dialog',
        'aria-modal': true,
        'aria-label': t('Full screen map'),
      })}
    >
      <div className="mgk-map-box" ref={box} data-testid={testId}>
        <canvas
          ref={canvas}
          role={role}
          aria-label={label}
          tabIndex={0}
          className={clsx(oneMoves && 'mgk-map-hold', onTap && 'mgk-map-aim')}
          onKeyDown={keys}
          onBlur={onBlur}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
        />
        {children}
        <div
          className={clsx('mgk-map-hint', hint && 'mgk-map-hint-on')}
          aria-hidden="true"
        >
          {t('Use two fingers to move the map')}
        </div>
        <ActionIcon.Group orientation="vertical" className="mgk-map-buttons">
          {button('Zoom in', <IconPlus stroke={1.5} />, () => zoom(1.6))}
          {button('Zoom out', <IconMinus stroke={1.5} />, () => zoom(1 / 1.6))}
          {full
            ? button('Exit full screen', <IconMinimize stroke={1.5} />, () =>
                setFull(false),
              )
            : button('Full screen', <IconMaximize stroke={1.5} />, () =>
                setFull(true),
              )}
          {moved &&
            button('Reset view', <IconRefresh stroke={1.5} />, () => {
              reset();
              // The button goes, and must not take the focus with it.
              canvas.current!.focus({ preventScroll: true });
            })}
        </ActionIcon.Group>
      </div>
    </div>
  );
}
