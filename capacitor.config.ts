import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'fr.trainerr.app',
  appName: 'Trainerr',
  webDir: 'dist',
  plugins: {
    CapacitorSQLite: {
      // iOS: in Library, which the Files app never shows (Documents would be shared with it).
      iosDatabaseLocation: 'Library/CapacitorDatabase',
      androidIsEncryption: false,
    },
  },
};

export default config;
