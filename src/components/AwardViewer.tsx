import { useEffect, useRef, useState, type PointerEvent } from 'react';
import type { AwardModel } from './awardGeometry';
import type { createAwardRenderer } from './awardModel';

type Renderer = NonNullable<ReturnType<typeof createAwardRenderer>>;
type Props = { model: AwardModel; poster: string };

export default function AwardViewer({ model, poster }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const renderer = useRef<Renderer | null>(null);
  const drag = useRef<{ pointer: number; x: number; angle: number } | null>(null);
  const angle = useRef(0);
  const [rotation, setRotation] = useState(0);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const element = canvas.current;
    if (!element) return;
    let active = true;
    let resize: ResizeObserver | undefined;
    let scene: Renderer | null = null;

    const contextLost = () => setReady(false);
    element.addEventListener('webglcontextlost', contextLost);
    void import('./awardModel').then(({ createAwardRenderer: createRenderer, awardViewAngle }) => {
      if (!active) return;
      scene = createRenderer(element);
      if (!scene) return;
      renderer.current = scene;
      angle.current = awardViewAngle;
      setRotation(awardViewAngle);
      function draw() {
        if (!element) return;
        const size = Math.min(640, Math.round(element.clientWidth * Math.min(window.devicePixelRatio || 1, 1.5)));
        if (!size) return;
        if (element.width !== size) element.width = element.height = size;
        setReady(scene?.draw(model, angle.current) ?? false);
      }
      draw();
      if (typeof ResizeObserver !== 'undefined') {
        resize = new ResizeObserver(draw);
        resize.observe(element);
      }
    }).catch(() => { if (active) setReady(false); });

    return () => {
      active = false;
      resize?.disconnect();
      scene?.dispose();
      renderer.current = null;
      element.removeEventListener('webglcontextlost', contextLost);
    };
  }, [model]);

  function turn(value: number) {
    angle.current = value;
    setRotation(value);
    renderer.current?.draw(model, value);
  }

  function startDrag(event: PointerEvent<HTMLCanvasElement>) {
    if (!ready || !event.isPrimary || event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { pointer: event.pointerId, x: event.clientX, angle: angle.current };
  }

  function moveDrag(event: PointerEvent<HTMLCanvasElement>) {
    const start = drag.current;
    if (start?.pointer !== event.pointerId) return;
    const value = Math.round(start.angle + (event.clientX - start.x) * 1.3);
    turn(((value + 180) % 360 + 360) % 360 - 180);
  }

  return <div className="trophy-viewer">
    <div className="trophy-viewer__frame" data-interactive={ready}>
      <img className="trophy-artwork" src={poster} alt="" width="440" height="440" />
      <canvas ref={canvas} aria-hidden="true" onPointerDown={startDrag} onPointerMove={moveDrag}
        onLostPointerCapture={() => { drag.current = null; }} />
    </div>
    {ready && <label className="trophy-viewer__controls">
      <span>Rotate award</span>
      <input type="range" min="-180" max="180" value={rotation} onChange={event => turn(Number(event.currentTarget.value))} />
    </label>}
  </div>;
}
