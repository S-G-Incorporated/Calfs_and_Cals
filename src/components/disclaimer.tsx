import { StyleSheet, Text } from 'react-native';

import { useTheme } from '@/lib/theme';

import { Muted } from './ui';

export const DISCLAIMER =
  'We are not doctors, dietitians or certified coaches. The goals, calorie budgets and advice ' +
  'in this app come from our own experience with training and eating, not from professional ' +
  'education. Talk to a health professional before making big changes to your diet or training, ' +
  'especially if you have a medical condition.';

/**
 * States that the app's recommendations are based on experience, not professional training.
 * `compact` is a one-line version for screens with little room.
 */
export function Disclaimer({ compact = false }: { compact?: boolean }) {
  const t = useTheme();
  if (compact) {
    return (
      <Text style={[styles.compact, { color: t.textSecondary }]}>
        Not medical advice. Based on our own experience.
      </Text>
    );
  }
  return <Muted>{DISCLAIMER}</Muted>;
}

const styles = StyleSheet.create({
  compact: { fontSize: 12, textAlign: 'center', lineHeight: 16, paddingTop: 24 },
});
