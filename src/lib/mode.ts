/** The two tabs on the home screen: calorie tracking (food and body weight) and training (workouts). */
export type Mode = 'train' | 'calories';

export function isMode(value: unknown): value is Mode {
  return value === 'train' || value === 'calories';
}

export const MODE_LABEL: Record<Mode, string> = { train: 'Training', calories: 'Calories' };
