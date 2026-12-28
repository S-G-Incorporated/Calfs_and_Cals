import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { type DateKey, formatRelative, useToday } from '@/lib/dates';
import { sumKcal, useStore } from '@/lib/store';
import { useTheme } from '@/lib/theme';

import { Calendar } from './calendar';
import { LabelRow, Muted, Row } from './ui';

/**
 * A month calendar of the days logged so far. Days with food or weight get a dot (red when over
 * the calorie goal). Picking a day shows what was logged, and a past day can be opened to edit it.
 */
export function CalorieLog() {
  const t = useTheme();
  const today = useToday();
  const { data } = useStore();
  const [selected, setSelected] = useState<DateKey>(today);

  const goal = data.goals.dailyCalories;
  const kcalByDay = new Map<DateKey, number>();
  for (const f of data.foods) kcalByDay.set(f.date, (kcalByDay.get(f.date) ?? 0) + f.kcal);

  const marks = new Map<DateKey, string>();
  for (const date of Object.keys(data.weights)) marks.set(date, t.textSecondary);
  for (const [date, kcal] of kcalByDay) marks.set(date, goal !== null && kcal > goal ? t.bad : t.accent);

  const foods = data.foods.filter((f) => f.date === selected);
  const weight = data.weights[selected] ?? null;
  const label = formatRelative(selected, today);
  const summary =
    [
      foods.length > 0 ? `${sumKcal(foods).toLocaleString()} kcal` : null,
      weight !== null ? `${weight} kg` : null,
    ]
      .filter(Boolean)
      .join(' · ') || 'Nothing logged';

  return (
    <>
      <Calendar value={selected} max={today} marks={marks} onChange={setSelected} />
      <View style={styles.legend}>
        <Dot color={t.accent} text="Food" />
        {goal !== null ? <Dot color={t.bad} text="Over max" /> : null}
        <Dot color={t.textSecondary} text="Weight only" />
      </View>
      {selected === today ? (
        <LabelRow label={label}>
          <Muted>{summary}</Muted>
        </LabelRow>
      ) : (
        <Row
          title={label}
          value={summary}
          divider={false}
          onPress={() =>
            router.push({ pathname: '/day/[date]', params: { date: selected, mode: 'calories' } })
          }
        />
      )}
    </>
  );
}

function Dot({ color, text }: { color: string; text: string }) {
  return (
    <View style={styles.dotRow}>
      <View style={[styles.dot, { backgroundColor: color }]} />
      <Muted>{text}</Muted>
    </View>
  );
}

const styles = StyleSheet.create({
  legend: { flexDirection: 'row', flexWrap: 'wrap', gap: 16 },
  dotRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dot: { width: 8, height: 8, borderRadius: 4 },
});
