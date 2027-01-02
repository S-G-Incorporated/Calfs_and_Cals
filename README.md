# Calfs & Cals

An offline calorie and workout tracker built with Expo (React Native). No login and no server: all data is stored on the phone with AsyncStorage.

## Run

```bash
npm install
npx expo start
```

Scan the QR code with Expo Go, or press `a` / `i` for an Android emulator / iOS simulator.

## Screens

- **Home** is one page with three tabs at the bottom.
  - **Calories** (opens first): today's calories against the daily max, adding food (scan, manual or saved), and the day's log, where entries can be edited.
  - **Training**: workouts this week against the weekly goal, and routines.
  - **Progress**: updating and following body weight, workouts per week, workout history, and calories on earlier days.
- **Profile** holds the target weight plan, body details, BMI, which tab the app opens on, saving all data to a file and restoring it (for example on a new phone), and deleting all data.
- Scanning, editing a routine, a workout in progress, and fixing a past day or workout open on top of these.

## Code

- `src/app/` — routes (Expo Router); `index.tsx` is the home page
- `src/components/ui.tsx` — shared building blocks (sections, fold-out rows, buttons, fields)
- `src/components/calorie-day.tsx` `training.tsx` and `progress.tsx` — the three tabs
- `src/components/charts.tsx` — bar and line charts drawn with `react-native-svg`
- `src/lib/theme.ts` — colours for light and dark mode
- `src/lib/store.tsx` — data model and on-device persistence
- `src/lib/backup.ts` — the backup file format and the checks a file must pass before it is restored
- `src/lib/dates.ts` — date helpers (days are `YYYY-MM-DD` keys in local time)

Check changes with `npx tsc --noEmit` and `npx expo lint`.

## License

The code is released under the [MIT License](LICENSE).

Nutrition data for scanned barcodes comes from [Open Food Facts](https://openfoodfacts.org) and is not covered by the MIT License. The database is available under the [Open Database License (ODbL)](https://opendatacommons.org/licenses/odbl/1.0/), and its individual contents under the [Database Contents License](https://opendatacommons.org/licenses/dbcl/1.0/).
