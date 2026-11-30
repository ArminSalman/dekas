import type { ExpoConfig } from 'expo/config';

const projectId = process.env.EXPO_PUBLIC_EAS_PROJECT_ID;
const config: ExpoConfig = {
  name: 'Dekas Garson',
  slug: 'dekas-waiter',
  version: '0.1.3',
  icon: './assets/icon.png',
  orientation: 'portrait',
  userInterfaceStyle: 'automatic',
  scheme: 'dekas-waiter',
  android: {
    package: 'com.dekas.waiter',
    versionCode: 4,
    adaptiveIcon: { foregroundImage: './assets/adaptive-icon.png', backgroundColor: '#282522' },
    ...(process.env.GOOGLE_SERVICES_JSON ? { googleServicesFile: process.env.GOOGLE_SERVICES_JSON } : {}),
  },
  plugins: [['expo-notifications', { icon: './assets/notification.png', color: '#C84A18' }], './plugins/withShortCmakePaths', './plugins/withDekasSplash'],
  extra: { eas: { projectId: projectId || '737eae3a-6750-4228-bf2e-168953643526' } },
};
export default config;
