import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Button, Dialog, DialogActions, DialogContent, DialogContentText, DialogTitle, InputAdornment, TextField } from '@mui/material';
import DeleteOutlineRounded from '@mui/icons-material/DeleteOutlineRounded';
import EditOutlined from '@mui/icons-material/EditOutlined';
import AddRounded from '@mui/icons-material/AddRounded';
import EmojiEventsOutlined from '@mui/icons-material/EmojiEventsOutlined';
import SearchRounded from '@mui/icons-material/SearchRounded';
import { SportIcon } from '../../components/SportIcon';
import { useAppData } from '../../context/AppDataContext';
import { athleteName } from '../../data/athleteEvents';
import { formatEventDate } from '../../data/competitionLifecycle';
import type { EventRecord } from '../../types/domain';
import RecordDialog from './RecordDialog';
import './records.css';

const recordTypes = [
  { id: 'ALL_TIME', label: 'All-time records' },
  { id: 'UNIQUE', label: 'Unique achievements' },
] as const;

export default function RecordManagement({ notify }: { notify: (message: string) => void }) {
  const { categories, competitions, records, users, deleteAllTimeRecord } = useAppData();
  const [type, setType] = useState<EventRecord['recordType']>('ALL_TIME');
  const [search, setSearch] = useState('');
  const [adding, setAdding] = useState(false);
  const [recordToEdit, setRecordToEdit] = useState<EventRecord | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [selected, setSelected] = useState<{ record: EventRecord; holder: string } | null>(null);
  async function remove() {
    if (!selected || deleting) return;
    const { record } = selected;
    setDeleting(record.id);
    try {
      const removed = await deleteAllTimeRecord(record);
      if (removed) setSelected(null);
      notify(removed ? 'All-time record deleted.' : 'Could not delete this record. Review the current entry and try again.');
    } finally {
      setDeleting(null);
    }
  }
  const categoryNames = new Map(categories.map(category => [category.id, category.name]));
  const editions = new Map(competitions.map(edition => [edition.id, edition]));
  const people = new Map(users.map(user => [user.id, user]));
  const query = search.trim().toLowerCase();
  const rows = records.filter(record => record.recordType === type).map(record => {
    const user = people.get(record.userId);
    return {
      record, holder: athleteName(user), employeeId: user?.employeeId,
      sport: categoryNames.get(record.eventId) ?? record.eventId,
      edition: record.competitionId ? editions.get(record.competitionId) : undefined,
    };
  }).filter(({ record, holder, employeeId, sport, edition }) =>
    [record.metric, record.value, holder, employeeId, sport, edition?.name].some(text => text?.toLowerCase().includes(query))
  ).sort((a, b) => b.record.achievedAt.localeCompare(a.record.achievedAt) || a.sport.localeCompare(b.sport));

  return <>
    <div className="ops-page-title">
      <div><h1>Records</h1><p>Publish all-time records and unique achievements for athletes to see.</p></div>
      <Button className="ops-primary ops-on-light" startIcon={<AddRounded />} onClick={() => setAdding(true)}>Add record</Button>
    </div>
    <section className="ops-panel" aria-labelledby="ops-records-ledger">
      <div className="ops-panel-heading ops-events-heading">
        <div><h2 id="ops-records-ledger">Published records</h2><p>{rows.length} {rows.length === 1 ? 'record' : 'records'}</p></div>
        <TextField className="ops-search ops-record-search" size="small" placeholder="Search records" value={search}
          onChange={event => setSearch(event.target.value)} inputProps={{ 'aria-label': 'Search records' }}
          InputProps={{ startAdornment: <InputAdornment position="start"><SearchRounded /></InputAdornment> }} />
      </div>
      <div className="ops-filters" aria-label="Record type">
        {recordTypes.map(({ id, label }) => <button type="button" key={id} aria-pressed={type === id} onClick={() => setType(id)}>{label}</button>)}
      </div>
      {rows.length ? <div className="ops-table-scroll">
        <table className="ops-table ops-record-table" aria-label="Published records" role="table">
          <thead role="rowgroup"><tr role="row">
            <th scope="col" role="columnheader">Record</th><th scope="col" role="columnheader">Record holder</th><th scope="col" role="columnheader">Performance</th>
            <th scope="col" role="columnheader">Date achieved</th><th scope="col" role="columnheader">Event edition</th><th scope="col" role="columnheader" className="ops-record-actions">Actions</th>
          </tr></thead>
          <tbody role="rowgroup">{rows.map(({ record, holder, employeeId, sport, edition }) => <tr key={record.id} role="row">
            <td role="cell" className="ops-record-identity"><div className="ops-event-link"><SportIcon sport={record.eventId} />
              <div><strong>{record.metric}</strong><small>{sport}</small>
                {record.note && <details className="ops-record-note"><summary>Verification note</summary><p>{record.note}</p></details>}
              </div></div>
            </td>
            <td role="cell"><span className="ops-record-mobile-label" aria-hidden="true">Record holder</span><strong>{holder}</strong>{employeeId && <small>{employeeId}</small>}</td>
            <td role="cell"><span className="ops-record-mobile-label" aria-hidden="true">Performance</span><b className="ops-record-value">{record.value}</b></td>
            <td role="cell"><span className="ops-record-mobile-label" aria-hidden="true">Date achieved</span><time dateTime={record.achievedAt}>{formatEventDate(record.achievedAt)}</time></td>
            <td role="cell"><span className="ops-record-mobile-label" aria-hidden="true">Event edition</span>
              {edition ? <Link className="ops-record-edition-link" to={`/admin?event=${encodeURIComponent(edition.id)}`}>{edition.name}</Link>
                : record.competitionId ? 'Edition unavailable' : <span className="ops-badge">Manual entry</span>}
            </td>
            {<td role="cell" className="ops-record-actions">
              <button type="button" className="ops-icon-button" title="Edit record"
                aria-label={`Edit ${record.metric} held by ${holder}`} disabled={deleting !== null}
                onClick={() => setRecordToEdit(record)}><EditOutlined /></button>
              {type === 'ALL_TIME' && <button type="button" className="ops-icon-button ops-remove" title="Delete record"
                aria-label={`Delete ${record.metric} held by ${holder}`} disabled={deleting !== null}
                onClick={() => setSelected({ record, holder })}><DeleteOutlineRounded /></button>}
            </td>}
          </tr>)}</tbody>
        </table>
      </div> : <div className="ops-empty"><EmojiEventsOutlined /><strong>{query ? 'No matching records' : 'No records published yet'}</strong>
        <p>{query ? 'Try a different sport, record name, or athlete.' : 'Use Add record to publish the first one.'}</p></div>}
    </section>
    <Dialog open={selected !== null} onClose={() => { if (!deleting) setSelected(null); }}
      fullWidth maxWidth="xs" PaperProps={{ className: 'ops-dialog' }} aria-labelledby="ops-delete-record-title">
      <DialogTitle id="ops-delete-record-title">Delete record?</DialogTitle>
      <DialogContent>
        <DialogContentText>
          Delete <strong>{selected?.record.metric}</strong> held by {selected?.holder} ({selected?.record.value})?
          Its certificate will also disappear from the athlete’s cabinet.
        </DialogContentText>
      </DialogContent>
      <DialogActions>
        <Button className="ops-secondary" disabled={!!deleting} onClick={() => setSelected(null)}>Cancel</Button>
        <Button className="ops-danger" disabled={!!deleting} onClick={remove}>{deleting ? 'Deleting…' : 'Delete record'}</Button>
      </DialogActions>
    </Dialog>
    {(adding || recordToEdit) && <RecordDialog initialType={type} initialRecord={recordToEdit ?? undefined} onClose={() => { setAdding(false); setRecordToEdit(null); }} onSaved={(nextType, replaced, edited) => {
      setType(nextType); setSearch(''); setAdding(false); setRecordToEdit(null);
      notify(edited ? 'Record updated.' : replaced ? 'Record replaced.' : 'Record published.');
    }} />}
  </>;
}
