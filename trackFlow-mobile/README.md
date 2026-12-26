# TrackFlow for Android

The TrackFlow job tracker as a React Native (Expo) app. Everything is stored on the phone; there is no server or account.

The same code also runs in a browser. Backup files are identical to the original web app's, so an export from either one can be imported into the other.

## Run it

The app supports Android 7 and later. You need Node 20+, JDK 17 and the Android SDK (Android Studio installs both of the latter).

    npm install
    npm run android      # phone or emulator; Expo Go won't work, the app has its own native module
    npm run web          # browser

## Build an APK

    npm run build:apk

The file is `android/app/build/outputs/apk/release/app-release.apk`. It is signed with the template's debug key, which is fine for installing it yourself. For the Play Store, sign it with your own key: https://reactnative.dev/docs/signed-apk-android

`android/` is generated from `app.json`, so change settings there. Raise `android.versionCode` for each release.

## Check it

    npm test
    npm run lint

## Where things are

- `src/utils` – rules carried over from the web app: jobs, stages, pitches, email templates, import/export
- `src/platform` – what differs by platform: `x.js` for the browser, `x.native.js` for Android
- `src/ui` – theme and shared components
- `src/features`, `src/screens` – the app itself
- `modules/trackflow-files` – Kotlin module for "Save to device", sharing, opening files and email with an attachment
