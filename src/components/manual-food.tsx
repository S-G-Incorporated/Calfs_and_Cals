import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import type { DateKey } from '@/lib/dates';
import { type Nutrition, portion } from '@/lib/food-lookup';
import { macroLine } from '@/lib/foods';
import { parseAmount, parseNumber, useStore } from '@/lib/store';
import { useTheme } from '@/lib/theme';

import { CategoryPicker } from './category-picker';
import { Button, Field, Muted, StackedField, Toggle } from './ui';

/**
 * Type in the amount eaten and the food's values per 100 g (as printed on the label); the
 * portion's calories and macros are calculated from those. The food can also be saved for later.
 * Only the Add button logs it; the keyboard's done key just closes the keyboard.
 */
export function ManualFood({
  date,
  barcode = null,
  onAdded,
}: {
  date: DateKey;
  /** Stored with the food when it is saved, so scanning the same product finds it next time. */
  barcode?: string | null;
  onAdded?: () => void;
}) {
  const t = useTheme();
  const { addFood, saveFood } = useStore();

  const [nameText, setNameText] = useState('');
  const [gramsText, setGramsText] = useState('');
  const [kcalText, setKcalText] = useState('');
  const [proteinText, setProteinText] = useState('');
  const [fatText, setFatText] = useState('');
  const [carbsText, setCarbsText] = useState('');
  const [saveNew, setSaveNew] = useState(false);
  const [category, setCategory] = useState<string | null>(null);

  const name = nameText.trim();
  const grams = parseNumber(gramsText);
  const kcalPer100 = parseAmount(kcalText);
  const nutrition: Nutrition | null =
    kcalPer100 === null
      ? null
      : {
          kcal: kcalPer100,
          protein: parseAmount(proteinText),
          fat: parseAmount(fatText),
          carbs: parseAmount(carbsText),
        };
  const eaten = nutrition !== null && grams !== null ? portion(nutrition, grams) : null;
  const canAdd = eaten !== null && (!saveNew || name !== '');

  const submit = () => {
    if (!canAdd || nutrition === null) return;
    const { kcal, ...macros } = eaten;
    addFood(date, kcal, name, macros);
    if (saveNew) saveFood({ name, category, barcode, ...nutrition });
    setNameText('');
    setGramsText('');
    setKcalText('');
    setProteinText('');
    setFatText('');
    setCarbsText('');
    setSaveNew(false);
    onAdded?.();
  };

  return (
    <>
      <View style={styles.row}>
        <Field
          flex={3}
          value={nameText}
          onChangeText={setNameText}
          placeholder={saveNew ? 'Name' : 'Name (optional)'}
          returnKeyType="done"
          accessibilityLabel="Food name"
        />
        <Field
          flex={1.3}
          value={gramsText}
          onChangeText={setGramsText}
          placeholder="grams"
          keyboardType="decimal-pad"
          returnKeyType="done"
          accessibilityLabel="Amount eaten in grams"
        />
      </View>

      <Muted>Per 100 g</Muted>
      <View style={styles.row}>
        <StackedField label="kcal" accessibilityLabel="kcal per 100 grams" value={kcalText} onChangeText={setKcalText} />
        <StackedField label="Protein" accessibilityLabel="Protein per 100 grams" value={proteinText} onChangeText={setProteinText} />
        <StackedField label="Fat" accessibilityLabel="Fat per 100 grams" value={fatText} onChangeText={setFatText} />
        <StackedField label="Carbs" accessibilityLabel="Carbs per 100 grams" value={carbsText} onChangeText={setCarbsText} />
      </View>

      <Toggle label="Save for later" value={saveNew} onChange={setSaveNew} />
      {saveNew ? <CategoryPicker value={category} onChange={setCategory} /> : null}
      {saveNew && name === '' ? <Muted>Saving needs a name.</Muted> : null}

      <View style={styles.totalRow}>
        <View style={styles.flex}>
          <Text style={[styles.total, { color: eaten !== null ? t.text : t.textSecondary }]}>
            {(eaten?.kcal ?? 0).toLocaleString()} kcal
          </Text>
          {eaten !== null ? <Muted>{macroLine(eaten)}</Muted> : null}
        </View>
        <Button label="Add" disabled={!canAdd} onPress={submit} />
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  row: { flexDirection: 'row', gap: 8 },
  totalRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  total: { fontSize: 20, fontWeight: '700', fontVariant: ['tabular-nums'] },
});
