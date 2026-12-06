import { Tab, Tabs } from '@mui/material';
import { Link, useSearchParams } from 'react-router-dom';
import ArrowForwardRounded from '@mui/icons-material/ArrowForwardRounded';
import MilitaryTechRounded from '@mui/icons-material/MilitaryTechRounded';
import CalendarMonthOutlined from '@mui/icons-material/CalendarMonthOutlined';
import RegisteredEvent from '../components/RegisteredEvent';

import EventAvailableOutlined from '@mui/icons-material/EventAvailableOutlined';
import HistoryRounded from '@mui/icons-material/HistoryRounded';
import SensorsRounded from '@mui/icons-material/SensorsRounded';
import { useAppData } from '../context/AppDataContext';
import EventHero from '../components/EventHero';
import { SportIcon, sportStyle } from '../components/SportIcon';
import { athleteName, athleteProfileLink, editionDate, eventLink, standingsStage } from '../data/athleteEvents';
import { formatEventDate, registrationOpen } from '../data/competitionLifecycle';
import type { Competition, CompetitionResult, Registration } from '../types/domain';

const shortDate = { day: 'numeric', month: 'short' } as const;
const tabs = [
  { id: 'registration', title: 'Open for registration', icon: EventAvailableOutlined, empty: 'No events are accepting registrations right now.' },
  { id: 'live', title: 'Live now', icon: SensorsRounded, empty: 'No events are live right now.' },
  { id: 'previous', title: 'Previous events', icon: HistoryRounded, empty: 'Completed events will appear here.' },
] as const;
type EventGroup = typeof tabs[number]['id'];

export default function HomePage() {
  const { competitions, categories, currentUser, register, registrations, results, today, users } = useAppData();
  const [params, setParams] = useSearchParams();
  const activeTab = tabs.find(tab => tab.id === params.get('tab'))?.id ?? 'registration';
  const events = {
    registration: competitions.filter(event => registrationOpen(event, today)).sort((a, b) => a.registrationDeadline.localeCompare(b.registrationDeadline)),
    live: competitions.filter(event => event.status === 'LIVE').sort((a, b) => editionDate(b).localeCompare(editionDate(a))),
    previous: competitions.filter(event => event.status === 'COMPLETED').sort((a, b) => editionDate(b).localeCompare(editionDate(a))),
  };
  const featuredTab = events.live.length ? 'live' : events.registration.length ? 'registration' : 'previous';
  const feature = events[featuredTab][0];
  const rosterByEvent = new Map<string, Registration[]>();
  registrations.filter(registration => registration.status === 'REGISTERED').forEach(row => {
    const roster = rosterByEvent.get(row.competitionId) ?? [];
    roster.push(row);
    rosterByEvent.set(row.competitionId, roster);
  });
  const resultsByEvent = new Map<string, CompetitionResult[]>();
  results.filter(result => result.status === 'FINAL').forEach(row => {
    const entries = resultsByEvent.get(row.competitionId) ?? [];
    entries.push(row);
    resultsByEvent.set(row.competitionId, entries);
  });
  const people = new Map(users.map(user => [user.id, user]));

  function renderEvent(event: Competition, group: EventGroup) {
    const roster = rosterByEvent.get(event.id) ?? [];
    const joined = roster.some(row => row.userId === currentUser?.id);
    const full = event.capacity > 0 && roster.length >= event.capacity;
    const eligible = group === 'registration' && currentUser?.status === 'ACTIVE';
    const category = categories.find(item => item.id === event.eventId);
    const scores = resultsByEvent.get(event.id) ?? [];
    const finalStage = standingsStage(scores, category?.format === 'KNOCKOUT');
    const podium = group === 'previous' ? scores.filter(score => {
      const stage = score.stage.trim().toUpperCase();
      return Number.isInteger(score.rank) && score.rank >= 1 && score.rank <= 3 &&
        (score.stage === finalStage || (category?.format === 'KNOCKOUT' && score.rank === 3 &&
          ['THIRD PLACE', 'SEMI FINAL'].includes(stage)));
    }).sort((a, b) => a.rank - b.rank).filter((score, index, all) =>
      all.findIndex(entry => entry.userId === score.userId) === index) : [];
    const date = group === 'registration' ? `Closes ${formatEventDate(event.registrationDeadline, shortDate)}`
      : group === 'live' ? `${roster.length} registered` : formatEventDate(editionDate(event));
    const href = eventLink(event);

    return <article className={`ath-event-row ath-sport-card pace-tone-${sportStyle(event.eventId).color}`} key={event.id}>
      <div className="ath-event-row-top">
        <SportIcon sport={event.eventId} />
        <div className="ath-event-identity">
          <h3><Link to={href} state={{ eventTab: group }}>{event.name}</Link></h3>
          <span>{category?.name ?? event.eventId}{event.venue && group !== 'previous' ? ` · ${event.venue}` : ''}</span>
        </div>
        {group !== 'live' && <span className="ath-event-deadline"><CalendarMonthOutlined />{date}</span>}
      </div>
      <div className={`ath-event-row-bottom${group === 'registration' ? ' ath-event-row-bottom--registration' : group === 'previous' ? ' ath-event-row-bottom--previous' : ''}`}>
        {group === 'live' && <div className="ath-event-meta"><span>{date}</span></div>}
        {group === 'previous' && <ol className="ath-podium" aria-label="Top three finishers">
          {podium.length ? [1, 2, 3].map(rank => {
            const finishers = podium.filter(score => score.rank === rank);
            if (!finishers.length) return null;
            return <li key={rank} className={`ath-podium-place ath-podium-place--${rank}`}>
              <span className={`ath-podium-rank ath-podium-rank--${rank}`} aria-label={`Place ${rank}`}><MilitaryTechRounded aria-hidden="true" /></span>
              <span className="ath-podium-names">
                {finishers.map(score => { const person = people.get(score.userId); return <Link key={score.id} to={athleteProfileLink(person)} onClick={event => event.stopPropagation()}>{athleteName(person)}</Link>; })}
              </span>
            </li>;
          }) : <li className="ath-podium-empty">Podium results unavailable</li>}
        </ol>}
        {group === 'registration' ? joined ? <RegisteredEvent competitionId={event.id} name={event.name} />
          : eligible ? <button className="ath-action" type="button" onClick={() => register(event.id, currentUser.id)} disabled={full}
            aria-label={full ? `${event.name} is full` : `Register for ${event.name}`}>{full ? 'Event full' : 'Register'}{!full && <ArrowForwardRounded />}</button>
            : <span className="ath-text-action" aria-hidden="true">View event <ArrowForwardRounded /></span>
        : <span className="ath-text-action" aria-hidden="true">Standings & records <ArrowForwardRounded /></span>}
      </div>
    </article>;
  }

  return <>
    <EventHero feature={feature} tab={featuredTab} caption={!feature ? 'Event calendar' : featuredTab === 'live' ? 'Live competition' :
      featuredTab === 'registration' ? 'Registration closing next' : 'Latest result'} />
    <section className="ath-panel ath-event-browser" aria-label="Browse events">
      <Tabs className="ath-event-tabs" value={activeTab} variant="fullWidth" selectionFollowsFocus
        aria-label="Event status" onChange={(_, tab: EventGroup) => {
          setParams(current => {
            const next = new URLSearchParams(current);
            if (tab === 'registration') next.delete('tab');
            else next.set('tab', tab);
            return next;
          }, { replace: true });
        }}>
        {tabs.map(({ id, title, icon: Icon }) => <Tab key={id} value={id} id={`ath-tab-${id}`}
          aria-controls={`ath-events-${id}`}
          label={<>
            <span className={`ath-section-icon ath-icon-${id}`}><Icon /></span>
            <span className="ath-event-tab-title">{title}</span>
            <span className="ath-section-count" aria-hidden="true">{events[id].length}</span>
          </>} />)}
      </Tabs>
      {tabs.map(({ id, empty }) => <div key={id} id={`ath-events-${id}`} role="tabpanel"
        aria-labelledby={`ath-tab-${id}`} hidden={activeTab !== id} tabIndex={events[id].length ? undefined : 0}>
        {activeTab === id && (events[id].length ? events[id].map(event => renderEvent(event, id)) : <p className="ath-empty">{empty}</p>)}
      </div>)}
    </section>
  </>;
}
