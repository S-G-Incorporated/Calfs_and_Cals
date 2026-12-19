import { CameraView, useCameraPermissions } from 'expo-camera';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Linking,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CategoryPicker } from '@/components/category-picker';
import { ProductCredit } from '@/components/data-sources';
import { ManualFood } from '@/components/manual-food';
import { Button, Field, Muted, Screen, Section, TextButton, Toggle } from '@/components/ui';
import { type DateKey, isDateKey, todayKey } from '@/lib/dates';
import { type LookupResult, lookupBarcode, portion, type Product } from '@/lib/food-lookup';
import { findSavedFood, parseNumber, useStore } from '@/lib/store';
import { useTheme } from '@/lib/theme';

/** Scan a food barcode, type the grams eaten, and log the calories and macros for that portion. */
export default function ScanScreen() {
  const t = useTheme();
  const params = useLocalSearchParams<{ date: string }>();
  const date = isDateKey(params.date) ? params.date : todayKey();
  const { data } = useStore();
  const insets = useSafeAreaInsets();

  const [permission, requestPermission] = useCameraPermissions();
  const [barcode, setBarcode] = useState<string | null>(null);
  const [result, setResult] = useState<LookupResult | null>(null);
  const [manual, setManual] = useState(false);

  // A barcode the user saved before is used straight away, with no network lookup.
  const saved = barcode === null ? undefined : findSavedFood(data.savedFoods, { barcode });

  useEffect(() => {
    if (barcode === null || saved) return;
    const controller = new AbortController();
    lookupBarcode(barcode, controller.signal).then((r) => {
      if (!controller.signal.aborted) setResult(r);
    });
    return () => controller.abort();
  }, [barcode, saved]);

  const rescan = () => {
    setBarcode(null);
    setResult(null);
    setManual(false);
  };
  const enterManually = <Button label="Enter manually" variant="secondary" onPress={() => setManual(true)} />;

  // Opens by itself when the product can't be looked up, and on request when there is no camera or
  // the barcode won't scan.
  const failed = result !== null && result.status !== 'found' ? result.status : null;
  if (manual || failed) {
    return (
      <Screen>
        <Section title="Enter manually">
          {failed ? (
            <Muted>{failed === 'missing' ? 'Product not found' : 'No connection to the food database'}</Muted>
          ) : null}
          <ManualFood date={date} barcode={barcode} onAdded={() => router.back()} />
        </Section>
        <View style={styles.again}>
          <TextButton label="Scan again" icon="barcode-outline" center onPress={rescan} />
        </View>
      </Screen>
    );
  }

  if (!permission) return <View style={styles.center} />;

  if (!permission.granted) {
    return (
      <View style={styles.center}>
        <Text style={[styles.message, { color: t.text }]}>
          Camera access is needed to scan barcodes.
        </Text>
        {permission.canAskAgain ? (
          <Button label="Allow camera" onPress={requestPermission} />
        ) : (
          <Button label="Open settings" onPress={() => Linking.openSettings()} />
        )}
        {enterManually}
      </View>
    );
  }

  // The camera is unmounted as soon as a code is read, so it stops scanning and frees the session.
  if (barcode === null) {
    return (
      <View style={styles.flex}>
        <CameraView
          style={styles.flex}
          facing="back"
          barcodeScannerSettings={{ barcodeTypes: ['ean13', 'ean8', 'upc_a', 'upc_e'] }}
          onBarcodeScanned={({ data }) => setBarcode((current) => current ?? data)}
        />
        <View style={styles.overlay} pointerEvents="none">
          <View style={styles.frame} />
        </View>
        <View style={[styles.cameraActions, { bottom: 24 + insets.bottom }]}>{enterManually}</View>
      </View>
    );
  }

  if (saved) {
    return <PortionForm product={{ ...saved, barcode }} date={date} onRescan={rescan} />;
  }

  if (result?.status !== 'found') {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={t.primary} />
        <Muted>Looking up product…</Muted>
      </View>
    );
  }

  return <PortionForm product={result.product} date={date} onRescan={rescan} />;
}

function PortionForm({
  product,
  date,
  onRescan,
}: {
  product: Product;
  date: DateKey;
  onRescan: () => void;
}) {
  const { data, addFood, saveFood } = useStore();
  const [gramsText, setGramsText] = useState('');
  const [save, setSave] = useState(false);
  const [category, setCategory] = useState<string | null>(null);

  const alreadySaved = findSavedFood(data.savedFoods, { barcode: product.barcode }) !== undefined;

  const grams = parseNumber(gramsText);
  const eaten = portion(product, grams ?? 0);

  const submit = () => {
    if (grams === null) return;
    const { kcal, ...macros } = eaten;
    addFood(date, kcal, product.name, macros);
    if (save && !alreadySaved) {
      const { name, barcode, kcal: per100, protein, fat, carbs } = product;
      saveFood({ name, category, barcode, kcal: per100, protein, fat, carbs });
    }
    router.back();
  };

  const per100 = (value: number | null) => (value === null ? '–' : `${value} g`);
  const amount = (value: number | undefined) =>
    value === undefined ? '–' : grams === null ? '0 g' : `${value} g`;

  return (
    <Screen>
        <Section title={product.name}>
          <Muted>
            Per 100 g: {Math.round(product.kcal)} kcal  ·  Protein {per100(product.protein)}  ·  Fat{' '}
            {per100(product.fat)}  ·  Carbs {per100(product.carbs)}
          </Muted>
        </Section>

        <Section title="Amount">
          <View style={styles.row}>
            <Field
              flex={1}
              autoFocus
              value={gramsText}
              onChangeText={setGramsText}
              placeholder="grams"
              keyboardType="decimal-pad"
              returnKeyType="done"
              accessibilityLabel="Grams eaten"
            />
            <Button label="Add" disabled={grams === null} onPress={submit} />
          </View>
          <View style={styles.totals}>
            <Total label="kcal" value={eaten.kcal.toLocaleString()} />
            <Total label="Protein" value={amount(eaten.protein)} />
            <Total label="Fat" value={amount(eaten.fat)} />
            <Total label="Carbs" value={amount(eaten.carbs)} />
          </View>
          {alreadySaved ? (
            <Muted>In your saved foods</Muted>
          ) : (
            <>
              <Toggle label="Save for later" value={save} onChange={setSave} />
              {save ? <CategoryPicker value={category} onChange={setCategory} /> : null}
            </>
          )}
        </Section>

        <View style={styles.again}>
        <TextButton label="Scan another" icon="barcode-outline" center onPress={onRescan} />
      </View>
        <ProductCredit barcode={product.barcode} />
    </Screen>
  );
}

function Total({ label, value }: { label: string; value: string }) {
  const t = useTheme();
  return (
    <View style={styles.total}>
      <Text style={[styles.totalValue, { color: t.text }]}>{value}</Text>
      <Muted>{label}</Muted>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16, padding: 24 },
  message: { fontSize: 17, textAlign: 'center' },
  overlay: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 20,
    padding: 24,
  },
  frame: {
    width: '85%',
    aspectRatio: 1.7,
    borderRadius: 16,
    borderWidth: 3,
    borderColor: '#FFFFFF',
  },
  cameraActions: { position: 'absolute', left: 20, right: 20 },
  again: { paddingTop: 12 },
  row: { flexDirection: 'row', gap: 8 },
  totals: { flexDirection: 'row', justifyContent: 'space-between' },
  total: { alignItems: 'center', gap: 2, flex: 1 },
  totalValue: { fontSize: 20, fontWeight: '700', fontVariant: ['tabular-nums'] },
});
