import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useActiveWorkout } from '@/lib/active-workout';
import { confirm } from '@/lib/confirm';
import { addDays, type DateKey, formatRelative, useToday, weekStart } from '@/lib/dates';
import { type Routine, type Session, useStore } from '@/lib/store';
import { useTheme } from '@/lib/theme';
import { countWorkouts, routineItemName } from '@/lib/workouts';

import { BigStat, Disclosure, Heading, Muted, NumberField, ProgressBar, Section, TextButton } from './ui';

/** The training tab: this week against the goal, and the user's routines, newest first. */
export function TrainingView() {
  const today = useToday();
  const { data, setGoals } = useStore();
  const routines = [...data.routines].sort((a, b) => b.updatedAt - a.updatedAt);

  const monday = weekStart(today);
  const done = countWorkouts(data, monday, addDays(monday, 6));
  const goal = data.goals.weeklyWorkouts;

  return (
    <>
      <Section>
        <BigStat
          value={String(done)}
          unit={goal !== null ? `/ ${goal} workouts this week` : `${done === 1 ? 'workout' : 'workouts'} this week`}
          status={goal === null ? undefined : done >= goal ? 'Goal reached' : `${goal - done} to go`}
        />
        {goal !== null ? <ProgressBar fraction={done / goal} /> : null}
      </Section>
      <Disclosure title="Weekly goal" value={goal !== null ? `${goal} ${goal === 1 ? 'workout' : 'workouts'}` : 'Not set'}>
        <NumberField
          label="Workouts per week"
          value={goal}
          onChange={(v) => setGoals({ weeklyWorkouts: v === null ? null : Math.round(v) })}
        />
      </Disclosure>

      <Heading
        title="Routines"
        right={<TextButton label="New" icon="add" onPress={() => router.push('/routine/new')} />}
      />
      {routines.length === 0 ? (
        <Section>
          <Muted>No routines yet</Muted>
        </Section>
      ) : null}
      {routines.map((r) => (
        <RoutineRow
          key={r.id}
          routine={r}
          today={today}
          lastSession={data.sessions.findLast((s) => s.routineId === r.id)}
        />
      ))}
    </>
  );
}

/** "today", "yesterday" or "Mon 3 Nov". */
function dayLabel(date: DateKey, today: DateKey): string {
  const when = formatRelative(date, today);
  return when === 'Today' || when === 'Yesterday' ? when.toLowerCase() : when;
}

function RoutineRow({
  routine,
  today,
  lastSession,
}: {
  routine: Routine;
  today: DateKey;
  lastSession: Session | undefined;
}) {
  const t = useTheme();
  const { workout, start } = useActiveWorkout();
  const inProgress = workout?.routineId === routine.id;
  const count = routine.exercises.length;

  const open = () => router.push({ pathname: '/workout/[id]', params: { id: routine.id } });
  const onStart = () => {
    if (!workout || inProgress) {
      if (!workout) start(routine);
      open();
      return;
    }
    confirm(
      'Start a new workout?',
      `"${workout.routineName}" is still in progress and will be discarded.`,
      'Discard and start',
      () => {
        start(routine);
        open();
      },
    );
  };
  const names = routine.exercises.map(routineItemName).join(', ');

  return (
    <View style={[styles.row, { borderColor: t.border }]}>
      <View style={styles.text}>
        <Text style={[styles.name, { color: t.text }]} numberOfLines={1}>
          {routine.name}
        </Text>
        <Muted>
          {lastSession
            ? `Last done ${dayLabel(lastSession.date, today)}`
            : `${count} ${count === 1 ? 'exercise' : 'exercises'}`}
        </Muted>
        {names ? (
          <Text style={[styles.names, { color: t.textSecondary }]} numberOfLines={1}>
            {names}
          </Text>
        ) : null}
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Edit ${routine.name}`}
        onPress={() => router.push({ pathname: '/routine/[id]', params: { id: routine.id } })}
        style={({ pressed }) => [styles.edit, { opacity: pressed ? 0.6 : 1 }]}>
        <Ionicons name="create-outline" size={22} color={t.textSecondary} />
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${inProgress ? 'Resume' : 'Start'} ${routine.name}`}
        onPress={onStart}
        style={({ pressed }) => [styles.start, { backgroundColor: t.primary, opacity: pressed ? 0.7 : 1 }]}>
        <Text style={[styles.startLabel, { color: t.onPrimary }]}>{inProgress ? 'Resume' : 'Start'}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  text: { flex: 1, gap: 2 },
  name: { fontSize: 16, fontWeight: '600' },
  names: { fontSize: 14 },
  edit: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  start: { height: 44, paddingHorizontal: 16, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  startLabel: { fontSize: 15, fontWeight: '600' },
});
