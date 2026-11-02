import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'fr.racine.app',
  appName: 'Racine',
  webDir: 'dist',
  plugins: {
    // Barre d'etat : silhouette blanche du logo (Android n'y garde que la
    // forme), teintee du bleu Racine. Le grand logo en couleur est pose par
    // notification (lib/telephone.ts).
    LocalNotifications: {
      smallIcon: 'ic_stat_racine',
      iconColor: '#0265C8',
    },
  },
};

export default config;
