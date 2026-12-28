import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import type { DateKey } from '@/lib/dates';
import { parseNumber, useStore } from '@/lib/store';
import { useTheme } from '@/lib/theme';

import { Button, Field, Muted } from './ui';

/** Body weight for one day. The same value appears in the profile, and edits there show up here. */
export function WeightInput({ date }: { date: DateKey }) {
  const t = useTheme();
  const { data, setWeight } = useStore();
  const savedWeight = data.weights[date] ?? null;
  const [weightText, setWeightText] = useState(savedWeight === null ? '' : String(savedWeight));

  // Re-read the stored value when the screen comes back into view, e.g. after the profile changed it.
  const latest = useRef(savedWeight);
  useEffect(() => {
    latest.current = savedWeight;
  }, [savedWeight]);
  useFocusEffect(
    useCallback(() => {
      setWeightText(latest.current === null ? '' : String(latest.current));
    }, []),
  );

  const weight = parseNumber(weightText);
  const changed = weight !== savedWeight;
  const submit = () => {
    if (weightText.trim() === '') setWeight(date, null);
    else if (weight !== null) setWeight(date, weight);
  };

  return (
    <View style={styles.row}>
      <Field
        flex={1}
        value={weightText}
        onChangeText={setWeightText}
        placeholder="kg"
        keyboardType="decimal-pad"
        returnKeyType="done"
        onSubmitEditing={submit}
        accessibilityLabel="Weight in kilograms"
      />
      {savedWeight !== null && !changed ? (
        // A status rather than a disabled button, which looked as if it had been pressed.
        <View style={styles.saved}>
          <Ionicons name="checkmark" size={18} color={t.textSecondary} />
          <Muted>Saved</Muted>
        </View>
      ) : (
        <Button
          label="Save"
          disabled={!changed || (weight === null && weightText.trim() !== '')}
          onPress={submit}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 8 },
  saved: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 12 },
});
