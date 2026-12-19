import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import { Keyboard, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '@/lib/theme';

type IconName = keyof typeof Ionicons.glyphMap;

/** Android lifts the whole screen above the keyboard, so the tabs would end up on top of it. */
function useKeyboardLiftsScreen(): boolean {
  const [shown, setShown] = useState(false);
  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const show = Keyboard.addListener('keyboardDidShow', () => setShown(true));
    const hide = Keyboard.addListener('keyboardDidHide', () => setShown(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);
  return shown;
}

/** The tabs at the bottom of the home screen. */
export function TabBar<T extends string>({
  tabs,
  value,
  onChange,
}: {
  tabs: { value: T; label: string; icon: IconName; activeIcon: IconName }[];
  value: T;
  onChange: (value: T) => void;
}) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  if (useKeyboardLiftsScreen()) return null;

  return (
    <View
      accessibilityRole="tablist"
      style={[
        styles.bar,
        { backgroundColor: t.background, borderColor: t.border, paddingBottom: insets.bottom },
      ]}>
      {tabs.map((tab) => {
        const selected = tab.value === value;
        const color = selected ? t.primary : t.textSecondary;
        return (
          <Pressable
            key={tab.value}
            accessibilityRole="tab"
            accessibilityLabel={tab.label}
            accessibilityState={{ selected }}
            onPress={() => onChange(tab.value)}
            style={({ pressed }) => [styles.tab, { opacity: pressed ? 0.6 : 1 }]}>
            <Ionicons name={selected ? tab.activeIcon : tab.icon} size={24} color={color} />
            <Text
              maxFontSizeMultiplier={1.3}
              style={[styles.label, { color, fontWeight: selected ? '700' : '500' }]}>
              {tab.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', borderTopWidth: StyleSheet.hairlineWidth },
  tab: { flex: 1, minHeight: 58, alignItems: 'center', justifyContent: 'center', gap: 3 },
  label: { fontSize: 12 },
});
