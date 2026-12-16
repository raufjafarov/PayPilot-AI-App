# Expo client

Use the root [browser workflow](../README_EN.md) for the verified offline pilot. The same React views use platform-specific controls, a single tab store and secure storage on native. Package identifiers, slug and icons remain unchanged. The project owner and remote build binding are deliberately unset.

## Native checks and device setup

Use Node 24.12+, PowerShell or a POSIX shell from the repository root. Installation and Expo Doctor require registry access. Interactive testing needs an SDK 58 compatible runtime.

```sh
npm ci
npm ci --prefix frontend
npm run typecheck --prefix frontend
npx expo-doctor frontend
npm run mobile -- export --platform android
npm run mobile -- export --platform ios
npm run mobile
```

The launcher changes to the nested app, starts on localhost and passes a narrow OS and public variable allowlist. No nested dotenv loading or telemetry. Use a simulator or an explicitly configured local connection. Do not use a tunnel. Export is a JS bundle check only. Do not submit the app.

The upgrade resolved SDK 55, 56, 57 and 58 sequentially in an isolated Linux runner. The committed native graph uses Expo 58.1.4, expo-notifications 58.1.12, React Native 0.88.2, React 19.3 and TypeScript 6. CI checks the two platform exports and Expo package compatibility. Device behavior still requires independent testing. Follow the [Expo upgrade guide](https://docs.expo.dev/workflow/upgrading-expo-sdk-walkthrough/) for future migrations. No in-app recording. The text field accepts OS keyboard dictation under device settings. The app does not request microphone access. Use the comparison screen for quick checks. Home-screen widgets are deferred pending native device validation.

## Device reminder

Opt in to one local reminder for the first of next month at 10:00 Baku time. Scheduling replaces the previous reminder for this device. Cancellation needs no permission prompt. The message contains no account or financial details. It is shared across profiles. Test permission denial, replacement, notification delivery and cancellation on Android and iOS before relying on it.
