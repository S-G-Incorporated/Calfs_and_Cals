import { StyleSheet, Text, View } from 'react-native';

import { confirm } from '@/lib/confirm';
import { useTheme } from '@/lib/theme';

import { Button, Muted } from './ui';

/** Shown instead of the app when the saved data can't be read, so nothing gets overwritten. */
export function LoadError({ onRetry, onStartOver }: { onRetry: () => void; onStartOver: () => void }) {
  const t = useTheme();
  return (
    <View style={[styles.screen, { backgroundColor: t.background }]}>
      <Text accessibilityRole="header" style={[styles.title, { color: t.text }]}>
        Could not load your data
      </Text>
      <Muted style={styles.text}>
        Your saved data has not been changed or deleted. Try again, or close the app and open it
        again.
      </Muted>
      <Button label="Try again" color={t.calories} onPress={onRetry} />
      <Button
        label="Delete data and start over"
        color={t.textSecondary}
        onPress={() =>
          confirm(
            'Delete all data?',
            'Your saved foods, workouts, weights and goals will be permanently deleted.',
            'Delete',
            onStartOver,
          )
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16, padding: 24 },
  title: { fontSize: 22, fontWeight: '800', textAlign: 'center' },
  text: { textAlign: 'center' },
});
