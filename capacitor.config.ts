// Capacitor configuration for building the Lumina Beauty Android APK
// Run: npm install @capacitor/core @capacitor/cli @capacitor/android
// Then: npm run build && npx cap add android && npx cap sync android

const config = {
  appId: 'id.luminabeauty.commerce',
  appName: 'Lumina Beauty',
  webDir: 'dist',
  bundledWebRuntime: false,
  server: {
    androidScheme: 'https',
  },
  android: {
    backgroundColor: '#FFFCF9',
    allowMixedContent: false,
    captureInput: true,
    webContentsDebuggingEnabled: false,
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 1800,
      launchAutoHide: true,
      backgroundColor: '#FFF8F2',
      androidSplashResourceName: 'splash',
      showSpinner: false,
    },
    StatusBar: {
      style: 'DARK',
      backgroundColor: '#FFF8F2',
      overlaysWebView: false,
    },
    Keyboard: {
      resize: 'body',
      resizeOnFullScreen: true,
    },
  },
};

export default config;
