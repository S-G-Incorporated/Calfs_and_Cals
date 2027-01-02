import { useState } from 'react';

import { backupFileName, createBackup, parseBackup } from '@/lib/backup';
import { pickTextFile, saveTextFile } from '@/lib/backup-file';
import { confirm, notify } from '@/lib/confirm';
import { formatDate, toKey } from '@/lib/dates';
import { type Data, useStore } from '@/lib/store';
import { countWorkouts } from '@/lib/workouts';

import { Button, Muted } from './ui';

const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** "120 food entries, 30 workouts and 14 weigh-ins", so the user can tell it is the right file. */
function describe(data: Data): string {
  const foods = count(data.foods.length, 'food entry', 'food entries');
  const workouts = count(countWorkouts(data, '0000-00-00', '9999-99-99'), 'workout', 'workouts');
  const weights = count(Object.keys(data.weights).length, 'weigh-in', 'weigh-ins');
  return `${foods}, ${workouts} and ${weights}`;
}

/** Saves all data to a file and restores it again, for example on a new phone. */
export function BackupControls() {
  const { data, replaceAll } = useStore();
  // Opening a second share sheet or file picker while one is showing fails.
  const [busy, setBusy] = useState(false);

  const save = async () => {
    setBusy(true);
    const now = Date.now();
    await saveTextFile(backupFileName(now), createBackup(data, now)).catch(() =>
      notify('Could not save the backup', 'Your data has not been changed. Please try again.'),
    );
    setBusy(false);
  };

  const restore = async () => {
    setBusy(true);
    const text = await pickTextFile().catch(() => undefined);
    setBusy(false);
    if (text === null) return;
    if (text === undefined) {
      notify('Could not open the file', 'Your data has not been changed. Please try again.');
      return;
    }

    const backup = parseBackup(text);
    if (!backup.ok) {
      if (backup.reason === 'newer') {
        notify('Update the app first', 'This backup was made with a newer version of Calfs & Cals.');
      } else {
        notify('Not a valid backup', 'Choose a backup file saved from Calfs & Cals. Your data has not been changed.');
      }
      return;
    }

    confirm(
      'Replace all data?',
      `The backup from ${formatDate(toKey(new Date(backup.exportedAt)))} has ${describe(backup.data)}. ` +
        'It replaces everything on this phone, including a workout in progress.',
      'Replace',
      () => {
        replaceAll(backup.data);
        notify('Backup restored', 'Your data is back.');
      },
    );
  };

  return (
    <>
      <Muted>
        Getting a new phone? Save your data to a file, keep it somewhere outside this phone, such as
        your email or cloud storage, and restore it on the new one.
      </Muted>
      <Button label="Save backup" icon="share-outline" disabled={busy} onPress={save} />
      <Button label="Restore backup" icon="download-outline" variant="secondary" disabled={busy} onPress={restore} />
      <Muted>The file is not encrypted. Anyone who has it can read your data.</Muted>
    </>
  );
}
