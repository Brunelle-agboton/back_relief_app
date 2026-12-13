# Pack vidéos des pauses actives (BackRelief Play)

13 pauses (mur, chaise, bureau et mixtes), 3 exercices chacune, 39 vidéos d'1 minute.

## Contenu
- `pauses.json` : la liste des pauses, l'ordre des exercices, les fichiers, les durées et les consignes.
- `<Pause>/` : pour chaque exercice une vidéo `.mp4` et son aperçu `.jpg`, plus `textes-accessibilite.json` (titre, consignes, texte alternatif pour le lecteur d'écran).

## Format
- MP4 H.264, 1080x1440 (3:4), 30 i/s, sans son, environ 3,5 Mo par vidéo.
- L'anneau de temps, l'encadré « Ensuite », le 3-2-1 et le zoom sont déjà dans les vidéos. L'app n'a rien à dessiner par-dessus.
- Pas de flash dangereux : tous les fichiers passent le contrôle (moins de 3 flashs par seconde, pas de rouge saturé).

## Intégration conseillée
1. Lire les exercices dans l'ordre de `pauses.json`, un par un, sans boucle. À la fin d'une vidéo, lancer la suivante.
2. Afficher le `.jpg` pendant le chargement, puis la vidéo en « contain » sur fond crème #F4F1EA.
3. Précharger la vidéo suivante pendant les 10 dernières secondes, pour que le zoom s'enchaîne sans écran noir.
4. Lecture muette, sans plein écran forcé, avec boutons Pause et Passer (ISO 9241-110 : l'utilisateur garde le contrôle).
5. Donner au lecteur d'écran le `titre` puis le `texte_alternatif` de `textes-accessibilite.json` (WCAG 2.2 AA, 1.2.1).
6. Respecter « Réduire les animations » du téléphone : dans ce cas, montrer l'aperçu et les consignes en texte, et démarrer la vidéo seulement si la personne appuie sur Lecture.

Dossier dans le dépôt : `front-client/assets/videos/pausesActives/`. Pour la lecture, `expo-video` (`npx expo install expo-video`) convient à Expo 53.
