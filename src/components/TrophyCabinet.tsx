import { useId, useRef, useState } from 'react';
import { Button, Dialog, IconButton, useMediaQuery } from '@mui/material';
import CloseRounded from '@mui/icons-material/CloseRounded';
import GridViewRounded from '@mui/icons-material/GridViewRounded';
import VerifiedRounded from '@mui/icons-material/VerifiedRounded';
import { formatEventDate } from '../data/competitionLifecycle';
import type { CabinetAward, EventRecord } from '../types/domain';
import AwardShelfArt, { useAwardShelf } from './AwardShelfArt';
import AwardViewer from './AwardViewer';
import type { AwardKind, AwardMetal, AwardModel } from './awardGeometry';
import './TrophyCabinet.css';

type RecordCertificate = EventRecord & { sportName: string };
type Props = { awards: CabinetAward[]; records: RecordCertificate[]; holder: string; collectionName: string };

function CertificateModel({ record, holder, angle = -9, tilt = 4 }: { record: RecordCertificate; holder: string; angle?: number; tilt?: number }) {
  return <span className="record-model" style={{ transform: `rotateX(${tilt}deg) rotateY(${angle}deg)` }}>
    <span className="record-model__back" aria-hidden="true" />
    <span className="record-model__edge record-model__edge--left" aria-hidden="true" />
    <span className="record-model__edge record-model__edge--right" aria-hidden="true" />
    <span className="record-model__edge record-model__edge--top" aria-hidden="true" />
    <span className="record-model__edge record-model__edge--bottom" aria-hidden="true" />
    <span className="record-model__front">
      <span className="record-plate__paper">
        <span className="record-plate__brand">OFF·PACE RECORDS</span>
        <span className="record-plate__title">{record.recordType === 'ALL_TIME' ? 'Certificate of Record' : 'Certificate of Achievement'}</span>
        <span className="record-plate__holder">{holder}</span>
        <strong className="record-plate__value">{record.value}</strong>
        <span className="record-plate__metric">{record.metric}</span>
        <span className="record-plate__date">{record.sportName} · {formatEventDate(record.achievedAt)}</span>
        <span className="record-plate__seal" aria-hidden="true"><VerifiedRounded /></span>
      </span>
    </span>
  </span>;
}

function CertificatePodium({ record, holder }: { record: RecordCertificate; holder: string }) {
  const [rotation, setRotation] = useState({ yaw: -9, pitch: 4 });
  const drag = useRef<{ id: number; x: number; y: number } | null>(null);
  const hint = useId();

  function rotate(yaw: number, pitch: number) {
    setRotation(previous => ({
      yaw: (previous.yaw + yaw) % 360,
      pitch: (previous.pitch + pitch) % 360,
    }));
  }

  return <>
    <div className="record-inspect__stage" role="group" tabIndex={0}
      aria-label="Rotate certificate" aria-describedby={hint}
      onPointerDown={event => {
        if (event.button !== 0 || drag.current) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
      }}
      onPointerMove={event => {
        const last = drag.current;
        if (!last || last.id !== event.pointerId) return;
        rotate((event.clientX - last.x) * 0.65, (last.y - event.clientY) * 0.65);
        last.x = event.clientX;
        last.y = event.clientY;
      }}
      onLostPointerCapture={event => {
        if (drag.current?.id === event.pointerId) drag.current = null;
      }}
      onKeyDown={event => {
        switch (event.key) {
          case 'ArrowLeft': rotate(-10, 0); break;
          case 'ArrowRight': rotate(10, 0); break;
          case 'ArrowUp': rotate(0, 10); break;
          case 'ArrowDown': rotate(0, -10); break;
          case 'Home': setRotation({ yaw: -9, pitch: 4 }); break;
          default: return;
        }
        event.preventDefault();
      }}>
      <span className="record-inspect__podium" aria-hidden="true" />
      <CertificateModel record={record} holder={holder} angle={rotation.yaw} tilt={rotation.pitch} />
    </div>
    <p className="record-inspect__hint" id={hint}>Drag to rotate · Arrow keys to turn · Home to reset</p>
  </>;
}

function RecordPlate({ record, holder }: { record: RecordCertificate; holder: string }) {
  const [open, setOpen] = useState(false);
  const heading = useId();
  return <>
    <button type="button" className="record-plate" aria-haspopup="dialog"
      aria-label={`Inspect certificate: ${record.metric}`} onClick={() => setOpen(true)}>
      <CertificateModel record={record} holder={holder} />
    </button>
    <Dialog open={open} onClose={() => setOpen(false)} fullWidth maxWidth="sm" aria-labelledby={heading}
      PaperProps={{ className: 'trophy-detail' }}>
      <IconButton className="trophy-detail__close" aria-label="Close certificate" onClick={() => setOpen(false)}><CloseRounded /></IconButton>
      <div className="record-inspect">
        <h2 id={heading}>{record.metric}</h2>
        <CertificatePodium record={record} holder={holder} />
        <p><strong>{holder}</strong> · {record.value} · {record.sportName} · {formatEventDate(record.achievedAt)}</p>
        {record.note && <p>{record.note}</p>}
      </div>
    </Dialog>
  </>;
}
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
      <AwardShelfArt model={model} poster={posterFor(model)} lazy={lazy} reveal={reveal} renderFrame={renderFrame} />
    </span>
    <span className="trophy-tile__label">
      <span className="trophy-tile__copy">
        <span className="trophy-tile__event">{award?.event ?? 'Design preview'}</span>
        <strong>{award?.title ?? modelLabel(model)}</strong>
        {award && <span className="trophy-tile__placement">{award.placement}</span>}
      </span>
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

export default function TrophyCabinet({ awards, records, holder, collectionName }: Props) {
  const headingId = useId();
  const [preview, setPreview] = useState(false);
  const [selection, setSelection] = useState<CabinetItem | null>(null);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const renderFrame = useAwardShelf();
  const earned = awards.map(award => ({ award, model: modelFor(award) }));
  const items = preview ? examples : earned;

  return <>
    <section className="trophy-display" aria-labelledby={headingId}>
      <header className="trophy-display__header">
        <div>
          <h2 id={headingId}>{preview ? 'Award designs' : collectionName}</h2>
          <span className="trophy-display__count">{preview ? '6 designs' : `${awards.length} awards · ${records.length} records`}</span>
        </div>
        <button className="trophy-display__toggle" type="button" onClick={() => setPreview(!preview)}>
          <GridViewRounded aria-hidden="true" />
          {preview ? 'Back to cabinet' : 'Preview designs'}
        </button>
      </header>
      <div className="wood-case">
        <div className="wood-case__glass">
          {(items.length || (!preview && records.length)) ? <ul className="trophy-display__grid">
            {!preview && records.length > 0 && <li className="record-shelf">
              {records.map(record => <RecordPlate key={record.id} record={record} holder={holder} />)}
            </li>}
            {items.map((item, index) => <li key={item.award?.id ?? `${item.model.kind}-${item.model.metal}`}>
              <AwardTile item={item} lazy={index >= 3} reveal={false} renderFrame={renderFrame} onOpen={() => {
                setSelection(item);
                setDetailsOpen(true);
              }} />
            </li>)}
          </ul> : <div className="wood-case__empty"><strong>Awaiting the first award</strong><span>Earned trophies and medals appear here.</span></div>}
          <div className="wood-case__rail" aria-hidden="true" />
        </div>
      </div>
    </section>
    {selection && <AwardDetails item={selection} open={detailsOpen} onClose={() => setDetailsOpen(false)} />}
  </>;
}
