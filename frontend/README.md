# Expo client

Use the root [browser workflow](../README_EN.md) for the verified offline pilot. The same React views use platform-specific controls, a single tab store and secure storage on native. Package identifiers, slug and icons remain unchanged. The project owner and remote build binding are deliberately unset.

## Native verification pending

Use Node 24.12+, PowerShell or a POSIX shell from the repository root. The last three commands require registry access for setup, plus an SDK 54 compatible runtime for interaction.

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

Expo 54, React Native 0.81.5 and React 19.1 are the existing native compatibility baseline. The installer dry run resolves the lock. Full installation, dependency advisories, device builds, platform navigation, font scaling, SecureStore lifecycle and microphone behavior remain unverified. Migrate one SDK at a time using the [Expo upgrade guide](https://docs.expo.dev/workflow/upgrading-expo-sdk-walkthrough/), align packages with each SDK and test both platforms before shipping. No in-app recording. The text field accepts OS keyboard dictation under device settings. There are no recording files, permission prompts, widgets or OS notifications in this build.
