import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { useEffect, useState } from 'react';

import { HEALTH_DISCLAIMER_STORAGE_KEY } from '@/constants/healthDisclaimer';

import { HealthDisclaimerSheet } from './HealthDisclaimerSheet';

/**
 * CONF-04 : affiche l'avertissement santé au premier lancement, quel que soit
 * l'écran de départ — nouvel utilisateur comme utilisateur déjà connecté qui
 * met l'application à jour. Il reste consultable ensuite depuis les réglages.
 *
 * Fermer la feuille vaut prise de connaissance : l'avertissement doit avoir été
 * présenté, il n'a pas à bloquer l'application.
 */
export function HealthDisclaimerGate() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    let cancelled = false;
    AsyncStorage.getItem(HEALTH_DISCLAIMER_STORAGE_KEY)
      .then((acknowledged) => {
        if (!cancelled && !acknowledged) setVisible(true);
      })
      // Stockage illisible : mieux vaut présenter l'avertissement une fois de
      // trop que jamais.
      .catch(() => {
        if (!cancelled) setVisible(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const acknowledge = () => {
    setVisible(false);
    AsyncStorage.setItem(HEALTH_DISCLAIMER_STORAGE_KEY, new Date().toISOString()).catch(() => {});
  };

  return <HealthDisclaimerSheet visible={visible} onAcknowledge={acknowledge} />;
}
