import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { addDays, type DateKey, weekStart } from '@/lib/dates';
import { parseNumber, useStore } from '@/lib/store';
import { useTheme } from '@/lib/theme';
import {
  bestSet,
  CARDIO_ACTIVITIES,
  countWorkouts,
  describeCardio,
  describeDay,
  describeSet,
  EXERCISES,
  formatDuration,
  isStrength,
} from '@/lib/workouts';

import { Dropdown } from './dropdown';
import { BigStat, Button, Chip, Entry, Field, Muted, ProgressBar, Section } from './ui';

/** Training for a single day: log strength sets and cardio, and see the day's entries. */
export function WorkoutDayView({ date }: { date: DateKey }) {
  const t = useTheme();
  const { data, addSet, addCardio, removeWorkout, addExercise, removeExercise, setExerciseTarget } =
    useStore();

  const workouts = data.workouts.filter((w) => w.date === date);
  const sessions = data.sessions.filter((s) => s.date === date);

  const monday = weekStart(date);
  const sunday = addDays(monday, 6);
  const weekCount = countWorkouts(data, monday, sunday);
  const goal = data.goals.weeklyWorkouts;
  const goalReached = goal !== null && weekCount >= goal;

  // Strength: the last exercise logged is preselected so a session continues with one tap less.
  const lastSet = [...data.workouts].reverse().find(isStrength);
  const [exercise, setExercise] = useState<string | null>(lastSet?.exercise ?? null);
  const [repsText, setRepsText] = useState('');
  const [kgText, setKgText] = useState('');
  const [targetText, setTargetText] = useState(() => {
    const stored = lastSet ? data.exerciseTargets[lastSet.exercise] : undefined;
    return stored === undefined ? '' : String(stored);
  });

  const exercises = [
    ...EXERCISES.map((label) => ({ label })),
    ...[...data.customExercises].sort().map((label) => ({ label, custom: true })),
  ];
  const reps = parseNumber(repsText);
  const kg = parseNumber(kgText);
  const target = exercise === null ? null : (data.exerciseTargets[exercise] ?? null);
  const best = exercise === null ? null : bestSet(data.workouts, exercise);
  const submitSet = () => {
    if (exercise === null || reps === null || kg === null) return;
    addSet(date, exercise, Math.round(reps), kg);
    // Reps and weight stay filled so the next set of the same exercise is one tap away.
  };

  // The target field shows the stored value for whichever exercise is selected.
  const selectExercise = (name: string | null) => {
    setExercise(name);
    const stored = name === null ? undefined : data.exerciseTargets[name];
    setTargetText(stored === undefined ? '' : String(stored));
  };
  const changeTarget = (text: string) => {
    setTargetText(text);
    if (exercise !== null) setExerciseTarget(exercise, parseNumber(text));
  };

  // Cardio.
  const [activity, setActivity] = useState(CARDIO_ACTIVITIES[0]);
  const [kmText, setKmText] = useState('');
  const [minutesText, setMinutesText] = useState('');
  const km = parseNumber(kmText);
  const minutes = parseNumber(minutesText);
  const submitCardio = () => {
    if (km === null && minutes === null) return;
    addCardio(date, activity, minutes === null ? null : Math.round(minutes), km);
    setKmText('');
    setMinutesText('');
  };

  const daySummary = describeDay(workouts);

  return (
    <>
        <Section>
          <BigStat
            value={String(weekCount)}
            unit={goal !== null ? `/ ${goal} workouts this week` : `${weekCount === 1 ? 'workout' : 'workouts'} this week`}
            status={goal === null ? undefined : goalReached ? 'Goal reached' : `${goal - weekCount} to go`}
          />
          {goal !== null ? <ProgressBar fraction={weekCount / goal} /> : null}
          <Muted>{daySummary ?? 'Nothing logged this day'}</Muted>
        </Section>

        {sessions.length > 0 ? (
          <Section title="Workouts">
            {sessions.map((s) => (
              <View key={s.id} style={styles.sessionRow}>
                <Text style={[styles.sessionName, { color: t.text }]} numberOfLines={1}>
                  {s.routineName}
                </Text>
                <Text style={[styles.sessionTime, { color: t.textSecondary }]}>
                  {formatDuration(s.seconds)}
                </Text>
              </View>
            ))}
          </Section>
        ) : null}

        <Section title="Strength">
          <Dropdown
            value={exercise}
            options={exercises}
            placeholder="Choose an exercise"
            accessibilityLabel="Exercise"
            addPlaceholder="Exercise name"
            onSelect={selectExercise}
            onAdd={addExercise}
            onRemove={(name) => {
              removeExercise(name);
              if (exercise === name) selectExercise(null);
            }}
          />
          <View style={styles.row}>
            <Field
              flex={1}
              value={repsText}
              onChangeText={setRepsText}
              placeholder="reps"
              keyboardType="number-pad"
              returnKeyType="done"
              accessibilityLabel="Repetitions"
            />
            <Field
              flex={1}
              value={kgText}
              onChangeText={setKgText}
              placeholder="kg"
              keyboardType="decimal-pad"
              returnKeyType="done"
              accessibilityLabel="Weight in kilograms"
            />
            <Button
              label="Add set"
              disabled={exercise === null || reps === null || kg === null}
              onPress={submitSet}
            />
          </View>
          {exercise !== null ? (
            <>
              <View style={styles.targetRow}>
                <Text style={[styles.targetLabel, { color: t.textSecondary }]}>Target</Text>
                <Field
                  flex={1}
                  value={targetText}
                  onChangeText={changeTarget}
                  placeholder="No target"
                  keyboardType="decimal-pad"
                  returnKeyType="done"
                  accessibilityLabel={`Target weight for ${exercise}`}
                />
                <Text style={[styles.targetLabel, { color: t.textSecondary }]}>kg</Text>
              </View>
              {best ? (
                <>
                  {target !== null ? (
                    <ProgressBar fraction={best.kg / target} />
                  ) : null}
                  <Muted>
                    Best so far: {describeSet(best)}
                    {target !== null
                      ? best.kg >= target
                        ? '  ·  Target reached'
                        : `  ·  ${Math.round((target - best.kg) * 10) / 10} kg to target`
                      : ''}
                  </Muted>
                </>
              ) : (
                <Muted>No sets logged yet</Muted>
              )}
            </>
          ) : null}
        </Section>

        <Section title="Cardio">
          <View style={styles.chips}>
            {CARDIO_ACTIVITIES.map((a) => (
              <Chip
                key={a}
                label={a}
                selected={a === activity}
                onPress={() => setActivity(a)}
              />
            ))}
          </View>
          <View style={styles.row}>
            <Field
              flex={1}
              value={kmText}
              onChangeText={setKmText}
              placeholder="km"
              keyboardType="decimal-pad"
              returnKeyType="done"
              accessibilityLabel="Distance in kilometres"
            />
            <Field
              flex={1}
              value={minutesText}
              onChangeText={setMinutesText}
              placeholder="min"
              keyboardType="number-pad"
              returnKeyType="done"
              accessibilityLabel="Time in minutes"
            />
            <Button
              label="Add"
              disabled={km === null && minutes === null}
              onPress={submitCardio}
            />
          </View>
        </Section>

        {workouts.length > 0 ? (
          <Section title="Logged">
            {[...workouts].reverse().map((w) =>
              w.kind === 'strength' ? (
                <Entry
                  key={w.id}
                  label={w.exercise}
                  value={describeSet(w)}
                  onRemove={() => removeWorkout(w.id)}
                />
              ) : (
                <Entry
                  key={w.id}
                  label={w.activity}
                  value={describeCardio(w)}
                  onRemove={() => removeWorkout(w.id)}
                />
              ),
            )}
          </Section>
        ) : null}
      </>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 8 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  targetRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  targetLabel: { fontSize: 15 },
  sessionRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  sessionName: { flex: 1, fontSize: 16 },
  sessionTime: { fontSize: 15, fontVariant: ['tabular-nums'] },
});
