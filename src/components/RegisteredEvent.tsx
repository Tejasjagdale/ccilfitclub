import { useState } from 'react';
import CheckRounded from '@mui/icons-material/CheckRounded';
import { useAppData } from '../context/AppDataContext';

export default function RegisteredEvent({ competitionId, name }: { competitionId: string; name: string }) {
  const { unregister, currentUser } = useAppData();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  async function leave() {
    setBusy(true);
    setFailed(false);
    try {
      setFailed(!(await unregister(competitionId)));
    } finally {
      setBusy(false);
    }
  }

  return <div className="ath-registration-controls">
    <span className="ath-status ath-status-open" role="status"><CheckRounded />Registered</span>
    {currentUser?.status === 'ACTIVE' && <button type="button" className="ath-unregister" disabled={busy}
      aria-label={'Unregister from ' + name} onClick={leave}>{busy ? 'Unregistering…' : 'Unregister'}</button>}
    {failed && <span role="alert">Couldn’t unregister. Check the event status and try again.</span>}
  </div>;
}
