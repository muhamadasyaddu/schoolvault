import type { CapacitorConfig } from '@capacitor/cli';

// Hanya untuk pengembangan di emulator, saat backend lokal masih HTTP.
// Diaktifkan oleh script "build:android-dev". Build rilis TIDAK memakainya.
const isAndroidDev = process.env.SV_ANDROID_DEV === '1';

const config: CapacitorConfig = {
  appId: 'id.sch.informatikautama.schoolvault',
  appName: 'SchoolVault',
  webDir: 'dist',
  android: {
    allowMixedContent: isAndroidDev,
  },
};

export default config;