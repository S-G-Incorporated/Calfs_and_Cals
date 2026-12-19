import { router } from 'expo-router';

import { type DateKey, useToday } from '@/lib/dates';
import { sumKcal, sumMacros, useStore } from '@/lib/store';

import { FoodEntry } from './food-entry';
import { ManualFood } from './manual-food';
import { SavedFoods } from './saved-foods';
import { BigStat, Button, Disclosure, Muted, NumberField, ProgressBar, Section } from './ui';
import { WeightInput } from './weight-input';

/**
 * Calorie tracking for a single day: a summary, the day's entries, and three ways to add food (scan,
 * manual, saved), all in view. Today also has the daily goal; past days have their weight, which for
 * today lives in Progress.
 */
export function CalorieDayView({ date }: { date: DateKey }) {
  const today = useToday();
  const { data, setGoals } = useStore();

  const foods = data.foods.filter((f) => f.date === date);
  const eaten = sumKcal(foods);
  const macros = sumMacros(foods);
  const goal = data.goals.dailyCalories;
  const over = goal !== null && eaten > goal;

  return (
    <>
      <Section>
        <BigStat
          value={eaten.toLocaleString()}
          unit={goal !== null ? `/ ${goal.toLocaleString()} kcal` : 'kcal'}
          status={
            goal === null
              ? undefined
              : over
                ? `${(eaten - goal).toLocaleString()} over`
                : `${(goal - eaten).toLocaleString()} left`
          }
          bad={over}
        />
        {goal !== null ? <ProgressBar fraction={eaten / goal} over={over} /> : null}
        {macros ? (
          <Muted>
            Protein {macros.protein} g  ·  Fat {macros.fat} g  ·  Carbs {macros.carbs} g
          </Muted>
        ) : null}
      </Section>
      {date === today ? (
        <Disclosure title="Daily max" value={goal !== null ? `${goal.toLocaleString()} kcal` : 'Not set'}>
          <NumberField
            label="Calories per day"
            value={goal}
            unit="kcal"
            placeholder="No goal"
            onChange={(v) => setGoals({ dailyCalories: v === null ? null : Math.round(v) })}
          />
        </Disclosure>
      ) : null}

      <Section title="Logged">
        {foods.length > 0 ? (
          [...foods].reverse().map((f) => <FoodEntry key={f.id} food={f} />)
        ) : (
          <Muted>Nothing logged yet</Muted>
        )}
      </Section>

      <Section title="Add food">
        <Button
          label="Scan barcode"
          icon="barcode-outline"
          onPress={() => router.push({ pathname: '/scan', params: { date } })}
        />
      </Section>
      <Section title="Enter manually">
        <ManualFood date={date} />
      </Section>
      <Section title="Saved foods">
        <SavedFoods date={date} />
      </Section>

      {date !== today ? (
        <Section title="Weight">
          <WeightInput date={date} />
        </Section>
      ) : null}
    </>
  );
}
