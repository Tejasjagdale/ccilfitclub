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

function CertificateModel({ record, holder, angle = -9 }: { record: RecordCertificate; holder: string; angle?: number }) {
  return <span className="record-model" style={{ transform: `rotateX(4deg) rotateY(${angle}deg)` }}>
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
        <span className="record-plate__date">{record.sportName} · {formatEventDate(record.achievedAt)}</span>
        <span className="record-plate__seal" aria-hidden="true"><VerifiedRounded /></span>
      </span>
    </span>
  </span>;
}

function RecordPlate({ record, holder }: { record: RecordCertificate; holder: string }) {
  const [open, setOpen] = useState(false);
  const [angle, setAngle] = useState(-12);
  const heading = useId();
  const pointerX = useRef<number | null>(null);

  function rotateBy(delta: number) {
    setAngle(current => Math.max(-60, Math.min(60, current + delta)));
  }

  return <>
    <button type="button" className="record-plate" aria-haspopup="dialog"
      aria-label={`Inspect certificate: ${record.metric}`} onClick={() => { setAngle(-12); setOpen(true); }}>
      <CertificateModel record={record} holder={holder} />
    </button>
    <Dialog open={open} onClose={() => setOpen(false)} fullWidth maxWidth="sm" aria-labelledby={heading}
      PaperProps={{ className: 'trophy-detail' }}>
      <IconButton className="trophy-detail__close" aria-label="Close certificate" onClick={() => setOpen(false)}><CloseRounded /></IconButton>
      <div className="record-inspect">
        <h2 id={heading} className="record-inspect__sr-only">Certificate</h2>
        <div className="record-inspect__stage">
          <div className="record-inspect__drag" role="application" aria-label="Certificate model. Drag to rotate, or use the left and right arrow keys."
            tabIndex={0} onPointerDown={event => {
              pointerX.current = event.clientX;
              event.currentTarget.setPointerCapture(event.pointerId);
            }} onPointerMove={event => {
              if (pointerX.current === null) return;
              const delta = event.clientX - pointerX.current;
              pointerX.current = event.clientX;
              rotateBy(delta * .6);
            }} onPointerUp={event => {
              pointerX.current = null;
              if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
            }} onPointerCancel={() => { pointerX.current = null; }}
            onKeyDown={event => {
              if (event.key === 'ArrowLeft') { event.preventDefault(); rotateBy(-8); }
              if (event.key === 'ArrowRight') { event.preventDefault(); rotateBy(8); }
            }}>
            <CertificateModel record={record} holder={holder} angle={angle} />
          </div>
        </div>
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
const previewRecord: RecordCertificate = {
  id: 'preview-record', eventId: 'HYROX', userId: 'preview-athlete', recordType: 'ALL_TIME',
  metric: 'Fastest HYROX finish', value: '01:08:42', achievedAt: '2026-06-06',
  note: 'Certificate design preview', verifiedBy: 'preview', sportName: 'HYROX',
};
const posters = import.meta.glob<string>('../assets/awards/*.webp', { eager: true, query: '?url', import: 'default' });

function modelFor(award: CabinetAward): AwardModel {
  const kind = (award.type === 'run' || award.type === 'hyrox') ? 'medal' : 'trophy';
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
  return <button type="button" className="trophy-tile" aria-label={award ? [award.event, award.title, award.placement].join(', ') : modelLabel(model)} aria-haspopup="dialog" onClick={onOpen}>
    <span className={`trophy-stage trophy-stage--${model.metal} trophy-stage--bay`}>
      <AwardShelfArt model={model} poster={posterFor(model)} lazy={lazy} reveal={reveal} renderFrame={renderFrame} />
    </span>
    {award && <span className="award-plaque">
      <small>{award.event}</small>
    </span>}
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
          {!preview && <span className="trophy-display__owner">{holder}</span>}
          <h2 id={headingId}>{preview ? 'Award & certificate designs' : collectionName}</h2>
          <span className="trophy-display__count">{preview ? '6 awards · 1 certificate' : `${awards.length} awards · ${records.length} records`}</span>
        </div>
        <button className="trophy-display__toggle" type="button" onClick={() => setPreview(!preview)}>
          <GridViewRounded aria-hidden="true" />
          {preview ? 'Back to cabinet' : 'Preview designs'}
        </button>
      </header>
      <div className="wood-case">
        <div className="wood-case__interior">
          {(items.length || (!preview && records.length)) ? <ul className="trophy-display__grid">
            {items.map((item, index) => <li key={item.award?.id ?? `${item.model.kind}-${item.model.metal}`}>
              <AwardTile item={item} lazy={index >= 3} reveal renderFrame={renderFrame} onOpen={() => {
                setSelection(item);
                setDetailsOpen(true);
              }} />
            </li>)}
            {preview && <li key="record-certificate-preview"><RecordPlate record={previewRecord} holder="Athlete Name" /></li>}\n            {!preview && records.map(record => <li key={'record-' + record.id}>
              <RecordPlate record={record} holder={holder} />
            </li>)}
          </ul> : <div className="wood-case__empty"><strong>Awaiting the first award</strong><span>Earned trophies and medals appear here.</span></div>}
        </div>
      </div>
    </section>
    {selection && <AwardDetails item={selection} open={detailsOpen} onClose={() => setDetailsOpen(false)} />}
  </>;
}
