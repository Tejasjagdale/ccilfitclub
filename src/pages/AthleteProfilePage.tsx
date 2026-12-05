import { Link, useParams } from 'react-router-dom';
import ArrowForwardRounded from '@mui/icons-material/ArrowForwardRounded';
import TrophyCabinet from '../components/TrophyCabinet';
import { SportIcon, sportStyle } from '../components/SportIcon';
import { useAppData } from '../context/AppDataContext';
import { podiumAwards } from '../data/podiumAwards';
import { athleteName, eventLink } from '../data/athleteEvents';
import { formatEventDate, statusLabel } from '../data/competitionLifecycle';

export default function AthleteProfilePage() {
  const { employeeId } = useParams();
  const { currentUser, users, competitions, categories, results, matches, registrations, records, awards: directory } = useAppData();
  const person = employeeId ? users.find(user => (user.employeeId.toLowerCase() === employeeId.toLowerCase() || user.id === employeeId) &&
    user.role === 'ATHLETE' && user.status !== 'REMOVED') : currentUser;

  if (!person) return <><Link to="/athletes">All athletes</Link><h1 className="ath-page-title">Athlete not found</h1></>;

  const awards = [...podiumAwards(person.id, competitions, results), ...(directory[person.id] ?? [])];
  const heldRecords = records.filter(record => record.userId === person.id).map(record => ({
    ...record, sportName: categories.find(category => category.id === record.eventId)?.name ?? record.eventId,
  }));
  const registered = new Set(registrations.filter(row => row.userId === person.id && row.status === 'REGISTERED').map(row => row.competitionId));
  const scores = results.filter(row => row.userId === person.id);
  const played = matches.filter(match => match.winnerId === person.id || match.opponentId === person.id);
  const events = competitions.flatMap(event => {
    const performances = scores.filter(row => row.competitionId === event.id).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    const games = played.filter(match => match.competitionId === event.id);
    if (!performances.length && !games.length && !registered.has(event.id)) return [];
    const result = performances.find(row => row.stage.toUpperCase() === 'FINAL') ?? performances[0];
    return [{ event, result, games }];
  }).sort((a, b) => (b.event.startAt || b.result?.updatedAt || '').localeCompare(a.event.startAt || a.result?.updatedAt || ''));

  return <div className="ath-profile">
    <header className="cabinet-intro">
      <div><p>{athleteName(person)}</p><h1 className="ath-page-title">Trophy cabinet</h1></div>
      <Link to="/events">Explore events <ArrowForwardRounded /></Link>
    </header>
    <TrophyCabinet key={person.id} awards={awards} records={heldRecords} holder={athleteName(person)} collectionName="Award collection" />
    <section className="participation" aria-labelledby="participation-heading">
      <h2 id="participation-heading">Participated events <span>{events.length}</span></h2>
      {events.length === 0 ? <p>Events you enter will appear here, along with results when available.</p> : <ul>
        {events.map(({ event, result, games }) => {
          const sport = categories.find(category => category.id === event.eventId);
          const date = event.startAt || event.endAt;
          const wins = games.filter(game => game.winnerId === person.id).length;
          return <li key={event.id}><Link className={`ath-sport-card pace-tone-${sportStyle(event.eventId).color}`} to={eventLink(event)}>
            <SportIcon sport={event.eventId} />
            <div className="participation__body">
              <small>{[sport?.name, event.quarter, event.year].filter(Boolean).join(' · ')}</small>
              <h3>{event.name}</h3>
              <p>{[date && formatEventDate(date), event.venue, statusLabel[event.status]].filter(Boolean).join(' · ')}</p>
              <div className="participation__result">
                {!result && !games.length && <span>{event.status === 'COMPLETED' ? 'Registered · result unavailable' : 'Registered'}</span>}
                {games.length > 0 && <span>{wins}W · {games.length - wins}L</span>}
                {result && <><span>{result.stage} · {result.scoreLabel} <b>{result.score}</b></span>
                  {result.rank > 0 && <span>Rank #{result.rank} in stage</span>}
                  {result.status === 'PENDING' && <span>Provisional</span>}</>}
              </div>
            </div><ArrowForwardRounded className="participation__arrow" />
          </Link></li>;
        })}
      </ul>}
    </section>
  </div>;
}
