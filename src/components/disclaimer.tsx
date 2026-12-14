import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';

import { useTheme } from '@/lib/theme';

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
        Not medical or professional advice. Recommendations are based on our own experience.
      </Text>
    );
  }
  return (
    <View
      accessibilityRole="text"
      style={[styles.box, { backgroundColor: t.field, borderColor: t.border }]}>
      <Ionicons name="information-circle-outline" size={20} color={t.textSecondary} />
      <View style={styles.textCol}>
        <Text style={[styles.title, { color: t.text }]}>Not professional advice</Text>
        <Text style={[styles.body, { color: t.textSecondary }]}>{DISCLAIMER}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    flexDirection: 'row',
    gap: 10,
    padding: 14,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
  },
  textCol: { flex: 1, gap: 4 },
  title: { fontSize: 14, fontWeight: '700' },
  body: { fontSize: 13, lineHeight: 18 },
  compact: { fontSize: 12, textAlign: 'center', lineHeight: 16 },
});
