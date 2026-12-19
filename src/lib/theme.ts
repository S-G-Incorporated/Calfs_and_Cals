import { useColorScheme } from 'react-native';

/**
 * Two colours, both taken from the logo: `primary` (its navy, off-white in dark mode) for everything
 * that can be tapped or is selected, and `accent` (its orange) for progress and charts.
 * `bad` is kept for errors, deleting and going over a goal.
 */
const light = {
  background: '#FAF9F7',
  field: '#EFEDE9',
  border: '#DEDBD5',
  text: '#1F2D3A',
  textSecondary: '#5F6B76',
  primary: '#24384A',
  onPrimary: '#FFFFFF',
  accent: '#F26816',
  bad: '#A3303B',
};

const dark: typeof light = {
  background: '#12181E',
  field: '#1F2830',
  border: '#2E3943',
  text: '#EEF1F3',
  textSecondary: '#9BA7B1',
  primary: '#E4E9ED',
  onPrimary: '#17212A',
  accent: '#F26816',
  bad: '#EC7078',
};

export type Theme = typeof light;

export function useTheme(): Theme {
  return useColorScheme() === 'dark' ? dark : light;
}
