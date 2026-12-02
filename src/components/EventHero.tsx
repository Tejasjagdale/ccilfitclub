import { useEffect, useState } from 'react';
import { useMediaQuery } from '@mui/material';
import PauseRounded from '@mui/icons-material/PauseRounded';
import PlayArrowRounded from '@mui/icons-material/PlayArrowRounded';
import marathon from '../assets/event-hero/marathon.webp';
import chess from '../assets/event-hero/chess.webp';
import hyrox from '../assets/event-hero/hyrox.webp';
import tableTennis from '../assets/event-hero/table-tennis.webp';
import carrom from '../assets/event-hero/carrom.webp';

type HeroPhoto = { src: string; focus: string; maxWidth?: number };
type Rotation = { order: HeroPhoto[]; index: number; previous: HeroPhoto | null };

const photos: HeroPhoto[] = [
  { src: marathon, focus: '30%' },
  { src: chess, focus: '58%' },
  { src: hyrox, focus: '0%', maxWidth: 480 },
  { src: tableTennis, focus: '43%' },
  { src: carrom, focus: '52%' },
];

const displayTime = 8500;

function shufflePhotos(last?: HeroPhoto) {
  const order = [...photos];
  for (let index = order.length - 1; index > 0; index--) {
    const other = Math.floor(Math.random() * (index + 1));
    [order[index], order[other]] = [order[other], order[index]];
  }
  if (order[0] === last) [order[0], order[1]] = [order[1], order[0]];
  return order;
}

export default function EventHero() {
  const [rotation, setRotation] = useState<Rotation>(() => ({ order: shufflePhotos(), index: 0, previous: null }));
  const [paused, setPaused] = useState(false);
  const reducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)');
  const current = rotation.order[rotation.index];

  useEffect(() => {
    if (paused || reducedMotion) return;
    let active = true;
    let timer: number;
    const endOfCycle = rotation.index === rotation.order.length - 1;
    const order = endOfCycle ? shufflePhotos(current) : rotation.order;
    let index = endOfCycle ? 0 : rotation.index + 1;
    const schedule = () => { timer = window.setTimeout(advance, displayTime); };

    async function advance() {
      if (document.hidden) { schedule(); return; }
      const image = new Image();
      image.src = order[index].src;
      try {
        await image.decode();
      } catch {
        if (!active) return;
        index = (index + 1) % order.length;
        if (order[index] === current) index = (index + 1) % order.length;
        schedule();
        return;
      }
      if (!active) return;
      if (document.hidden) { schedule(); return; }
      setRotation({ order, index, previous: current });
    }

    schedule();
    return () => { active = false; window.clearTimeout(timer); };
  }, [rotation, current, paused, reducedMotion]);

  const layers = rotation.previous ? [rotation.previous, current] : [current];
  const toggleLabel = paused ? 'Resume banner rotation' : 'Pause banner rotation';

  return <section className="ath-hero" aria-labelledby="ath-title">
    <div className="ath-hero__art" aria-hidden="true">
      {layers.map(photo => <img key={photo.src} src={photo.src} alt="" decoding="async"
        className={photo === current && rotation.previous ? 'ath-hero__photo ath-hero__photo--incoming' : 'ath-hero__photo'}
        style={{ objectPosition: `right ${photo.focus}`, maxWidth: photo.maxWidth }} />)}
    </div>
    <div>
      <h1 id="ath-title">Your events</h1>
      <p>Find your next competition, follow live standings, and revisit past results.</p>
    </div>
    {!reducedMotion && <button type="button" className="ath-hero__rotation" aria-label={toggleLabel} title={toggleLabel}
      onClick={() => setPaused(value => !value)}>
      {paused ? <PlayArrowRounded /> : <PauseRounded />}
    </button>}
  </section>;
}
