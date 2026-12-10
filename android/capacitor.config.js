// The Hive for Android.
//
// The command deck is a small Node server (see apps/command-deck). The APK
// is a WebView wrapper around it: point `server.url` at the machine that
// runs the deck, on the same network as the phone. The bundled web files
// in apps/command-deck/public are used as the offline fallback page.
//
// Example: the deck runs on a laptop at 192.168.1.10, port 8787.
//   server: { url: 'http://192.168.1.10:8787', cleartext: true }
const config = {
  appId: 'com.thehive.app',
  appName: 'The Hive',
  webDir: '../apps/command-deck/public',
  // The Capacitor project lives in android/ itself, so the platform
  // directory is this folder, not a nested android/ inside it.
  android: { path: '.' },
  server: {
    // Set this to the URL of your running command deck before building.
    // url: 'http://192.168.1.10:8787',
    cleartext: true,
  },
};

module.exports = config;
