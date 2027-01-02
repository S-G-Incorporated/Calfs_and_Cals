import { backupFileName, createBackup, parseBackup } from '../backup';
import { type Data, normalize } from '../store';

const NOW = new Date(2027, 0, 2, 12).getTime();

const full: Data = {
  profile: {
    heightCm: 180,
    sex: 'male',
    birthDate: '1999-05-04',
    activity: 'moderate',
    targetDate: '2027-06-01',
    startPage: 'train',
  },
  foods: [
    { id: 'f1', date: '2027-01-01', name: 'Rugbrød', kcal: 200, at: 1 },
    { id: 'f2', date: '2027-01-01', name: 'Skyr', kcal: 120.5, at: 2, grams: 200, protein: 22, fat: 0, carbs: 8 },
  ],
  workouts: [
    { id: 'w1', date: '2027-01-01', at: 3, kind: 'strength', exercise: 'Squat', reps: 5, kg: 100, sessionId: 's1' },
    { id: 'w2', date: '2027-01-01', at: 4, kind: 'cardio', activity: 'Run', minutes: null, km: 5 },
  ],
  routines: [
    {
      id: 'r1',
      name: 'Legs',
      updatedAt: 5,
      exercises: [
        { id: 'e1', kind: 'strength', exercise: 'Squat', sets: 3, reps: null, kg: 100 },
        { id: 'e2', kind: 'cardio', activity: 'Run', km: null, minutes: 20 },
      ],
    },
  ],
  sessions: [
    { id: 's1', date: '2027-01-01', routineId: 'r1', routineName: 'Legs', finishedAt: 6, seconds: 1800 },
  ],
  savedFoods: [
    { id: 'p1', name: 'Oats', category: null, barcode: '123', at: 7, kcal: 380, protein: 12, fat: null, carbs: 60 },
  ],
  customCategories: ['Breakfast'],
  customExercises: ['Sled push'],
  exerciseTargets: { Squat: 140 },
  weights: { '2027-01-01': 82.4 },
  goals: { dailyCalories: 2400, weeklyWorkouts: 3, targetWeight: 78 },
};

/** A backup file whose data has some parts swapped out. */
const fileWith = (patch: object) => createBackup({ ...full, ...patch } as Data, NOW);

describe('backup', () => {
  it('names the file after the day it was saved', () => {
    expect(backupFileName(NOW)).toBe('calfs-and-cals-2027-01-02.json');
  });

  it('restores exactly what was saved', () => {
    expect(parseBackup(createBackup(full, NOW))).toEqual({ ok: true, exportedAt: NOW, data: full });
    const empty = normalize({});
    expect(parseBackup(createBackup(empty, NOW))).toEqual({ ok: true, exportedAt: NOW, data: empty });
  });

  it('accepts a byte order mark in front of the text', () => {
    expect(parseBackup('\uFEFF' + createBackup(full, NOW)).ok).toBe(true);
  });

  it('upgrades data from an older version of the app', () => {
    const old = fileWith({
      workouts: [{ id: 'w', date: '2026-01-01', type: 'Run', minutes: 30, at: 1 }],
      routines: undefined,
    });
    expect(parseBackup(old)).toMatchObject({
      ok: true,
      data: { workouts: [{ kind: 'cardio', activity: 'Run', minutes: 30, km: null }], routines: [] },
    });
  });

  it('rejects files that are not a backup', () => {
    const cutOff = createBackup(full, NOW).slice(0, -20);
    for (const text of ['', 'hello', 'null', '[]', '{}', '{"foods":[]}', cutOff]) {
      expect(parseBackup(text)).toEqual({ ok: false, reason: 'invalid' });
    }
  });

  it('asks for an update when the file is from a newer version', () => {
    const newer = JSON.stringify({ app: 'calfs-and-cals', version: 2, exportedAt: NOW, data: {} });
    expect(parseBackup(newer)).toEqual({ ok: false, reason: 'newer' });
  });

  it.each([
    ['foods that are not a list', { foods: {} }],
    ['an empty food entry', { foods: [null] }],
    ['calories stored as text', { foods: [{ ...full.foods[0], kcal: '200' }] }],
    ['an invalid day', { foods: [{ ...full.foods[0], date: 'yesterday' }] }],
    ['an unknown kind of workout', { workouts: [{ ...full.workouts[0], kind: 'yoga' }] }],
    ['a routine without exercises', { routines: [{ id: 'r', name: 'Legs', updatedAt: 1 }] }],
    ['a weight on an invalid day', { weights: { monday: 80 } }],
    ['a weight stored as text', { weights: { '2027-01-01': '80' } }],
    ['an unknown activity level', { profile: { ...full.profile, activity: 'extreme' } }],
  ])('rejects %s', (_name, patch) => {
    expect(parseBackup(fileWith(patch))).toEqual({ ok: false, reason: 'invalid' });
  });
});
