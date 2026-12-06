import type { CabinetAward, Competition, CompetitionResult } from '../types/domain';
import { formatEventDate } from './competitionLifecycle';

const sports = {
  MARATHON: 'run', HYROX: 'hyrox', CHESS: 'chess', CARROM: 'carrom',
} as const;
const places = ['1st place', '2nd place', '3rd place'];

export function podiumAwards(userId: string, competitions: Competition[], results: CompetitionResult[]): CabinetAward[] {
  const finishes = results.filter(row => row.userId === userId && row.status === 'FINAL'
    && Number.isInteger(row.rank) && row.rank >= 1 && row.rank <= 3);
  return competitions.flatMap(event => {
    if (event.status !== 'COMPLETED' || !Object.hasOwn(sports, event.eventId)) return [];
    const type = sports[event.eventId as keyof typeof sports];
    const timed = type === 'run' || type === 'hyrox';
    const finish = finishes.filter(row => {
      if (row.competitionId !== event.id) return false;
      const stage = row.stage.trim().toUpperCase();
      if (event.stations?.length) return stage === 'OVERALL';
      if (timed) return stage === 'FINISH' || stage === 'FINAL';
      return stage === 'FINAL' || (row.rank === 3 && ['THIRD PLACE', 'SEMI FINAL'].includes(stage));
    }).sort((a, b) => a.rank - b.rank)[0];
    if (!finish) return [];
    const placement = places[finish.rank - 1];
    return [{
      id: 'podium-' + event.id, event: event.name, title: ['Gold', 'Silver', 'Bronze'][finish.rank - 1] + (timed ? ' medal' : ' trophy'),
      type, placement, date: formatEventDate(event.endAt || finish.updatedAt),
      detail: finish.detail || placement + ' in ' + event.name + '.', finish: timed ? finish.score : undefined,
    }];
  });
}
