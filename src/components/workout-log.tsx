import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { type DateKey, formatRelative, formatTime, useToday } from '@/lib/dates';
import { useStore, type Workout } from '@/lib/store';
import { useTheme } from '@/lib/theme';
import { describeDay, formatDuration } from '@/lib/workouts';

import { Muted, TextButton } from './ui';

type Row =
  | { key: string; type: 'session'; id: string; date: DateKey; name: string; at: number; seconds: number; summary: string | null }
  | { key: string; type: 'loose'; date: DateKey; at: number; summary: string | null };

/** How many workouts are listed before the user asks for all of them. */
const SHOWN = 10;

/**
 * Every workout, newest first: what was trained, when it finished and how
 * long it took. Sets logged by hand outside a routine are shown as one row per day.
 */
export function WorkoutLog() {
  const t = useTheme();
  const today = useToday();
  const { data } = useStore();
  const [showAll, setShowAll] = useState(false);

  const bySession = new Map<string, Workout[]>();
  const looseByDay = new Map<DateKey, Workout[]>();
  const sessionIds = new Set(data.sessions.map((s) => s.id));
  for (const w of data.workouts) {
    if (w.sessionId && sessionIds.has(w.sessionId)) {
      bySession.set(w.sessionId, [...(bySession.get(w.sessionId) ?? []), w]);
    } else {
      looseByDay.set(w.date, [...(looseByDay.get(w.date) ?? []), w]);
    }
  }

  const rows: Row[] = [
    ...data.sessions
      .map((s): Row => ({
        key: s.id,
        type: 'session',
        id: s.id,
        date: s.date,
        name: s.routineName,
        at: s.finishedAt,
        seconds: s.seconds,
        summary: describeDay(bySession.get(s.id) ?? []),
      })),
    ...[...looseByDay].map(([date, list]): Row => ({
      key: `day-${date}`,
      type: 'loose',
      date,
      at: Math.max(...list.map((w) => w.at)),
      summary: describeDay(list),
    })),
  ].sort((a, b) => b.at - a.at);

  if (rows.length === 0) return <Muted>No workouts yet</Muted>;

  return (
    <View>
      {(showAll ? rows : rows.slice(0, SHOWN)).map((row, i) => (
        <Pressable
          key={row.key}
          accessibilityRole="button"
          accessibilityLabel={`Edit ${row.type === 'session' ? row.name : 'workout'}`}
          onPress={() =>
            row.type === 'session'
              ? router.push({ pathname: '/session/[id]', params: { id: row.id } })
              : router.push({ pathname: '/day/[date]', params: { date: row.date, mode: 'train' } })
          }
          style={({ pressed }) => [
            styles.row,
            i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderColor: t.border },
            { opacity: pressed ? 0.6 : 1 },
          ]}>
          <View style={styles.text}>
            <Text style={[styles.name, { color: t.text }]} numberOfLines={1}>
              {row.type === 'session' ? row.name : 'Logged by hand'}
            </Text>
            <Muted>
              {row.type === 'session'
                ? `${formatRelative(row.date, today)} · ${formatTime(row.at)} · ${formatDuration(row.seconds)}`
                : formatRelative(row.date, today)}
            </Muted>
            {row.summary ? <Muted>{row.summary}</Muted> : null}
          </View>
          <Ionicons name="create-outline" size={20} color={t.textSecondary} />
        </Pressable>
      ))}
      {rows.length > SHOWN ? (
        <TextButton
          label={showAll ? 'Show fewer' : `Show all ${rows.length}`}
          onPress={() => setShowAll((v) => !v)}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 },
  text: { flex: 1, gap: 2 },
  name: { fontSize: 16, fontWeight: '600' },
});
