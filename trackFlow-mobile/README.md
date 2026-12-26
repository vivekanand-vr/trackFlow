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
- `modules/trackflow-files` – Kotlin module for "Save to device", sharing, opening files, email with an attachment, automatic backup, and receiving jobs shared from other apps

## Only in the Android app

These don't change the backup file, so moving data to and from the web still works.

- **Reminders** (`src/utils/reminders.js`): the evening before and an hour before a hiring stage, and when a follow-up is due. They are scheduled with Android each time something changes; nothing runs in the background.
- **Share a job** (`src/utils/sharedJob.js`): TrackFlow appears in other apps' share menus and opens a new application with the link filled in.
- **Automatic backup** (`src/features/autoBackup.js`): saves a copy whenever you leave the app after a change, to one file (such as in Google Drive) or to a folder, where the last 7 are kept.
