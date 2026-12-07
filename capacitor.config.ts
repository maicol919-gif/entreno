import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  appId: 'com.maycol.entreno.beta',
  appName: 'Entreno Beta',
  webDir: 'dist-ios',
  plugins: {
    LocalNotifications: {
      presentationOptions: [],
    },
  },
}

export default config
