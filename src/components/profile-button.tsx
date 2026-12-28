import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable, StyleSheet } from 'react-native';

import { useTheme } from '@/lib/theme';

/** Opens the profile screen. */
export function ProfileButton() {
  const t = useTheme();
  return (
    <Pressable
      onPress={() => router.push('/profile')}
      hitSlop={6}
      accessibilityRole="button"
      accessibilityLabel="Profile"
      style={({ pressed }) => [styles.button, { opacity: pressed ? 0.6 : 1 }]}>
      <Ionicons name="person-circle-outline" size={30} color={t.text} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  // Pulled out so the icon, not its touch area, lines up with the page margin.
  button: { width: 44, height: 44, marginRight: -7, alignItems: 'center', justifyContent: 'center' },
});
