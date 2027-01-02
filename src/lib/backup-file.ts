import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';

/** Far above any real backup; stops a video picked by mistake from being read into memory. */
const MAX_BYTES = 50_000_000;

/** Writes the text to a file and opens the share sheet, where the user picks where to keep it. */
export async function saveTextFile(name: string, text: string): Promise<void> {
  const file = new File(Paths.cache, name);
  file.create({ overwrite: true });
  await file.write(text);
  await Sharing.shareAsync(
    file.uri,
    Platform.OS === 'ios'
      ? { UTI: 'public.json' }
      : { mimeType: 'application/json', dialogTitle: 'Save backup' },
  );
}

/** Lets the user pick a file and returns its text, or null when they cancel. */
export async function pickTextFile(): Promise<string | null> {
  // Every type is allowed: some file apps don't know .json and would grey the backup out.
  const picked = await File.pickFileAsync({ mimeTypes: '*/*' });
  if (picked.canceled) return null;
  if (picked.result.size > MAX_BYTES) return '';
  return picked.result.text();
}
