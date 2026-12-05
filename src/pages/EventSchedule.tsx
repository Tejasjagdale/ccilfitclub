import PaceLoader from '../components/PaceLoader';
import { useState, type FormEvent } from 'react';
import { Alert, Button, Dialog, DialogActions, DialogContent, DialogTitle, IconButton, TextField } from '@mui/material';
import CloseRounded from '@mui/icons-material/CloseRounded';
import ArrowForwardRounded from '@mui/icons-material/ArrowForwardRounded';
import { useAppData } from '../context/AppDataContext';
import { creatableSports, validDay, type CreatableSport } from '../data/competitionLifecycle';
import { SportIcon, sportStyle } from '../components/SportIcon';

interface Props { initialSport?: CreatableSport; onClose: () => void; onCreated: (id: string) => void }

export default function EventSchedule({ initialSport, onClose, onCreated }: Props) {
  const { categories, createCompetition } = useAppData();
  const [sport, setSport] = useState<CreatableSport>(initialSport ?? 'HYROX');
  const [name, setName] = useState<string | null>(null);
  const [stations, setStations] = useState<string[]>([]);
  const [deadline, setDeadline] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const eventName = name ?? categories.find(category => category.id === sport)?.name ?? sport;

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!eventName.trim()) { setError('Enter an event name.'); return; }
    if (!validDay(deadline)) { setError('Choose a valid registration deadline.'); return; }
    setSaving(true);
    const id = await createCompetition(sport, eventName, deadline, sport === 'HYROX' ? stations : []);
    setSaving(false);
    if (!id) { setError('The event could not be saved.'); return; }
    onCreated(id);
  }

  return <Dialog open onClose={onClose} fullWidth maxWidth="sm" PaperProps={{ className: 'ops-dialog' }} aria-labelledby="ops-create-event-title">
    <form onSubmit={submit}>
      <DialogTitle id="ops-create-event-title">Create event</DialogTitle>
      <IconButton className="ops-dialog-close" onClick={onClose} aria-label="Close"><CloseRounded /></IconButton>
      <DialogContent>
        {error && <Alert severity="error" className="ops-form-alert">{error}</Alert>}
        <fieldset className="ops-sport-fieldset">
          <legend>Event type</legend>
          <div className="ops-sport-options">
            {creatableSports.map(id => <label className="ops-sport-option" key={id}>
              <input type="radio" name="sport" value={id} checked={sport === id} onChange={() => { setSport(id); setError(''); }} />
              <span className="ops-sport-option-body">
                <SportIcon sport={id} />
                <span><strong>{categories.find(c => c.id === id)?.name}</strong><small>{sportStyle(id).format}</small></span>
              </span>
            </label>)}
          </div>
        </fieldset>
        <div className="ops-dialog-fields">
          <TextField fullWidth label="Event name" required value={eventName}
            onChange={e => { setName(e.target.value); setError(''); }} />
          {sport === 'HYROX' && <>
            <TextField label="Number of stations" type="number" inputProps={{ min: 0, max: 64 }} value={stations.length}
              helperText="Choose 0 for a finish-time event."
              onChange={e => setStations(Array.from({ length: Math.max(0, Math.min(64, Number(e.target.value) || 0)) }, (_, i) => stations[i] ?? 'Station ' + (i + 1)))} />
            {stations.map((station, index) => <TextField key={index} required label={'Station ' + (index + 1)} value={station}
              inputProps={{ maxLength: 64 }} onChange={e => setStations(stations.map((v, i) => i === index ? e.target.value : v))} />)}
          </>}
          <TextField fullWidth label="Registration deadline" type="date" required InputLabelProps={{ shrink: true }}
            value={deadline} onChange={e => { setDeadline(e.target.value); setError(''); }}
            helperText="Registration closes at the end of this date (IST). Past dates make the event ready to start." />
        </div>
      </DialogContent>
      <DialogActions><Button className="ops-secondary" onClick={onClose}>Cancel</Button>
        <Button className="ops-primary" type="submit" disabled={saving} endIcon={saving ? <PaceLoader size="inline" label="Creating event" /> : <ArrowForwardRounded />}>Create event</Button></DialogActions>
    </form>
  </Dialog>;
}
