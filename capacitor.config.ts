import type { CapacitorConfig } from '@capacitor/cli';

export default {
  appId: 'com.therushcode.portfolio',
  appName: 'TheRushCode',
  webDir: 'frontend/dist-mobile',
  server: { cleartext: false },
} satisfies CapacitorConfig;
