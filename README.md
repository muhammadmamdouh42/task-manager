## Task Manager (Expo Router + React Native)

Lightweight, offline-first task manager with swipe actions, undo, and local persistence. Built with Expo Router and React Native.

## Features

- **Add tasks**: Type in the input and press the plus button or Return.
- **Mark complete/incomplete**:
  - Tap a task row, or
  - **Swipe left** on a task to toggle completion.
- **Delete**:
  - Tap the trash icon, or
  - **Swipe right** on a task to delete.
- **Undo actions**: A toast appears after delete/clear; tap **Undo** within ~2.5s to restore.
- **Completed section**: Collapsible list with a count; optional one-tap **Clear** for all completed tasks (with Undo).
- **Persistent storage**: Tasks are saved locally using AsyncStorage and reloaded on next launch.
- **Smooth animations**: Layout animations for adding/removing/expanding.
- **Theme-aware UI**: Adapts to system light/dark mode.

## Setup and Run

### Prerequisites
- Node.js and npm
- For device/simulator testing: Xcode (iOS) and/or Android Studio (Android), or the Expo Go app

### Install dependencies
```bash
npm install
```

### Start the development server
```bash
npm run start
# or
npx expo start
```

Choose a target from the Expo Dev Tools:
- `npm run ios` – launch iOS Simulator
- `npm run android` – launch Android Emulator
- `npm run web` – run in a web browser

### Useful scripts
- `npm run lint` – lint the project
- `npm run reset-project` – clean starter artifacts (safe to ignore for normal use)

## How to Use
- Type a task and add it with the plus button or Return.
- Tap a task to toggle completion.
- Swipe left to complete/uncomplete; swipe right to delete.
- Expand the **Completed (N)** header to view completed tasks; tap **Clear** to remove all completed (Undo available).

## Project Structure
- `app/index.tsx` – main screen and all task interactions
- `app/_layout.tsx` – navigation stack and theme provider
- `components/ThemedText.tsx`, `components/ThemedView.tsx` – theme helpers
- `constants/Colors.ts` – light/dark palettes
- `hooks/useColorScheme.ts` (+ `.web.ts`) – color scheme hook
- `app.json` – Expo config (icons, splash, web output)

## Third‑party Libraries
- `expo-router` – file‑based routing and navigation
- `@react-navigation/native` – theming provider used by the router
- `react-native-gesture-handler` – `Swipeable` rows for left/right actions
- `react-native-reanimated` – animation engine required by gesture handler and used by the app
- `@react-native-async-storage/async-storage` – local, on‑device persistence for tasks
- `@expo/vector-icons` – Material Icons for add, checkbox, delete
- `expo-status-bar` – status bar control

Note: Other Expo packages are present via the template and configuration (icons, splash screen, linking) even if not directly referenced in app code.

## Notes & Tips
- Data is stored only on the device via AsyncStorage; uninstalling or clearing app data will remove tasks.
- On web, swipe gestures may feel different; you can always use the tap actions.
- If the dev server misbehaves, try clearing the cache: `npx expo start -c`.
