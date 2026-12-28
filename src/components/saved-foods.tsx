import { Ionicons } from '@expo/vector-icons';
import { useEffect, useRef, useState } from 'react';
import { type HostInstance, Pressable, StyleSheet, Text, type TextInputInstance, View } from 'react-native';

import type { DateKey } from '@/lib/dates';
import { portion } from '@/lib/food-lookup';
import { macroLine, per100Line } from '@/lib/foods';
import { parseNumber, type SavedFood, useStore } from '@/lib/store';
import { useTheme } from '@/lib/theme';

import { CategoryPicker } from './category-picker';
import { Button, Chip, Field, Muted, TextButton, useReveal } from './ui';

/** Marker for the filter chip that shows foods without a category. */
const UNCATEGORISED = '\u0000none';

/** How many foods are listed before the user asks for all of them. */
const SHOWN = 8;

/**
 * Searchable, categorised list of saved foods, newest first. Tapping one opens it to log a
 * portion on `date`, change its category or remove it.
 */
export function SavedFoods({ date }: { date: DateKey }) {
  const t = useTheme();
  const { data, addFood, updateSavedFood, removeSavedFood } = useStore();

  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<string | null>(null);
  const [showAll, setShowAll] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const [gramsText, setGramsText] = useState('');

  const reveal = useReveal();
  const openRow = useRef<HostInstance>(null);
  const gramsField = useRef<TextInputInstance>(null);
  // Not autoFocus: that focuses before the opened row has its place, which scrolls the page past it.
  useEffect(() => {
    if (openId === null) return;
    gramsField.current?.focus();
    return () => reveal(null);
  }, [openId, reveal]);

  if (data.savedFoods.length === 0) return <Muted>No saved foods yet</Muted>;

  const categories = [...new Set(data.savedFoods.flatMap((f) => (f.category ? [f.category] : [])))].sort();
  const hasUncategorised = data.savedFoods.some((f) => f.category === null);
  // The category being filtered on disappears when its last food is removed or moved.
  const activeFilter =
    filter === null || (filter === UNCATEGORISED ? hasUncategorised : categories.includes(filter))
      ? filter
      : null;

  const q = query.trim().toLowerCase();
  const matches = data.savedFoods
    .filter((f) => q === '' || f.name.toLowerCase().includes(q))
    .filter((f) =>
      activeFilter === null
        ? true
        : activeFilter === UNCATEGORISED
          ? f.category === null
          : f.category === activeFilter,
    )
    .sort((a, b) => b.at - a.at);
  const foods = showAll ? matches : matches.slice(0, SHOWN);

  const toggle = (id: string) => {
    setOpenId(id === openId ? null : id);
    setGramsText('');
  };

  const grams = parseNumber(gramsText);
  const log = (food: SavedFood) => {
    if (grams === null) return;
    const { kcal, ...macros } = portion(food, grams);
    addFood(date, kcal, food.name, macros);
    setOpenId(null);
    setGramsText('');
  };

  return (
    <>
      <Field
        value={query}
        onChangeText={setQuery}
        placeholder="Search"
        returnKeyType="search"
        clearButtonMode="while-editing"
        accessibilityLabel="Search saved foods"
      />
      {categories.length > 0 ? (
        <View style={styles.chips}>
          <Chip label="All" selected={activeFilter === null} onPress={() => setFilter(null)} />
          {categories.map((c) => (
            <Chip
              key={c}
              label={c}
              selected={activeFilter === c}
              onPress={() => setFilter(activeFilter === c ? null : c)}
            />
          ))}
          {hasUncategorised ? (
            <Chip
              label="No category"
              selected={activeFilter === UNCATEGORISED}
              onPress={() => setFilter(activeFilter === UNCATEGORISED ? null : UNCATEGORISED)}
            />
          ) : null}
        </View>
      ) : null}

      {foods.length === 0 ? <Muted>No matches</Muted> : null}
      <View>
        {foods.map((food, i) => {
          const isOpen = food.id === openId;
          const eaten = isOpen && grams !== null ? portion(food, grams) : null;
          return (
            <View
              key={food.id}
              ref={isOpen ? openRow : undefined}
              collapsable={false}
              style={i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderColor: t.border }}>
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ expanded: isOpen }}
                onPress={() => toggle(food.id)}
                style={({ pressed }) => [styles.head, { opacity: pressed ? 0.6 : 1 }]}>
                <View style={styles.flex}>
                  <Text style={[styles.name, { color: t.text }]} numberOfLines={1}>
                    {food.name}
                  </Text>
                  <Muted>{Math.round(food.kcal)} kcal per 100 g</Muted>
                </View>
                <Ionicons name={isOpen ? 'chevron-up' : 'add'} size={22} color={t.primary} />
              </Pressable>

              {isOpen ? (
                <View style={styles.detail}>
                  <View style={styles.portion}>
                    <Field
                      flex={1}
                      ref={gramsField}
                      onFocus={() => reveal(openRow.current)}
                      onBlur={() => reveal(null)}
                      value={gramsText}
                      onChangeText={setGramsText}
                      placeholder="grams"
                      keyboardType="decimal-pad"
                      returnKeyType="done"
                      accessibilityLabel={`Grams of ${food.name} eaten`}
                    />
                    <Button label="Add" disabled={grams === null} onPress={() => log(food)} />
                  </View>
                  <Muted>
                    {eaten
                      ? [`${eaten.kcal.toLocaleString()} kcal`, macroLine(eaten)].filter(Boolean).join(' · ')
                      : per100Line(food)}
                  </Muted>
                  <CategoryPicker
                    value={food.category}
                    onChange={(category) => updateSavedFood(food.id, { category })}
                  />
                  <TextButton
                    label="Remove from saved foods"
                    tone="bad"
                    onPress={() => {
                      removeSavedFood(food.id);
                      setOpenId(null);
                    }}
                  />
                </View>
              ) : null}
            </View>
          );
        })}
      </View>
      {matches.length > SHOWN ? (
        <TextButton
          label={showAll ? 'Show fewer' : `Show all ${matches.length}`}
          onPress={() => setShowAll((v) => !v)}
        />
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 60, paddingVertical: 8 },
  name: { fontSize: 16, fontWeight: '500' },
  detail: { gap: 12, paddingBottom: 16 },
  portion: { flexDirection: 'row', gap: 8 },
});
