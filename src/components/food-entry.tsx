import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { macroLine } from '@/lib/foods';
import { type Food, parseAmount, parseNumber, useStore } from '@/lib/store';
import { useTheme } from '@/lib/theme';

import { Button, Field, Muted, StackedField, TextButton } from './ui';

/** A logged food. Tapping it opens fields to change or remove it. */
export function FoodEntry({ food }: { food: Food }) {
  const t = useTheme();
  const [editing, setEditing] = useState(false);
  const label = food.name || 'Calories';
  const detail = macroLine(food);

  return (
    <View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Edit ${label}, ${food.kcal} kcal`}
        accessibilityState={{ expanded: editing }}
        onPress={() => setEditing((v) => !v)}
        style={({ pressed }) => [styles.head, { opacity: pressed ? 0.6 : 1 }]}>
        <View style={styles.flex}>
          <Text style={[styles.name, { color: t.text }]} numberOfLines={1}>
            {label}
          </Text>
          {detail ? <Muted>{detail}</Muted> : null}
        </View>
        <Text style={[styles.kcal, { color: t.text }]}>{food.kcal.toLocaleString()} kcal</Text>
        <Ionicons name={editing ? 'chevron-up' : 'create-outline'} size={20} color={t.textSecondary} />
      </Pressable>
      {editing ? <FoodEditor food={food} onClose={() => setEditing(false)} /> : null}
    </View>
  );
}

type Values = { kcal: string; protein: string; fat: string; carbs: string };

const toText = (n: number | undefined) => (n === undefined ? '' : String(n));
const optional = (text: string) => parseAmount(text) ?? undefined;

/** Multiplies every filled-in value; calories stay whole, macros keep one decimal. */
function scale(values: Values, factor: number): Values {
  const by = (text: string, decimals: number) => {
    const n = parseAmount(text);
    return n === null ? text : String(Number((n * factor).toFixed(decimals)));
  };
  return {
    kcal: by(values.kcal, 0),
    protein: by(values.protein, 1),
    fat: by(values.fat, 1),
    carbs: by(values.carbs, 1),
  };
}

function FoodEditor({ food, onClose }: { food: Food; onClose: () => void }) {
  const { updateFood, removeFood } = useStore();
  const [name, setName] = useState(food.name);
  const [gramsText, setGramsText] = useState(toText(food.grams));
  const [values, setValues] = useState<Values>({
    kcal: toText(food.kcal),
    protein: toText(food.protein),
    fat: toText(food.fat),
    carbs: toText(food.carbs),
  });
  // What the values were last typed or stored for. New grams scale from here, so the steps in
  // between ("1", "15", "150") don't pile up rounding errors.
  const [base, setBase] = useState({ grams: food.grams ?? null, values });

  const changeGrams = (text: string) => {
    setGramsText(text);
    const grams = parseNumber(text);
    if (grams === null) return;
    if (base.grams === null) setBase({ grams, values });
    else setValues(scale(base.values, grams / base.grams));
  };
  const changeValue = (key: keyof Values, text: string) => {
    const next = { ...values, [key]: text };
    setValues(next);
    setBase({ grams: parseNumber(gramsText), values: next });
  };

  const kcal = parseAmount(values.kcal);
  const save = () => {
    if (kcal === null) return;
    updateFood(food.id, {
      name: name.trim(),
      kcal: Math.round(kcal),
      grams: parseNumber(gramsText) ?? undefined,
      protein: optional(values.protein),
      fat: optional(values.fat),
      carbs: optional(values.carbs),
    });
    onClose();
  };

  return (
    <View style={styles.editor}>
      <View style={styles.row}>
        <Field
          flex={3}
          value={name}
          onChangeText={setName}
          placeholder="Name (optional)"
          returnKeyType="done"
          accessibilityLabel="Edit food name"
        />
        <Field
          flex={1.3}
          value={gramsText}
          onChangeText={changeGrams}
          placeholder="grams"
          keyboardType="decimal-pad"
          returnKeyType="done"
          accessibilityLabel="Edit amount in grams"
        />
      </View>
      <View style={styles.row}>
        <StackedField label="kcal" value={values.kcal} onChangeText={(v) => changeValue('kcal', v)} />
        <StackedField label="Protein" value={values.protein} onChangeText={(v) => changeValue('protein', v)} />
        <StackedField label="Fat" value={values.fat} onChangeText={(v) => changeValue('fat', v)} />
        <StackedField label="Carbs" value={values.carbs} onChangeText={(v) => changeValue('carbs', v)} />
      </View>
      <View style={styles.actions}>
        <TextButton label="Remove" tone="bad" onPress={() => removeFood(food.id)} />
        <Button label="Save" disabled={kcal === null} onPress={save} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 44 },
  name: { fontSize: 16 },
  kcal: { fontSize: 15, fontVariant: ['tabular-nums'] },
  editor: { gap: 12, paddingTop: 8, paddingBottom: 12 },
  row: { flexDirection: 'row', gap: 8 },
  actions: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
});
