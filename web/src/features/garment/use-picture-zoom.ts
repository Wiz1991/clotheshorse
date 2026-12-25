import { type PointerEvent, type RefObject, useEffect, useRef, useState } from 'react';
import { isCalm } from '../../lib/motion/play.ts';

const LARGEST = 6;
const TAP_ZOOM = 2.6;
/** From here on it counts as zoomed in: a pinch hardly ever ends at exactly 1. */
const ZOOMED_FROM = 1.01;
const DOUBLE_TAP_TIME = 320;
/** A finger that moves less than this is a tap. All of these in pixels. */
const TAP_SLACK = 7;
const SWIPE_ASIDE = 60;
const SWIPE_DOWN = 110;
/** Pulled this far down, the page behind shows most. */
const SEE_THROUGH = 600;

const clamp = (value: number, limit: number) => Math.max(-limit, Math.min(limit, value));

/** Where the picture stands and how large it is. Kept out of React: it changes with every movement of a finger. */
function useTransform(picture: RefObject<HTMLImageElement | null>) {
  const transform = useRef({ x: 0, y: 0, scale: 1 });
  const [isLarge, setIsLarge] = useState(false);

  const paint = (isSmooth = false) => {
    const image = picture.current;
    const now = transform.current;
    if (!image) {
      return;
    }
    if (now.scale > 1) {
      // no further than its edge
      now.x = clamp(now.x, Math.max(0, (image.offsetWidth * now.scale - innerWidth) / 2));
      now.y = clamp(now.y, Math.max(0, (image.offsetHeight * now.scale - innerHeight) / 2));
    }
    image.style.transition =
      isSmooth && !isCalm() ? 'transform var(--move-time) var(--move)' : 'none';
    image.style.transform = `translate(${now.x}px,${now.y}px) scale(${now.scale})`;
    setIsLarge(now.scale > ZOOMED_FROM);
  };
  /** The point of the picture that is under (x, y) stays there. */
  const zoomAt = (x: number, y: number, wanted: number, isSmooth = false) => {
    const now = transform.current;
    const scale = Math.max(1, Math.min(LARGEST, wanted));
    const fromMiddleX = x - innerWidth / 2;
    const fromMiddleY = y - innerHeight / 2;
    now.x = fromMiddleX - ((fromMiddleX - now.x) * scale) / now.scale;
    now.y = fromMiddleY - ((fromMiddleY - now.y) * scale) / now.scale;
    now.scale = scale;
    if (scale === 1) {
      now.x = 0;
      now.y = 0;
    }
    paint(isSmooth);
  };
  const zoomInMiddle = (change: (scale: number) => number) =>
    zoomAt(innerWidth / 2, innerHeight / 2, change(transform.current.scale), true);
  const reset = () => {
    transform.current = { x: 0, y: 0, scale: 1 };
  };
  const readX = () => transform.current.x;
  return { transform, isLarge, paint, zoomAt, zoomInMiddle, reset, readX };
}

type Transform = ReturnType<typeof useTransform>;

interface Swipes {
  /** To the next picture (1) or the one before (-1). */
  onSwipeAside: (step: 1 | -1) => void;
  onSwipeDown: () => void;
}

const measureDistance = ([a, b]: [number, number][]) => Math.hypot(a[0] - b[0], a[1] - b[1]);

/** Pinch, double tap or click to zoom, drag to move, swipe to leave the picture. */
function useGestures(
  box: RefObject<HTMLElement | null>,
  { transform, paint, zoomAt }: Transform,
  { onSwipeAside, onSwipeDown }: Swipes,
) {
  const fingers = useRef(new Map<number, [number, number]>());
  const gesture = useRef({
    x: 0,
    y: 0,
    hasMoved: false,
    isDown: false,
    isPinch: false,
    distance: 0,
    lastTap: 0,
  });
  /** The page shows through while the picture is pulled down. */
  const showBehind = (pulled: number) => {
    const share = Math.max(0, 1 - pulled / SEE_THROUGH);
    box.current?.style.setProperty(
      'background-color',
      pulled > 0 ? `color-mix(in srgb, var(--color-neutral-950) ${share * 100}%, transparent)` : '',
    );
  };

  const start = (event: PointerEvent) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    fingers.current.set(event.pointerId, [event.clientX, event.clientY]);
    if (fingers.current.size === 1) {
      const begin = {
        x: event.clientX,
        y: event.clientY,
        hasMoved: false,
        isDown: false,
        isPinch: false,
      };
      Object.assign(gesture.current, begin);
      return;
    }
    gesture.current.distance = measureDistance([...fingers.current.values()]);
    gesture.current.isPinch = true;
  };

  const pinch = (movedX: number, movedY: number) => {
    const [a, b] = [...fingers.current.values()];
    const distance = measureDistance([a, b]);
    const now = transform.current;
    now.x += movedX / 2;
    now.y += movedY / 2;
    const scale = (now.scale * distance) / (gesture.current.distance || distance);
    zoomAt((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, scale);
    gesture.current.distance = distance;
  };
  const drag = (movedX: number, movedY: number) => {
    const now = transform.current;
    if (now.scale > ZOOMED_FROM) {
      now.x += movedX;
      now.y += movedY;
    } else if (gesture.current.isDown) {
      now.x += movedX;
      now.y = Math.max(0, now.y + movedY);
      showBehind(now.y);
    } else {
      now.x += movedX;
    }
    paint();
  };
  const move = (event: PointerEvent) => {
    const before = fingers.current.get(event.pointerId);
    if (!before) {
      return;
    }
    fingers.current.set(event.pointerId, [event.clientX, event.clientY]);
    const { x, y } = gesture.current;
    const [awayX, awayY] = [event.clientX - x, event.clientY - y];
    if (!gesture.current.hasMoved && Math.hypot(awayX, awayY) > TAP_SLACK) {
      gesture.current.hasMoved = true;
      gesture.current.isDown = awayY > Math.abs(awayX);
    }
    const movedX = event.clientX - before[0];
    const movedY = event.clientY - before[1];
    if (fingers.current.size === 2) {
      pinch(movedX, movedY);
    } else if (!gesture.current.isPinch) {
      drag(movedX, movedY);
    }
  };

  /** A click zooms at once, a finger has to tap twice. */
  const tap = (event: PointerEvent) => {
    const isSecond = Date.now() - gesture.current.lastTap < DOUBLE_TAP_TIME;
    if (event.pointerType !== 'mouse' && !isSecond) {
      gesture.current.lastTap = Date.now();
      return;
    }
    const isZoomed = transform.current.scale > ZOOMED_FROM;
    zoomAt(event.clientX, event.clientY, isZoomed ? 1 : TAP_ZOOM, true);
    gesture.current.lastTap = 0;
  };
  const swipe = (movedX: number, movedY: number) => {
    if (Math.abs(movedX) > SWIPE_ASIDE && Math.abs(movedX) > Math.abs(movedY)) {
      onSwipeAside(movedX < 0 ? 1 : -1);
    } else if (movedY > SWIPE_DOWN && Math.abs(movedX) < SWIPE_ASIDE) {
      onSwipeDown();
      return;
    }
    showBehind(0);
    transform.current.x = 0;
    transform.current.y = 0;
    paint(true);
  };
  const end = (event: PointerEvent) => {
    const wasDown = fingers.current.delete(event.pointerId);
    if (!wasDown || fingers.current.size > 0 || gesture.current.isPinch) {
      return;
    }
    if (!gesture.current.hasMoved) {
      tap(event);
    } else if (transform.current.scale <= ZOOMED_FROM) {
      swipe(event.clientX - gesture.current.x, event.clientY - gesture.current.y);
    }
  };
  return { onPointerDown: start, onPointerMove: move, onPointerUp: end, onPointerCancel: end };
}

/** The wheel zooms where the pointer is. A pinch on a trackpad comes as a wheel with Ctrl, in smaller steps. */
function useWheelZoom(box: RefObject<HTMLElement | null>, { transform, zoomAt }: Transform) {
  useEffect(() => {
    const element = box.current!;
    const zoom = (event: WheelEvent) => {
      event.preventDefault();
      const factor = Math.exp(-event.deltaY * (event.ctrlKey ? 0.012 : 0.0025));
      zoomAt(event.clientX, event.clientY, transform.current.scale * factor);
    };
    // React listens to the wheel passively, and then the page cannot be kept still
    element.addEventListener('wheel', zoom, { passive: false });
    return () => element.removeEventListener('wheel', zoom);
  }, []);
}

/** Everything that makes a picture larger, moves it, or swipes it away. */
export function usePictureZoom(box: RefObject<HTMLElement | null>, swipes: Swipes) {
  const picture = useRef<HTMLImageElement>(null);
  const transform = useTransform(picture);
  const pointerHandlers = useGestures(box, transform, swipes);
  useWheelZoom(box, transform);
  const { isLarge, paint, zoomInMiddle, reset, readX } = transform;
  return { picture, pointerHandlers, isLarge, paint, zoomInMiddle, reset, readX };
}
