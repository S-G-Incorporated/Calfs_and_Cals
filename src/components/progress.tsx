import { router } from 'expo-router';

import { useToday } from '@/lib/dates';
import { useStore } from '@/lib/store';

import { CalorieLog } from './calorie-log';
import { CaloriesChart, WeeksChart, WeightChart } from './progress-charts';
import { Disclosure, Heading, Row, Section } from './ui';
import { WeightInput } from './weight-input';
import { WorkoutLog } from './workout-log';

/** The progress tab: update and follow body weight, workouts per week, and earlier days. */
export function ProgressView() {
  const today = useToday();
  const { data } = useStore();
  const { targetWeight } = data.goals;

  return (
    <>
      <Section title="Weight">
        {/* Keyed by date so the input resets when the day rolls over. */}
        <WeightInput key={today} date={today} />
        <WeightChart />
      </Section>
      <Row
        title="Target weight"
        value={targetWeight !== null ? `${targetWeight} kg` : 'Not set'}
        onPress={() => router.push({ pathname: '/profile', params: { open: 'target' } })}
      />

      <Section title="Workouts per week">
        <WeeksChart />
      </Section>
      <Disclosure title="Workout history">
        <WorkoutLog />
      </Disclosure>

      <Heading title="Calories" />
      <Disclosure title="Per day">
        <CaloriesChart />
      </Disclosure>
      <Disclosure title="Calendar">
        <CalorieLog />
      </Disclosure>
    </>
  );
}
