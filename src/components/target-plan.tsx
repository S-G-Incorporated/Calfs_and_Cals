import { StyleSheet, Text, View } from 'react-native';

import { type CaloriePlan, minimumCalories } from '@/lib/body';
import { addDays, type DateKey, formatDate, monthStart, useToday } from '@/lib/dates';
import { useStore } from '@/lib/store';
import { describeDaysLeft, listWords, targetProgress, targetStatus } from '@/lib/target';
import { useTheme } from '@/lib/theme';

import { Calendar } from './calendar';
import { BigStat, Button, Disclosure, Muted, NumberField, ProgressBar, TextButton } from './ui';

/** Target weight, the date to reach it by, and the daily calorie budget that implies. */
export function TargetPlan() {
  const t = useTheme();
  const today = useToday();
  const { data, setProfile, setGoals } = useStore();
  const { targetDate } = data.profile;
  const status = targetStatus(data, today);
  const { kgToChange, weight, target, plan, daysLeft, missing } = status;

  const setDate = (date: DateKey | null) => setProfile({ targetDate: date });

  return (
    <>
      <NumberField
        label="Target"
        value={target}
        unit="kg"
        decimal
        accessibilityLabel="Target weight in kilograms"
        onChange={(v) => setGoals({ targetWeight: v })}
      />
      {kgToChange !== null ? (
        <>
          <ProgressBar fraction={targetProgress(data, today)} />
          <Muted>
            {Math.abs(kgToChange) < 0.05
              ? `Now ${weight} kg · reached`
              : `Now ${weight} kg · ${Math.abs(kgToChange).toFixed(1)} kg to ${kgToChange > 0 ? 'lose' : 'gain'}`}
          </Muted>
        </>
      ) : null}

      <Disclosure title="Date" value={targetDate !== null ? formatDate(targetDate) : 'Not set'}>
        <Calendar
          // Jump to the right month when the date is changed from outside the calendar.
          key={targetDate !== null ? monthStart(targetDate) : 'none'}
          value={targetDate}
          min={addDays(today, 1)}
          onChange={setDate}
        />
        {targetDate !== null ? (
          <TextButton label="Clear date" tone="muted" onPress={() => setDate(null)} />
        ) : null}
      </Disclosure>

      {plan !== null && data.profile.sex !== null ? (
        <CaloriePlanView
          plan={plan}
          minimum={minimumCalories(data.profile.sex)}
          daysLeft={daysLeft ?? 0}
          currentGoal={data.goals.dailyCalories}
          onUse={() => setGoals({ dailyCalories: plan.dailyCalories })}
          onUseDays={(days) => setDate(addDays(today, days))}
        />
      ) : daysLeft !== null && daysLeft <= 0 ? (
        <Text style={[styles.warning, { color: t.bad }]}>The target date has passed. Pick a new one.</Text>
      ) : missing.length > 0 ? (
        <Muted>For a calorie plan, add your {listWords(missing)}.</Muted>
      ) : null}
      {plan === null && status.maintenance !== null ? (
        <Muted>You use about {status.maintenance.toLocaleString()} kcal a day.</Muted>
      ) : null}
    </>
  );
}

function CaloriePlanView({
  plan,
  minimum,
  daysLeft,
  currentGoal,
  onUse,
  onUseDays,
}: {
  plan: CaloriePlan;
  minimum: number;
  daysLeft: number;
  currentGoal: number | null;
  onUse: () => void;
  onUseDays: (days: number) => void;
}) {
  const t = useTheme();
  const today = useToday();
  const atTarget = Math.abs(plan.kgToChange) < 0.05;
  const inUse = currentGoal === plan.dailyCalories;
  const { warning } = plan;

  return (
    <>
      <BigStat
        value={plan.dailyCalories.toLocaleString()}
        unit="kcal a day"
        status={atTarget ? 'Keeps your weight' : describeDaysLeft(daysLeft)}
      />
      {!atTarget ? (
        <Muted>
          {Math.abs(plan.dailyChange).toLocaleString()} {plan.kgToChange > 0 ? 'below' : 'above'} the{' '}
          {plan.maintenance.toLocaleString()} kcal you use · {Math.abs(plan.kgPerWeek).toFixed(2)} kg a week
        </Muted>
      ) : null}
      {!atTarget && warning ? (
        <>
          <Text style={[styles.warning, { color: t.bad }]}>
            {warning.reason === 'belowMinimum'
              ? `Below ${minimum.toLocaleString()} kcal a day is not advised without medical supervision.`
              : 'More than 1 kg a week is hard to keep up and not advised.'}
          </Text>
          <Button
            label={`Move date to ${formatDate(addDays(today, warning.suggestedDays))}`}
            variant="secondary"
            onPress={() => onUseDays(warning.suggestedDays)}
          />
        </>
      ) : null}
      {inUse ? (
        <Muted>This is your daily max.</Muted>
      ) : (
        <View>
          <Button
            label="Use as daily max"
            disabled={!atTarget && warning?.reason === 'belowMinimum'}
            onPress={onUse}
          />
        </View>
      )}
      <Muted style={styles.small}>Estimate: Mifflin-St Jeor, 7,700 kcal per kg. Not medical advice.</Muted>
    </>
  );
}

const styles = StyleSheet.create({
  warning: { fontSize: 14, lineHeight: 19, fontWeight: '500' },
  small: { fontSize: 12, lineHeight: 16 },
});
