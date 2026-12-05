# Tea Timer

A tea brewing timer for iOS and Android, built with Expo (React Native). Pick a tea, choose **gongfu** (small pot, many short infusions) or **western** (big pot), and the app gives you water temperature, leaf weight for your vessel and a timer for every infusion, including the rinse.

## Features

- **169 built-in teas** across green, white, yellow, oolong, black, pu-erh and dark tea, from China, Japan, Korea, Taiwan, India, Sri Lanka, Nepal, Vietnam, Thailand, Africa and more (`src/data/`).
- **Online lookup**: type 3+ letters in the catalog and teas missing from it are searched on Wikipedia. A result can be added to *My teas*; its category, origin and description come from Wikipedia and its brew times are estimated from that category.
- **Alarm on the lock screen**: each steep schedules a local notification, so it rings even if the app is in the background or the phone is locked. On Android the app can use exact alarms when allowed.
- Per-tea custom infusion times, ±5 s adjustments, vessel size per method, all remembered on the device.
- Light and dark themes.

Brewing values are typical starting points from common vendor and tea-school guides, not measurements. Taste and adjust.

## Run it

```bash
npm install
npx expo start        # then open on a phone with a development build
npm test              # logic tests (catalog sanity, timing, search, lookup)
npm run typecheck
```

`expo-notifications` alarms need a development build (`npx expo run:ios|android` or `npx eas-cli@latest build --profile development`); Expo Go on Android does not support them fully.

## Layout

- `App.tsx`: state, persistence, switching between timer and catalog
- `src/data/`: catalog (`teas.ts` core, `teas-more.ts` extended, `presets.ts` brewing styles)
- `src/lib/`: timer hook, alarms, storage, search, online lookup
- `src/screens/`, `src/components/Cup.tsx`: UI
