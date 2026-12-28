import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { addDays, formatShort, lastDays, useToday, weekStart } from '@/lib/dates';
import { useStore } from '@/lib/store';
import { useTheme } from '@/lib/theme';
import { countWorkouts } from '@/lib/workouts';

import { BarChart, LineChart } from './charts';
import { Muted, TextButton } from './ui';

/** Weeks shown in the training chart; every week is listed on request below it. */
const CHART_WEEKS = 8;
/** Days shown in the calorie and weight charts; any day can be picked in the calendar. */
const CHART_DAYS = 30;

/** Workouts per week, with every week since the first one on request. */
export function WeeksChart() {
  const today = useToday();
  const { data } = useStore();
  const [showAll, setShowAll] = useState(false);

  const thisMonday = weekStart(today);
  const weeks = Array.from({ length: CHART_WEEKS }, (_, i) => {
    const monday = addDays(thisMonday, -7 * (CHART_WEEKS - 1 - i));
    const sunday = addDays(monday, 6);
    return { label: formatShort(monday), value: countWorkouts(data, monday, sunday) };
  });
  const goal = data.goals.weeklyWorkouts;
  const weeksOnGoal = goal !== null ? weeks.filter((w) => w.value >= goal).length : null;

  return (
    <>
      <BarChart data={weeks} goal={goal} integer />
      {goal !== null ? (
        <GoalLegend text={`Goal ${goal} · reached in ${weeksOnGoal} of ${weeks.length} weeks`} />
      ) : null}
      <TextButton
        label={showAll ? 'Hide weeks' : 'See every week'}
        icon={showAll ? 'chevron-up' : 'list'}
        onPress={() => setShowAll((v) => !v)}
      />
      {showAll ? <AllWeeks goal={goal} /> : null}
    </>
  );
}

/** Every week from the first logged workout until now, newest first, with its workouts. */
function AllWeeks({ goal }: { goal: number | null }) {
  const t = useTheme();
  const today = useToday();
  const { data } = useStore();

  const thisMonday = weekStart(today);
  const first = data.workouts.reduce<string | null>((min, w) => (min === null || w.date < min ? w.date : min), null);
  if (first === null) return <Muted>No workouts logged yet.</Muted>;

  const weeks: { monday: string; count: number }[] = [];
  for (let monday = thisMonday; monday >= weekStart(first); monday = addDays(monday, -7)) {
    const sunday = addDays(monday, 6);
    weeks.push({ monday, count: countWorkouts(data, monday, sunday) });
  }

  return (
    <View>
      {weeks.map((w, i) => {
        const reached = goal !== null && w.count >= goal;
        return (
          <View
            key={w.monday}
            style={[styles.weekRow, i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderColor: t.border }]}>
            <View style={styles.weekText}>
              <Text style={[styles.weekLabel, { color: t.text }]}>
                {w.monday === thisMonday ? 'This week' : `Week of ${formatShort(w.monday)}`}
              </Text>
              <Muted>
                {formatShort(w.monday)} – {formatShort(addDays(w.monday, 6))}
              </Muted>
            </View>
            <Text style={[styles.CHART_WEEKS, { color: w.count > 0 ? t.text : t.textSecondary }]}>
              {w.count}
            </Text>
            {goal !== null ? (
              <Ionicons
                name={reached ? 'checkmark-circle' : 'ellipse-outline'}
                size={20}
                color={reached ? t.accent : t.textSecondary}
                accessibilityLabel={reached ? 'Goal reached' : 'Goal not reached'}
              />
            ) : null}
          </View>
        );
      })}
    </View>
  );
}

/** Calories per day, with days over the max in red. */
export function CaloriesChart() {
  const today = useToday();
  const { data } = useStore();

  const days = lastDays(today, CHART_DAYS);
  const kcalByDay = new Map<string, number>();
  for (const f of data.foods) kcalByDay.set(f.date, (kcalByDay.get(f.date) ?? 0) + f.kcal);
  const calories = days.map((d) => ({ label: formatShort(d), value: kcalByDay.get(d) ?? 0 }));
  const loggedDays = calories.filter((c) => c.value > 0);
  const average = loggedDays.length
    ? Math.round(loggedDays.reduce((s, c) => s + c.value, 0) / loggedDays.length)
    : null;
  const goal = data.goals.dailyCalories;
  const daysWithinGoal = goal !== null ? loggedDays.filter((c) => c.value <= goal).length : null;

  return (
    <>
      {average !== null ? (
        <>
          <Muted>
            {average.toLocaleString()} kcal on average
            {daysWithinGoal !== null ? ` · within max on ${daysWithinGoal} of ${loggedDays.length} days` : ''}
          </Muted>
          <BarChart data={calories} goal={goal} overIsBad />
          {goal !== null ? <GoalLegend text={`Max ${goal.toLocaleString()} kcal`} /> : null}
        </>
      ) : (
        <Muted>Nothing logged in the last {CHART_DAYS} days</Muted>
      )}
    </>
  );
}

/** Body weight over time. */
export function WeightChart() {
  const today = useToday();
  const { data } = useStore();

  const days = lastDays(today, CHART_DAYS);
  const weights = days.map((d) => ({ label: formatShort(d), value: data.weights[d] ?? null }));
  const recorded = weights.flatMap((w) => (w.value === null ? [] : [w.value]));
  const change = recorded.length > 1 ? recorded[recorded.length - 1] - recorded[0] : null;
  const target = data.goals.targetWeight;

  return (
    <>
      {recorded.length > 0 ? (
        <>
          {change !== null ? (
            <Muted>
              {change > 0 ? '+' : ''}
              {change.toFixed(1)} kg in the last {CHART_DAYS} days
            </Muted>
          ) : null}
          <LineChart data={weights} goal={target} />
          {target !== null ? <GoalLegend text={`Target ${target} kg`} /> : null}
        </>
      ) : (
        <Muted>No weight logged in the last {CHART_DAYS} days</Muted>
      )}
    </>
  );
}

function GoalLegend({ text }: { text: string }) {
  const t = useTheme();
  return (
    <View style={styles.legend}>
      <View style={[styles.dash, { borderColor: t.text }]} />
      <Muted>{text}</Muted>
    </View>
  );
}

const styles = StyleSheet.create({
  legend: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dash: { width: 18, borderTopWidth: 2, borderStyle: 'dashed' },
  weekRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10 },
  weekText: { flex: 1, gap: 2 },
  weekLabel: { fontSize: 15, fontWeight: '600' },
  CHART_WEEKS: { fontSize: 15, fontWeight: '700', fontVariant: ['tabular-nums'] },
});
