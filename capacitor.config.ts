import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'suryashakti.app',
  appName: 'Surya Shakti',
  webDir: 'dist',
  server: {
    hostname: '127.0.0.1',
    androidScheme: 'http'
  }
};

export default config;
