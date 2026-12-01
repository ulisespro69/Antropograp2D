import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.antropograp2d.isak',
  appName: 'Antropograp2D',
  webDir: 'dist',
  android: {
    allowMixedContent: false,
    backgroundColor: '#f8fafc',
  },
  ios: {
    contentInset: 'automatic',
    backgroundColor: '#f8fafc',
    scheme: 'Antropograp2D',
  },
  server: {
    androidScheme: 'https',
    iosScheme: 'https',
  },
};

export default config;
