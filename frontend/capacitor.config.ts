import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.khy.quant.mobile',
  appName: 'KHY-Quant',
  webDir: 'dist',
  server: {
    // Point to hosted backend — Android cannot run Express locally.
    // Users can override this via localStorage key 'khy_backend_url'.
    url: 'https://khyquant.top',
    cleartext: true, // Allow HTTP for local network development
  },
  plugins: {
    SplashScreen: {
      launchAutoHide: true,
      androidSplashResourceName: 'splash',
      showSpinner: true,
      spinnerColor: '#409eff',
    },
    StatusBar: {
      style: 'DARK',
      backgroundColor: '#1f2d3d',
    },
  },
  android: {
    allowMixedContent: true,
    captureInput: true,
    webContentsDebuggingEnabled: false,
  },
};

export default config;
