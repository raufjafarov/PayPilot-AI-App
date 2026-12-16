# Expo client

Use the root [browser workflow](../README_EN.md) for the verified offline pilot. The same React views use platform-specific controls, a single tab store and secure storage on native. Package identifiers, slug and icons remain unchanged. The project owner and remote build binding are deliberately unset.

## Native verification pending

Use Node 24.12+, PowerShell or a POSIX shell from the repository root. The last three commands require registry access for setup, plus an SDK 58 compatible runtime for interaction.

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

The upgrade resolved SDK 55, 56, 57 and 58 sequentially in an isolated Linux runner. The committed native graph uses Expo 58.0.26, React Native 0.88.1, React 19.3 and TypeScript 6. CI checks the two platform exports and Expo package compatibility. Device behavior still requires independent testing. Follow the [Expo upgrade guide](https://docs.expo.dev/workflow/upgrading-expo-sdk-walkthrough/) for future migrations. No in-app recording. The text field accepts OS keyboard dictation under device settings. There are no recording files, permission prompts, widgets or OS notifications in this build.
