import * as Linking from 'expo-linking';
import { StyleSheet, Text } from 'react-native';

import { useTheme } from '@/lib/theme';

import { Card, Muted } from './ui';

const OFF_URL = 'https://openfoodfacts.org';
const ODBL_URL = 'https://opendatacommons.org/licenses/odbl/1.0/';
const DBCL_URL = 'https://opendatacommons.org/licenses/dbcl/1.0/';

function TextLink({ label, url }: { label: string; url: string }) {
  const t = useTheme();
  return (
    <Text
      accessibilityRole="link"
      style={[styles.link, { color: t.text }]}
      // Rejects when no browser can open the link; there is nothing useful to do then.
      onPress={() => void Linking.openURL(url).catch(() => {})}>
      {label}
    </Text>
  );
}

/** Credits Open Food Facts and its licenses, as ODbL section 4.3 and their terms of use require. */
export function DataSources() {
  return (
    <Card title="Food data">
      <Muted>
        Nutrition data for scanned barcodes comes from{' '}
        <TextLink label="Open Food Facts" url={OFF_URL} />, a free database that anyone can
        contribute to.
      </Muted>
      <Muted>
        Contains information from Open Food Facts, which is made available here under the{' '}
        <TextLink label="Open Database License (ODbL)" url={ODBL_URL} />. Individual contents are
        available under the <TextLink label="Database Contents License" url={DBCL_URL} />.
      </Muted>
      <Muted>
        The data may contain errors or be incomplete, and must not be used for medical purposes.
        Check the packaging if you have an allergy or a medical condition.
      </Muted>
    </Card>
  );
}

/** Short credit shown next to a scanned product, linking to that product's page. */
export function ProductCredit({ barcode }: { barcode: string }) {
  return (
    <Muted style={styles.credit}>
      Nutrition data from{' '}
      <TextLink
        label="Open Food Facts"
        url={`https://world.openfoodfacts.org/product/${encodeURIComponent(barcode)}`}
      />
      , available under the <TextLink label="Open Database License" url={ODBL_URL} />.
    </Muted>
  );
}

const styles = StyleSheet.create({
  link: { textDecorationLine: 'underline' },
  credit: { textAlign: 'center' },
});
