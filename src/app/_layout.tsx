import { DarkTheme, DefaultTheme, ThemeProvider, usePathname } from 'expo-router';
import { Stack } from 'expo-router/stack';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet, useColorScheme, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { LoadError } from '@/components/load-error';
import { MiniWorkoutBar } from '@/components/mini-workout-bar';
import { ActiveWorkoutProvider } from '@/lib/active-workout';
import { StoreProvider } from '@/lib/store';
import { useTheme } from '@/lib/theme';

SplashScreen.preventAutoHideAsync();

/**
 * The minimized workout, at the bottom of every screen except the workout itself and the
 * camera. The home screen shows it above its tabs instead.
 */
function StackWorkoutBar() {
  const pathname = usePathname();
  const insets = useSafeAreaInsets();
  const hidden = pathname === '/' || pathname.startsWith('/workout') || pathname.startsWith('/scan');
  return hidden ? null : <MiniWorkoutBar bottomInset={insets.bottom} />;
}

export default function RootLayout() {
  const t = useTheme();
  const base = useColorScheme() === 'dark' ? DarkTheme : DefaultTheme;
  const navTheme = {
    ...base,
    colors: { ...base.colors, background: t.background, card: t.background, primary: t.primary, text: t.text, border: t.border },
  };

  return (
    <ThemeProvider value={navTheme}>
      <StatusBar style="auto" />
      <StoreProvider
        onReady={() => SplashScreen.hideAsync()}
        renderError={({ retry, startOver }) => <LoadError onRetry={retry} onStartOver={startOver} />}>
        <ActiveWorkoutProvider>
          <View style={[styles.flex, { backgroundColor: t.background }]}>
            <Stack screenOptions={{ headerBackTitle: 'Back', headerTintColor: t.text, headerShadowVisible: false }}>
              <Stack.Screen name="index" options={{ headerShown: false }} />
              <Stack.Screen name="profile" options={{ title: 'Profile' }} />
              <Stack.Screen name="day/[date]" />
              <Stack.Screen name="routine/[id]" options={{ title: 'Routine' }} />
              <Stack.Screen name="workout/[id]" options={{ title: 'Workout' }} />
              <Stack.Screen name="session/[id]" options={{ title: 'Edit workout' }} />
              <Stack.Screen name="scan" options={{ title: 'Scan food', presentation: 'modal' }} />
            </Stack>
            <StackWorkoutBar />
          </View>
        </ActiveWorkoutProvider>
      </StoreProvider>
    </ThemeProvider>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
});
