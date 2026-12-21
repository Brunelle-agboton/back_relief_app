const { AndroidConfig, withAndroidManifest } = require('expo/config-plugins');

/**
 * Conserve la gestion historique du bouton retour en ciblant l'API 36.
 *
 * À partir de `targetSdkVersion` 36, Android 16 active le retour prédictif et
 * n'appelle plus `Activity.onBackPressed()`, dont dépend React Native 0.79 : le
 * bouton retour fermerait l'app au lieu de revenir à l'écran précédent.
 *
 * À retirer lors du passage à Expo SDK 54+, qui gère ce réglage lui-même
 * (`android.predictiveBackGestureEnabled`).
 */
module.exports = function withLegacyBackHandling(config) {
  return withAndroidManifest(config, (mod) => {
    const application = AndroidConfig.Manifest.getMainApplicationOrThrow(mod.modResults);
    application.$['android:enableOnBackInvokedCallback'] = 'false';
    return mod;
  });
};
