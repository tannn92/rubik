import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.tannn92.cuberescue',
  appName: 'Cube Rescue',
  webDir: 'dist-native',
  backgroundColor: '#171a3a',
  // Chữ trạng thái màu sáng trên nền tối.
  plugins: { SystemBars: { style: 'DARK' } },
};

export default config;
