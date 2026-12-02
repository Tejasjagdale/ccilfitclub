import { useId, useState } from 'react';
import { Button, Dialog, IconButton, useMediaQuery } from '@mui/material';
import ArrowForwardRounded from '@mui/icons-material/ArrowForwardRounded';
import CloseRounded from '@mui/icons-material/CloseRounded';
import GridViewRounded from '@mui/icons-material/GridViewRounded';
import type { CabinetAward } from '../types/domain';
import AwardShelfArt, { useAwardShelf } from './AwardShelfArt';
import AwardViewer from './AwardViewer';
import type { AwardKind, AwardMetal, AwardModel } from './awardGeometry';
import './TrophyCabinet.css';

type Props = { awards: CabinetAward[]; collectionName: string };
type CabinetItem = { model: AwardModel; award?: CabinetAward };

const kinds: AwardKind[] = ['trophy', 'medal'];
const metals: AwardMetal[] = ['gold', 'silver', 'bronze'];
const examples: CabinetItem[] = kinds.flatMap(kind => metals.map(metal => ({ model: { kind, metal } })));
const posters = import.meta.glob<string>('../assets/awards/*.webp', { eager: true, query: '?url', import: 'default' });

function modelFor(award: CabinetAward): AwardModel {
  const kind = award.type === 'run' ? 'medal' : 'trophy';
  const placement = award.placement.toLowerCase();
  const metal = /\b(2nd|second|silver)\b/.test(placement) ? 'silver'
    : /\b(3rd|third|bronze)\b/.test(placement) ? 'bronze' : 'gold';
  return { kind, metal };
}

function modelLabel({ metal, kind }: AwardModel) {
  return metal[0].toUpperCase() + metal.slice(1) + ' ' + kind;
}

function posterFor({ kind, metal }: AwardModel) {
  return posters[`../assets/awards/${kind}-${metal}.webp`];
}

function AwardTile({ item, onOpen, lazy, reveal, renderFrame }: {
  item: CabinetItem;
  onOpen: () => void;
  lazy: boolean;
  reveal: boolean;
  renderFrame: ReturnType<typeof useAwardShelf>;
}) {
  const { model, award } = item;
  return <button type="button" className="trophy-tile" aria-haspopup="dialog" onClick={onOpen}>
    <span className={`trophy-stage trophy-stage--${model.metal} trophy-stage--bay`}>
      <span className="trophy-bay__floor" aria-hidden="true" />
      <span className="trophy-bay__pedestal" aria-hidden="true" />
      <AwardShelfArt model={model} poster={posterFor(model)} lazy={lazy} reveal={reveal} renderFrame={renderFrame} />
    </span>
    <span className="trophy-tile__label">
      <span className="trophy-tile__copy">
        <span className="trophy-tile__event">{award?.event ?? 'Design preview'}</span>
        <strong>{award?.title ?? modelLabel(model)}</strong>
        {award && <span className="trophy-tile__placement">{award.placement}</span>}
      </span>
      <span className="trophy-tile__arrow" aria-hidden="true"><ArrowForwardRounded /></span>
    </span>
  </button>;
}

function AwardDetails({ item, open, onClose }: { item: CabinetItem; open: boolean; onClose: () => void }) {
  const { model, award } = item;
  const titleId = useId();
  const detailId = useId();
  const reducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)');
  return <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth
    transitionDuration={reducedMotion ? 0 : undefined}
    PaperProps={{ className: 'trophy-detail' }} aria-labelledby={titleId} aria-describedby={award ? detailId : undefined}>
    <IconButton className="trophy-detail__close" onClick={onClose} aria-label="Close award details" autoFocus>
      <CloseRounded />
    </IconButton>
    <div className="trophy-detail__layout">
      <div className={`trophy-stage trophy-stage--${model.metal} trophy-detail__stage`}>
        <AwardViewer model={model} poster={posterFor(model)} />
      </div>
      <div className="trophy-detail__body">
        <p className="trophy-detail__event">{award?.event ?? 'Design preview'}</p>
        <h2 id={titleId}>{award?.title ?? modelLabel(model)}</h2>
        {award && <>
          <p className="trophy-detail__description" id={detailId}>{award.detail}</p>
          <dl className="trophy-detail__facts">
            <div><dt>Placement</dt><dd>{award.placement}</dd></div>
            <div><dt>Award date</dt><dd>{award.date}</dd></div>
            {award.finish && <div><dt>Finish time</dt><dd>{award.finish}</dd></div>}
          </dl>
        </>}
        <Button className="trophy-detail__back" onClick={onClose}>Return to cabinet</Button>
      </div>
    </div>
  </Dialog>;
}

export default function TrophyCabinet({ awards, collectionName }: Props) {
  const headingId = useId();
  const [view, setView] = useState<'featured' | 'designs' | 'earned'>('featured');
  const [selection, setSelection] = useState<CabinetItem | null>(null);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const renderFrame = useAwardShelf();
  const earned = awards.map(award => ({ award, model: modelFor(award) }));
  const featured: CabinetItem[] = kinds.map(kind => earned.find(item => item.model.kind === kind) ?? { model: { kind, metal: 'gold' } });
  const hasMore = earned.length > featured.filter(item => item.award).length;
  const items = view === 'designs' ? examples : view === 'earned' ? earned : featured;
  const expanded = view !== 'featured';

  return <>
    <section className="trophy-display" aria-labelledby={headingId}>
      <header className="trophy-display__header">
        <div>
          <h2 id={headingId}>{view === 'designs' ? 'Award designs' : collectionName}</h2>
          <span className="trophy-display__count">{view === 'designs' ? '6 designs' : `${awards.length} earned`}</span>
        </div>
        <button className="trophy-display__toggle" type="button" onClick={() => setView(view === 'designs' ? 'featured' : 'designs')}>
          <GridViewRounded aria-hidden="true" />
          {view === 'designs' ? 'Back to cabinet' : 'Preview all six'}
        </button>
      </header>
      <ul className={`trophy-display__grid${expanded ? ' trophy-display__grid--expanded' : ''}`}>
        {items.map((item, index) => <li key={item.award?.id ?? `${item.model.kind}-${item.model.metal}`}>
          <AwardTile item={item} lazy={index >= 2} reveal={!expanded} renderFrame={renderFrame} onOpen={() => {
            setSelection(item);
            setDetailsOpen(true);
          }} />
        </li>)}
      </ul>
      {view !== 'designs' && hasMore && <div className="trophy-display__footer">
        <button className="trophy-display__toggle" type="button" onClick={() => setView(view === 'earned' ? 'featured' : 'earned')}>
          {view === 'earned' ? 'Show featured pair' : 'View all earned awards'}
        </button>
      </div>}
    </section>
    {selection && <AwardDetails item={selection} open={detailsOpen} onClose={() => setDetailsOpen(false)} />}
  </>;
}
