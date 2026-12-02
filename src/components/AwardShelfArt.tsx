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
  const version = useRef(0);

  useEffect(() => {
    const element = canvas.current;
    if (!element || !reveal || !window.matchMedia('(prefers-reduced-motion: no-preference)').matches ||
      typeof IntersectionObserver === 'undefined') return;
    const controller = ++version.current;
    let frame = 0;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      let started = 0;
      let lastFrame = 0;
      function animate(now: number) {
        if (!element || version.current !== controller) return;
        started ||= now;
        const progress = Math.min(1, (now - started) / 720);
        if (progress === 1) {
          version.current++;
          setLive(element, false);
          return;
        }
        if (now - lastFrame >= 38) {
          lastFrame = now;
          const remaining = (1 - progress) ** 3;
          void renderFrame(element, { kind, metal }, -40 * remaining, .06 * remaining).then(drawn => {
            if (controller !== version.current) return;
            if (drawn) setLive(element, true);
            else version.current++;
          });
        }
        frame = requestAnimationFrame(animate);
      }
      frame = requestAnimationFrame(animate);
    }, { threshold: .35 });
    observer.observe(element);
    return () => {
      version.current++;
      observer.disconnect();
      cancelAnimationFrame(frame);
      setLive(element, false);
    };
  }, [kind, metal, reveal, renderFrame]);

  function track(event: PointerEvent<HTMLSpanElement>) {
    const element = canvas.current;
    if (!element || event.pointerType === 'touch' ||
      !window.matchMedia('(prefers-reduced-motion: no-preference)').matches) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    const turn = ((event.clientX - bounds.left) / bounds.width - .5) * 92;
    const tilt = (.5 - (event.clientY - bounds.top) / bounds.height) * .36;
    const request = ++version.current;
    void renderFrame(element, { kind, metal }, turn, tilt).then(drawn => {
      if (request !== version.current) return;
      setLive(element, drawn);
    });
  }

  function reset() {
    version.current++;
    if (canvas.current) setLive(canvas.current, false);
  }

  return <span className="trophy-shelf-art" onPointerMove={track} onPointerLeave={reset} aria-hidden="true">
    <img className="trophy-artwork" src={poster} alt="" width="440" height="440"
      loading={lazy ? 'lazy' : 'eager'} decoding="async" />
    <canvas ref={canvas} />
  </span>;
}
