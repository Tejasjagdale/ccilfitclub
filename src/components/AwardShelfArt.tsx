import { useCallback, useEffect, useRef, type PointerEvent } from 'react';
import type { AwardModel } from './awardGeometry';

type ShelfScene = {
  canvas: HTMLCanvasElement;
  renderer: NonNullable<ReturnType<typeof import('./awardModel').createAwardRenderer>>;
  angle: number;
  pitch: typeof import('./awardModel').awardPitch;
};

export function useAwardShelf() {
  const scene = useRef<Promise<ShelfScene | null> | null>(null);

  useEffect(() => () => {
    void scene.current?.then(shelf => shelf?.renderer.dispose());
    scene.current = null;
  }, []);

  return useCallback(async (target: HTMLCanvasElement, model: AwardModel, turn: number, tilt = 0) => {
    const pending = scene.current ??= import('./awardModel').then(module => {
      const canvas = document.createElement('canvas');
      const renderer = module.createAwardRenderer(canvas);
      return renderer ? { canvas, renderer, angle: module.awardViewAngle, pitch: module.awardPitch } : null;
    }).catch(() => null);
    const shelf = await pending;
    if (!shelf || !target.isConnected || scene.current !== pending) return false;
    const size = Math.min(384, Math.round(target.clientWidth * Math.min(window.devicePixelRatio || 1, 1.5)));
    const context = target.getContext('2d');
    if (!size || !context) return false;
    if (shelf.canvas.width !== size) shelf.canvas.width = shelf.canvas.height = size;
    if (target.width !== size) target.width = target.height = size;
    if (!shelf.renderer.draw(model, shelf.angle + turn, shelf.pitch(model.kind) + tilt)) return false;
    context.clearRect(0, 0, size, size);
    context.drawImage(shelf.canvas, 0, 0);
    return true;
  }, []);
}

type Props = {
  model: AwardModel;
  poster: string;
  lazy: boolean;
  reveal: boolean;
  renderFrame: ReturnType<typeof useAwardShelf>;
};

function setLive(canvas: HTMLCanvasElement, live: boolean) {
  canvas.parentElement?.toggleAttribute('data-live', live);
}

export default function AwardShelfArt({ model: { kind, metal }, poster, lazy, reveal, renderFrame }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const pointer = useRef<{ turn: number; tilt: number } | null>(null);

  useEffect(() => {
    const target = canvas.current;
    if (!target || !reveal || typeof IntersectionObserver === 'undefined') return;
    const motion = window.matchMedia('(prefers-reduced-motion: no-preference)');
    let visible = false;
    let active = false;
    let generation = 0;
    let frame = 0;
    let turn = 0;
    let last = 0;

    function sync() {
      if (!target) return;
      const element = target;
      const enabled = visible && motion.matches && !document.hidden;
      if (enabled === active) return;
      active = enabled;
      const token = ++generation;
      cancelAnimationFrame(frame);
      last = 0;
      if (!enabled) {
        setLive(element, false);
        return;
      }
      async function animate(now: number) {
        if (generation !== token) return;
        const elapsed = last ? now - last : 0;
        if (!last || elapsed >= 50) {
          last = now;
          if (!pointer.current) turn = (turn + Math.min(elapsed, 120) * .0225) % 360;
          const drawn = await renderFrame(element, { kind, metal },
            turn + (pointer.current?.turn ?? 0), pointer.current?.tilt ?? 0);
          if (generation !== token) return;
          setLive(element, drawn);
          if (!drawn) return;
        }
        frame = requestAnimationFrame(animate);
      }
      frame = requestAnimationFrame(animate);
    }

    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    observer.observe(target);
    motion.addEventListener('change', sync);
    document.addEventListener('visibilitychange', sync);
    return () => {
      generation++;
      cancelAnimationFrame(frame);
      observer.disconnect();
      motion.removeEventListener('change', sync);
      document.removeEventListener('visibilitychange', sync);
      setLive(target, false);
    };
  }, [kind, metal, reveal, renderFrame]);

  function track(event: PointerEvent<HTMLSpanElement>) {
    if (event.pointerType === 'touch') return;
    const bounds = event.currentTarget.getBoundingClientRect();
    pointer.current = {
      turn: ((event.clientX - bounds.left) / bounds.width - .5) * 92,
      tilt: (.5 - (event.clientY - bounds.top) / bounds.height) * .36,
    };
  }

  return <span className="trophy-shelf-art" onPointerMove={track}
    onPointerLeave={() => { pointer.current = null; }} aria-hidden="true">
    <img className="trophy-artwork" src={poster} alt="" width="440" height="440"
      loading={lazy ? 'lazy' : 'eager'} decoding="async" />
    <canvas ref={canvas} />
  </span>;
}
