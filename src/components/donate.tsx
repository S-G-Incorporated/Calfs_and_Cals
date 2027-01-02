import * as Linking from 'expo-linking';

import { notify } from '@/lib/confirm';

import { Row } from './ui';

// TODO: placeholder. Replace with the real donation page before release.
const DONATE_URL = 'https://example.com/donate';

/** Opens the donation page in the browser. */
export function DonateRow() {
  return (
    <Row
      title="Support the app"
      icon="heart-outline"
      chevron="open-outline"
      onPress={() =>
        void Linking.openURL(DONATE_URL).catch(() =>
          notify('Could not open the page', 'Please try again later.'),
        )
      }
    />
  );
}
