import type { Session, Workout } from '../store';
import { countWorkouts } from '../workouts';

const session = (id: string, date: string): Session => ({
  id,
  date,
  routineId: 'r',
  routineName: 'Push',
  finishedAt: 0,
  seconds: 60,
});
const set = (id: string, date: string, sessionId?: string): Workout => ({
  id,
  date,
  at: 0,
  kind: 'strength',
  exercise: 'Squat',
  reps: 5,
  kg: 100,
  sessionId,
});

describe('countWorkouts', () => {
  it('counts every routine, also two on the same day', () => {
    const data = {
      sessions: [session('a', '2026-12-15'), session('b', '2026-12-15')],
      workouts: [set('1', '2026-12-15', 'a'), set('2', '2026-12-15', 'a'), set('3', '2026-12-15', 'b')],
    };
    expect(countWorkouts(data, '2026-12-14', '2026-12-20')).toBe(2);
  });

  it('counts sets logged by hand as one workout per day', () => {
    const data = {
      sessions: [session('a', '2026-12-15')],
      workouts: [set('1', '2026-12-15', 'a'), set('2', '2026-12-15'), set('3', '2026-12-15'), set('4', '2026-12-16')],
    };
    expect(countWorkouts(data, '2026-12-14', '2026-12-20')).toBe(3);
  });

  it('leaves out workouts outside the period', () => {
    const data = { sessions: [session('a', '2026-12-13')], workouts: [set('1', '2026-12-21')] };
    expect(countWorkouts(data, '2026-12-14', '2026-12-20')).toBe(0);
  });
});
