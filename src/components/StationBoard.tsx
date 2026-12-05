import { useState, type FormEvent } from 'react';
import { Button, MenuItem, TextField } from '@mui/material';
import { useAppData } from '../context/AppDataContext';
import type { Competition } from '../types/domain';
import './StationBoard.css';

export default function StationBoard({ event, edit = false }: { event: Competition; edit?: boolean }) {
  const { registrations, results, users, saveStation } = useAppData();
  const [station, select] = useState(0);
  const [athlete, choose] = useState('');
  const [rank, setRank] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, announce] = useState('');
  const stations = event.stations ?? [];
  const entries = results.filter(r => r.competitionId === event.id);
  const roster = registrations.filter(r => r.competitionId === event.id && r.status === 'REGISTERED');
  const ids = [...new Set([...roster.map(r => r.userId), ...entries.map(r => r.userId)])];
  const rows = ids.map(id => {
    const user = users.find(u => u.id === id);
    const result = entries.find(r => r.userId === id);
    return { id, name: user ? user.firstName + ' ' + user.lastName : 'Unknown athlete', rank: result?.stationRanks?.[station] || 0 };
  }).sort((a, b) => (a.rank || Infinity) - (b.rank || Infinity) || a.name.localeCompare(b.name));
  const started = event.status === 'LIVE' || event.status === 'COMPLETED';
  const finished = rows.filter(r => r.rank).length;
  async function submit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    try {
      const ok = await saveStation(event.id, athlete, station, Number(rank));
      announce(ok ? 'Station result saved.' : 'Could not save station result.');
    } finally { setBusy(false); }
  }
  return <section className="station-board">
    <header><small>HYROX CIRCUIT</small><h3>{started ? 'Station results' : 'Station lineup'}</h3></header>
    <div className="station-track" aria-label="Choose a station">{stations.map((name, i) =>
      <button type="button" key={i} aria-pressed={i === station} disabled={busy} onClick={() => { select(i); choose(''); setRank(''); announce(''); }}>
        <b>{String(i + 1).padStart(2, '0')}</b>{name}</button>)}</div>
    <h4>{stations[station]}</h4>{started && <><p>{finished} of {rows.length} athletes finished</p>
    <progress aria-label="Station completions" value={finished} max={rows.length || 1} />
    </>}
    {edit && event.status === 'LIVE' && rows.length > 0 && <form onSubmit={submit}>
      <TextField select required size="small" label="Athlete" value={athlete} disabled={busy} onChange={e => {
        choose(e.target.value); setRank(String(rows.find(r => r.id === e.target.value)?.rank || '')); announce('');
      }}>{rows.map(r => <MenuItem key={r.id} value={r.id}>{r.name}</MenuItem>)}</TextField>
      <TextField size="small" required label="Station rank" helperText="0 clears the result" type="number" inputProps={{ min: 0, step: 1 }} value={rank} disabled={busy} onChange={e => setRank(e.target.value)} />
      <Button type="submit" disabled={busy || !athlete}>Save rank</Button>
    </form>}
    {message && <p role="status">{message}</p>}
    {started && <ul>{rows.map(r => <li key={r.id}><strong>{r.name}</strong><span>{r.rank ? '#' + r.rank : 'Awaiting result'}</span></li>)}</ul>}
    <p>Overall rank follows stations completed, then lowest total of station ranks. Equal totals share a place.</p>
    {edit && entries.length > 0 && <><h4>Overall standings</h4><ul>{entries.slice().sort((a, b) => a.rank - b.rank).map(r =>
      <li key={r.id}><strong>#{r.rank} · {rows.find(row => row.id === r.userId)?.name}</strong><span>{r.score} stations</span></li>)}</ul></>}
  </section>;
}