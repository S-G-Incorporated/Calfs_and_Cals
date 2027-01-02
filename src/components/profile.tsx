import { StyleSheet, View } from 'react-native';

import { ACTIVITY_LEVELS, bmi, bmiCategory, healthyWeightRange } from '@/lib/body';
import { confirm } from '@/lib/confirm';
import { formatRelative, useToday } from '@/lib/dates';
import { MODE_LABEL, type Mode } from '@/lib/mode';
import { useStore } from '@/lib/store';
import { targetStatus } from '@/lib/target';

import { BackupControls } from './backup';
import { BirthDateField } from './birth-date-field';
import { DataSources } from './data-sources';
import { Disclaimer } from './disclaimer';
import { DonateRow } from './donate';
import { TargetPlan } from './target-plan';
import { BigStat, Chip, Disclosure, Muted, NumberField, Screen, Section, Segmented, TextButton } from './ui';

const START_TABS: { value: Mode; label: string }[] = [
  { value: 'calories', label: MODE_LABEL.calories },
  { value: 'train', label: MODE_LABEL.train },
];

/** Target weight plan, body details, BMI, the launch preference, backups, and deleting all data. */
export function ProfileScreen() {
  const today = useToday();
  const { data, resetCount, setProfile, setWeight, clearAll } = useStore();

  const { heightCm: height, sex, birthDate, activity } = data.profile;
  const { weight, target } = targetStatus(data, today);

  // The date the shown weight was logged, when it is not from today.
  const weightDate = Object.keys(data.weights)
    .filter((d) => d <= today)
    .sort()
    .pop();

  const current = height !== null && weight !== null ? bmi(weight, height) : null;
  const atTarget = height !== null && target !== null ? bmi(target, height) : null;
  const range = height !== null ? healthyWeightRange(height) : null;
  const activityLevel = ACTIVITY_LEVELS.find((a) => a.value === activity);

  return (
    <Screen key={resetCount}>
      <Section title="Target weight">
        <TargetPlan />
      </Section>

      <Section title="Body">
        <NumberField
          label="Weight today"
          value={weight}
          unit="kg"
          decimal
          accessibilityLabel="Current weight in kilograms"
          onChange={(v) => setWeight(today, v)}
        />
        {weightDate !== undefined && weightDate !== today ? (
          <Muted>From {formatRelative(weightDate, today)}</Muted>
        ) : null}
        <NumberField
          label="Height"
          value={height}
          unit="cm"
          onChange={(v) => setProfile({ heightCm: v === null ? null : Math.round(v) })}
        />
        <BirthDateField value={birthDate} onChange={(date) => setProfile({ birthDate: date })} />
        <Segmented
          options={[
            { value: 'male', label: 'Male' },
            { value: 'female', label: 'Female' },
          ]}
          value={sex}
          onChange={(value) => setProfile({ sex: value })}
        />
      </Section>

      <Section title="Activity level">
        <View style={styles.chips}>
          {ACTIVITY_LEVELS.map((level) => (
            <Chip
              key={level.value}
              label={level.label}
              selected={activity === level.value}
              onPress={() => setProfile({ activity: level.value })}
            />
          ))}
        </View>
        {activityLevel ? <Muted>{activityLevel.hint}</Muted> : null}
      </Section>

      <Section title="BMI">
        {current !== null ? (
          <>
            <BigStat value={current.toFixed(1)} unit="" status={bmiCategory(current)} />
            {range ? (
              <Muted>
                Healthy for your height: {range.min}–{range.max} kg
              </Muted>
            ) : null}
            {atTarget !== null ? (
              <Muted>
                At your target: {atTarget.toFixed(1)} ({bmiCategory(atTarget).toLowerCase()})
              </Muted>
            ) : null}
            <Muted>BMI does not account for muscle mass or build.</Muted>
          </>
        ) : (
          <Muted>Needs height and weight</Muted>
        )}
      </Section>

      <Section title="Open app on">
        <Segmented
          options={START_TABS}
          value={data.profile.startPage ?? 'calories'}
          onChange={(value) => setProfile({ startPage: value })}
        />
      </Section>

      <Section title="Backup">
        <BackupControls />
      </Section>

      <DonateRow />

      <Disclosure title="About and food data">
        <Disclaimer />
        <DataSources />
        <Muted>Everything is stored on this phone only. There is no account and no automatic
          backup.</Muted>
      </Disclosure>

      <View style={styles.delete}>
        <TextButton
          label="Delete all data"
          tone="bad"
          center
          onPress={() =>
            confirm('Delete all data?', 'This removes every entry and goal from this phone.', 'Delete', clearAll)
          }
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  delete: { paddingTop: 24 },
});
