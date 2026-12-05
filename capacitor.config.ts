import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.antropograp2d.isak',
  appName: 'Antropograp2D',
  webDir: 'dist',
  android: {
    allowMixedContent: false,
    backgroundColor: '#ffffff',
  },
  ios: {
    contentInset: 'automatic',
    backgroundColor: '#ffffff',
    scheme: 'Antropograp2D',
  },
  server: {
    androidScheme: 'https',
    iosScheme: 'https',
  },
};

export default config;
