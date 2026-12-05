import { Link } from 'react-router-dom';
import { editionDate, eventLink } from '../data/athleteEvents';
import { formatEventDate } from '../data/competitionLifecycle';
import type { Competition } from '../types/domain';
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

const sportPhotos: Record<string, string> = { MARATHON: marathon, HYROX: hyrox, CHESS: chess, CARROM: carrom, TABLE_TENNIS: tableTennis };

export default function EventHero({ feature, caption, tab }: { feature?: Competition; caption: string; tab: string }) {
  const featuredPhoto = feature && sportPhotos[feature.eventId];
  const [rotation, setRotation] = useState<Rotation>(() => ({ order: shufflePhotos(), index: 0, previous: null }));
  const [paused, setPaused] = useState(false);
  const reducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)');
  const current = rotation.order[rotation.index];

  useEffect(() => {
    if (featuredPhoto || paused || reducedMotion) return;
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
  }, [rotation, current, paused, reducedMotion, featuredPhoto]);

  const layers: HeroPhoto[] = featuredPhoto ? [{ src: featuredPhoto, focus: 'center' }] : rotation.previous ? [rotation.previous, current] : [current];
  const toggleLabel = paused ? 'Resume banner rotation' : 'Pause banner rotation';

  return <section className="ath-hero" aria-labelledby="ath-title">
    <div className="ath-hero__art" aria-hidden="true">
      {layers.map(photo => <img key={photo.src} src={photo.src} alt="" decoding="async"
        className={photo === current && rotation.previous ? 'ath-hero__photo ath-hero__photo--incoming' : 'ath-hero__photo'}
        style={{ objectPosition: `right ${photo.focus}`, maxWidth: photo.maxWidth }} />)}
    </div>
    <div>
      <span className="ath-hero__caption">{caption}</span>
      <h1 id="ath-title">{feature?.name ?? 'Club events'}</h1>
      <p>{feature ? [feature.venue, formatEventDate(editionDate(feature))].filter(Boolean).join(' · ') : 'Browse competitions and revisit club results.'}</p>
      {feature && <Link className="ath-hero__link" to={eventLink(feature)} state={{ eventTab: tab }}>
        {tab === 'live' ? 'Follow live standings' : tab === 'previous' ? 'View results' : 'Explore event'} <span aria-hidden="true">↗</span>
      </Link>}
    </div>
    {!featuredPhoto && !reducedMotion && <button type="button" className="ath-hero__rotation" aria-label={toggleLabel} title={toggleLabel}
      onClick={() => setPaused(value => !value)}>
      {paused ? <PlayArrowRounded /> : <PauseRounded />}
    </button>}
  </section>;
}
