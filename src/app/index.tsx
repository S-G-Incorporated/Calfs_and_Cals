import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { Redirect, router } from 'expo-router';
import { useEffect } from 'react';
import { Pressable, StyleSheet, Text, useColorScheme, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { Disclaimer } from '@/components/disclaimer';
import { ProfileButton } from '@/components/profile-button';
import { StartPagePicker } from '@/components/start-page-picker';
import { Card } from '@/components/ui';
import { addDays, useToday, weekStart } from '@/lib/dates';
import { sumKcal, useStore } from '@/lib/store';
import { useTheme } from '@/lib/theme';
import { trainingDays } from '@/lib/workouts';

/**
 * True once the app has passed the launch screen, so a configured start page only skips it on
 * startup and not every time the user comes back here on purpose.
 */
let launched = false;

/** First screen on launch: pick whether to train or track calories. */
export default function ChooseScreen() {
  const t = useTheme();
  const dark = useColorScheme() === 'dark';
  const insets = useSafeAreaInsets();
  const today = useToday();
  const { data, setProfile } = useStore();

  const { startPage, startPageAsked } = data.profile;
  const skip = startPage !== null && !launched;
  useEffect(() => {
    launched = true;
  }, []);
  if (skip) return <Redirect href={startPage === 'train' ? '/train' : '/calories'} />;

  const monday = weekStart(today);
  const weekDays = trainingDays(data.workouts, monday, addDays(monday, 6));
  const workoutGoal = data.goals.weeklyWorkouts;
  const trainHint =
    workoutGoal !== null
      ? `${weekDays} of ${workoutGoal} training days this week`
      : `${weekDays} training ${weekDays === 1 ? 'day' : 'days'} this week`;

  const eaten = sumKcal(data.foods.filter((f) => f.date === today));
  const calorieGoal = data.goals.dailyCalories;
  const calorieHint =
    calorieGoal !== null
      ? `${eaten.toLocaleString()} of ${calorieGoal.toLocaleString()} kcal today`
      : `${eaten.toLocaleString()} kcal today`;

  // The launch preference is offered here only until the user first opens a section;
  // after that it lives at the bottom of the profile.
  const open = (href: '/train' | '/calories') => {
    if (!startPageAsked) setProfile({ startPageAsked: true });
    router.push(href);
  };

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: t.background }]}>
      {/* Absolute children ignore the safe-area padding, so add the status bar height here. */}
      <View style={[styles.topBar, { top: insets.top + 12 }]}>
        <ProfileButton size={32} />
      </View>
      <View style={styles.header}>
        <Image
          source={dark ? require('../../assets/images/logo-dark.png') : require('../../assets/images/logo.png')}
          style={styles.logo}
          contentFit="contain"
          accessibilityLabel="Calfs & Cals logo"
        />
        <Text style={[styles.title, { color: t.text }]}>Calfs & Cals</Text>
        <Text style={[styles.question, { color: t.textSecondary }]}>What do you want to do?</Text>
      </View>

      <View style={styles.choices}>
        <Choice
          icon="barbell"
          label="Train"
          hint={trainHint}
          color={t.workout}
          onPress={() => open('/train')}
        />
        <Choice
          icon="restaurant"
          label="Track calories"
          hint={calorieHint}
          color={t.calories}
          onPress={() => open('/calories')}
        />
      </View>

      {!startPageAsked ? (
        <Card title="Where should the app open?">
          <StartPagePicker />
        </Card>
      ) : null}

      <Disclaimer compact />
    </SafeAreaView>
  );
}

function Choice({
  icon,
  label,
  hint,
  color,
  onPress,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  hint: string;
  color: string;
  onPress: () => void;
}) {
  const t = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={hint}
      onPress={onPress}
      style={({ pressed }) => [
        styles.choice,
        { backgroundColor: color, opacity: pressed ? 0.8 : 1 },
      ]}>
      <Ionicons name={icon} size={44} color={t.onAccent} />
      <View style={styles.choiceText}>
        <Text style={[styles.choiceLabel, { color: t.onAccent }]}>{label}</Text>
        <Text style={[styles.choiceHint, { color: t.onAccent }]}>{hint}</Text>
      </View>
      <Ionicons name="chevron-forward" size={26} color={t.onAccent} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, padding: 24, gap: 32, justifyContent: 'center' },
  topBar: { position: 'absolute', right: 8 },
  header: { gap: 6 },
  logo: { width: 112, height: 68, marginBottom: 8 },
  title: { fontSize: 34, fontWeight: '800' },
  question: { fontSize: 17 },
  choices: { gap: 16 },
  choice: {
    borderRadius: 24,
    padding: 24,
    minHeight: 120,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 18,
  },
  choiceText: { flex: 1, gap: 4 },
  choiceLabel: { fontSize: 24, fontWeight: '800' },
  choiceHint: { fontSize: 14, opacity: 0.9 },
});
