import { Image } from 'expo-image';
import { useState } from 'react';
import { StyleSheet, Text, useColorScheme, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { CalorieDayView } from '@/components/calorie-day';
import { Disclaimer } from '@/components/disclaimer';
import { MiniWorkoutBar } from '@/components/mini-workout-bar';
import { ProfileButton } from '@/components/profile-button';
import { ProgressView } from '@/components/progress';
import { TabBar } from '@/components/tab-bar';
import { TrainingView } from '@/components/training';
import { Screen } from '@/components/ui';
import { useToday } from '@/lib/dates';
import { MODE_LABEL } from '@/lib/mode';
import { useStore } from '@/lib/store';
import { useTheme } from '@/lib/theme';

const TABS = [
  { value: 'calories', label: MODE_LABEL.calories, icon: 'restaurant-outline', activeIcon: 'restaurant' },
  { value: 'train', label: MODE_LABEL.train, icon: 'barbell-outline', activeIcon: 'barbell' },
  { value: 'progress', label: 'Progress', icon: 'stats-chart-outline', activeIcon: 'stats-chart' },
] as const;

type Tab = (typeof TABS)[number]['value'];

/** Height of the logo row above the page, for the keyboard. */
const TOP_HEIGHT = 60;

/** The app's only main page: calories, training and progress as three tabs. */
export default function HomeScreen() {
  const t = useTheme();
  const dark = useColorScheme() === 'dark';
  const insets = useSafeAreaInsets();
  const today = useToday();
  const { data, resetCount } = useStore();
  const [tab, setTab] = useState<Tab>(data.profile.startPage ?? 'calories');

  // The tabs stay mounted, so half-typed input and the scroll position survive switching.
  const pane = (name: Tab) => [styles.flex, tab !== name && styles.hidden];

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={[styles.flex, { backgroundColor: t.background }]}>
      <View style={styles.top}>
        <View style={styles.brand}>
          <Image
            source={dark ? require('../../assets/images/logo-dark.png') : require('../../assets/images/logo.png')}
            style={styles.logo}
            contentFit="contain"
            accessible={false}
          />
          <Text style={[styles.name, { color: t.text }]}>Calfs & Cals</Text>
          <ProfileButton />
        </View>
      </View>

      <View key={resetCount} style={styles.flex}>
        <View style={pane('calories')}>
          <Screen keyboardOffset={insets.top + TOP_HEIGHT}>
            {/* Keyed by date so the inputs reset when the day rolls over. */}
            <CalorieDayView key={today} date={today} />
            <Disclaimer compact />
          </Screen>
        </View>
        <View style={pane('train')}>
          <Screen keyboardOffset={insets.top + TOP_HEIGHT}>
            <TrainingView />
            <Disclaimer compact />
          </Screen>
        </View>
        <View style={pane('progress')}>
          <Screen keyboardOffset={insets.top + TOP_HEIGHT}>
            <ProgressView />
          </Screen>
        </View>
      </View>
      <MiniWorkoutBar />
      <TabBar tabs={[...TABS]} value={tab} onChange={setTab} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  hidden: { display: 'none' },
  top: { paddingHorizontal: 20, paddingVertical: 8 },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44 },
  logo: { width: 48, height: 30 },
  name: { flex: 1, fontSize: 18, fontWeight: '700' },
});
