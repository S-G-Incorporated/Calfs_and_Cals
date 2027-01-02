import { ACTIVITY_LEVELS } from './body';
import { isDateKey, toKey } from './dates';
import { isMode } from './mode';
import { type Data, normalize } from './store';

/** Marks a file as one of ours, so another JSON file is never mistaken for a backup. */
const APP = 'calfs-and-cals';
/** Raise this only when older versions of the app could no longer read the file correctly. */
const VERSION = 1;

export type Backup = { exportedAt: number; data: Data };
export type ParsedBackup = ({ ok: true } & Backup) | { ok: false; reason: 'invalid' | 'newer' };

/** "calfs-and-cals-2027-01-02.json" */
export function backupFileName(now: number): string {
  return `${APP}-${toKey(new Date(now))}.json`;
}

/** The text of a backup file holding everything in the store. */
export function createBackup(data: Data, now: number): string {
  return JSON.stringify({ app: APP, version: VERSION, exportedAt: now, data }, null, 2);
}

/**
 * Reads a backup file. Everything in it is checked before it is accepted, because restoring
 * replaces what is stored and the screens would crash on data of the wrong shape.
 */
export function parseBackup(text: string): ParsedBackup {
  try {
    // Some editors and file services put a byte order mark in front, which JSON.parse rejects.
    const file: unknown = JSON.parse(text.replace(/^\uFEFF/, ''));
    if (!isObject(file) || file.app !== APP || !isNumber(file.version)) return INVALID;
    if (file.version > VERSION) return { ok: false, reason: 'newer' };
    if (!isNumber(file.exportedAt) || !isObject(file.data)) return INVALID;
    // Backups from older versions of the app are upgraded the same way as data on the phone.
    const data = normalize(file.data as Partial<Data>);
    return isData(data) ? { ok: true, exportedAt: file.exportedAt, data } : INVALID;
  } catch {
    // Not JSON, or too malformed to upgrade.
    return INVALID;
  }
}

const INVALID: ParsedBackup = { ok: false, reason: 'invalid' };

type Check = (value: unknown) => boolean;

const isObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);
const isNumber = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const isString: Check = (v) => typeof v === 'string';
const isDay: Check = (v) => isDateKey(v);
/** Also accepts a missing value. */
const optional =
  (check: Check): Check =>
  (v) =>
    v === null || v === undefined || check(v);
const listOf =
  (check: Check): Check =>
  (v) =>
    Array.isArray(v) && v.every(check);
const shape =
  (fields: Record<string, Check>): Check =>
  (v) =>
    isObject(v) && Object.entries(fields).every(([key, check]) => check(v[key]));
const numbersBy =
  (key: Check): Check =>
  (v) =>
    isObject(v) && Object.entries(v).every(([k, n]) => key(k) && isNumber(n));
/** Picks the check by the entry's `kind`. */
const byKind =
  (strength: Check, cardio: Check): Check =>
  (v) =>
    isObject(v) && (v.kind === 'strength' ? strength(v) : v.kind === 'cardio' && cardio(v));

const maybeNumber = optional(isNumber);
const macros = { protein: maybeNumber, fat: maybeNumber, carbs: maybeNumber };
const logged = { id: isString, date: isDay, at: isNumber, sessionId: optional(isString) };

const isData = shape({
  profile: shape({
    heightCm: maybeNumber,
    sex: optional((v) => v === 'male' || v === 'female'),
    birthDate: optional(isDay),
    activity: optional((v) => ACTIVITY_LEVELS.some((a) => a.value === v)),
    targetDate: optional(isDay),
    startPage: optional(isMode),
  }),
  foods: listOf(
    shape({ id: isString, date: isDay, at: isNumber, name: isString, kcal: isNumber, grams: maybeNumber, ...macros }),
  ),
  workouts: listOf(
    byKind(
      shape({ ...logged, exercise: isString, reps: isNumber, kg: isNumber }),
      shape({ ...logged, activity: isString, minutes: maybeNumber, km: maybeNumber }),
    ),
  ),
  routines: listOf(
    shape({
      id: isString,
      name: isString,
      updatedAt: isNumber,
      exercises: listOf(
        byKind(
          shape({ id: isString, exercise: isString, sets: maybeNumber, reps: maybeNumber, kg: maybeNumber }),
          shape({ id: isString, activity: isString, km: maybeNumber, minutes: maybeNumber }),
        ),
      ),
    }),
  ),
  sessions: listOf(
    shape({
      id: isString,
      date: isDay,
      routineId: isString,
      routineName: isString,
      finishedAt: isNumber,
      seconds: isNumber,
    }),
  ),
  savedFoods: listOf(
    shape({
      id: isString,
      name: isString,
      category: optional(isString),
      barcode: optional(isString),
      at: isNumber,
      kcal: isNumber,
      ...macros,
    }),
  ),
  customCategories: listOf(isString),
  customExercises: listOf(isString),
  exerciseTargets: numbersBy(isString),
  weights: numbersBy(isDay),
  goals: shape({ dailyCalories: maybeNumber, weeklyWorkouts: maybeNumber, targetWeight: maybeNumber }),
});
