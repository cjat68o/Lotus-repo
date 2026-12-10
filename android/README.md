# The Hive for Android

A Capacitor wrapper around the Hive command deck. The APK opens the deck
in a WebView, so The Hive runs on your phone like a real app.

## How it works

The command deck is a small Node server (`apps/command-deck`). The APK
loads it from the machine that runs the deck. The bundled web files are
the offline fallback page.

## Build it

Requirements: Node 20+, JDK 17, Android SDK (API 34), Gradle 8.11.

1. Run the command deck on a machine on the same network as the phone:

   ```sh
   npm start
   # The deck runs at http://localhost:8787 — note the machine's LAN address.
   ```

2. Point the app at the deck. Edit `capacitor.config.ts`:

   ```ts
   server: {
     url: 'http://192.168.1.10:8787',
     cleartext: true,
   }
   ```

   Use the machine's LAN address, not `localhost` — `localhost` on the
   phone means the phone itself.

3. Install the wrapper dependencies and sync:

   ```sh
   npm install
   npx cap sync android
   ```

4. Build the release APK:

   ```sh
   cd android
   ./gradlew assembleRelease
   ```

   The APK is at `android/app/build/outputs/apk/release/app-release.apk`.

5. Sign it before distributing (a debug APK installs fine for personal
   use, but a release APK needs a signing key):

   ```sh
   keytool -genkey -v -keystore hive-release.keystore -alias hive \
     -keyalg RSA -keysize 2048 -validity 10000
   ```

   Then add the keystore to `android/app/build.gradle` under
   `signingConfigs`, or sign with `apksigner` after the build.

## Install it on the phone

1. Download the APK from the GitHub Release for this repo.
2. Open it on the phone. Android asks to allow installing from that
   source — allow it once.
3. Open **The Hive**. It loads the command deck from the URL in
   `capacitor.config.ts`. The deck machine must be on and reachable.

## Notes

- The deck keeps its state in `apps/command-deck/data/hive-state.json`
  on the machine that runs it — the APK itself stores nothing.
- The APK needs no account, no sign-in, and no payment. The Hive's
  guardrails apply in the app exactly as they do on the server.
