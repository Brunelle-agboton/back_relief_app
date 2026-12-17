# Brief de correction — Conformité V1 (points bloquants de §5)

> **Destinataire** : session de développement.
> **Source** : `docs/AUDIT-ARCHITECTURE-DEPLOIEMENT.md` §5 (Conformité — Canada et France), recompilé le 17/12/2026 contre le code de `8fc41b8`.
> **Statut des constats** : chacun a été **vérifié dans le code**, références de fichiers à l'appui. Ce document n'est pas un avis juridique ; les rédactions de textes légaux doivent être relues par un conseil.

---

## 0. Périmètre

### Ce qui est hors périmètre de ce premier déploiement

La visioconférence et tout ce qui en dépend **ne sont pas livrés en V1**. Vérifié dans `front-client/config/featureFlags.ts` :

```
teleconsultation:  false
asyncConsultation: false
proMessaging:      false
proDashboard:      false
proAgenda:         false
proProfile:        false
```

Le bloc « Mon prochain rendez-vous » de `front-client/app/(tabs)/my-space.tsx:41` est bien conditionné à `isEnabled('teleconsultation')`, et aucun écran ne mène à `app/(auth)/register-pro/`. **La V1 est donc un service de suivi personnel, sans intervention de professionnel de santé.**

### Ce que cela retire de §5 — à ne pas traiter

| Exigence | Pourquoi elle tombe |
|---|---|
| **Certification HDS** (art. L1111-8 CSP) | N'est déclenchée que par un contexte de prévention, diagnostic ou soin avec intervention d'un professionnel. Sans téléconsultation ni prise de rendez-vous, la V1 n'y est pas. **Aucune certification à obtenir.** |
| **EFVP Loi 25** (transfert hors Québec) | Sans objet : l'hébergement retenu est à **Beauharnois, au Québec**. Les données ne sortent pas de la province. |
| **Deux cellules régionales** (Canada + EEE) | Nécessaires seulement en contexte de soin. Une seule région suffit. |
| **SEC-13** — autorisation des salons WebRTC | Sort du P0 : la signalisation n'est pas exposée. |
| **Serveur TURN** | Idem. |

### Deux réserves à garder en tête

1. **Les feature flags ne masquent que l'interface.** L'API expose toujours `appointment`, `availability`, `practitioner-profile` et `practitioner-diplome` — routes authentifiées, mais vivantes. Un audit externe regarde le service, pas seulement l'app. Si une revue de conformité stricte est attendue, il faudra soit retirer ces modules de `AppModule` pour la V1, soit les placer derrière un garde serveur qui lit la même source de vérité que les flags. **Ce n'est pas bloquant pour la publication** — c'est une décision à prendre consciemment.
2. **`app/(auth)/register-pro/step-meet-tantely.tsx:124`** contient la phrase « merci de prendre rendez-vous pour un court entretien en visioconférence ». Ce parcours n'est pas atteignable, mais la chaîne existe dans le binaire. À vérifier qu'elle n'apparaît dans aucune capture d'écran soumise aux stores.

---

## 1. Points bloquants, par ordre d'exécution recommandé

### CONF-01 — Aucune base légale n'est recueillie *(bloquant : RGPD art. 6 et 9, PIPEDA, Loi 25)*

**Constat vérifié.** L'inscription collecte **âge, sexe, poids et taille** (`front-client/app/(auth)/register/step1.tsx`, `step2.tsx`) — des données de santé au sens de l'art. 9 du RGPD. Or :

- aucune case d'acceptation des CGU n'existe dans le parcours ;
- aucun consentement explicite au traitement de données de santé n'est demandé ;
- le seul consentement recueilli concerne les rappels (`step3.tsx:88`), ce qui ne couvre pas le traitement des données elles-mêmes.

**C'est le point le plus grave de §5 : le traitement n'a aujourd'hui aucune base légale documentée.**

**À faire.**

1. Ajouter à la dernière étape d'inscription **deux cases distinctes, non pré-cochées** :
   - acceptation des CGU et de la politique de confidentialité (liens cliquables vers les deux écrans) ;
   - consentement explicite et séparé au traitement des données de santé, avec une formulation qui nomme les catégories concernées (douleur, hydratation, mensurations).
   - Le composant `front-client/components/ui/Checkbox.tsx` existe déjà et convient.
2. Persister la **preuve** du consentement côté API, pas seulement un booléen : date, version du document accepté, et nature du consentement. Ajouter les colonnes sur `User` (`backend/src/modules/user/entities/user.entity.ts`) via une **nouvelle migration** dans `backend/src/database/migrations/`.
3. Ajouter les champs correspondants à `CreateUserDto` et les rendre obligatoires (`@IsBoolean()` + `@Equals(true)`), de sorte que le refus soit rejeté par le `ValidationPipe` déjà actif.

**Critère d'acceptation.**
- Impossible de créer un compte sans cocher les deux cases.
- `POST /user/register` renvoie **400** si un consentement manque ou vaut `false`.
- La version du document acceptée est lisible en base pour un compte créé.
- Un test couvre le refus et l'acceptation.

---

### CONF-02 — La suppression de compte est cassée en base *(bloquant : Apple Guideline 5.1.1(v), RGPD art. 17, Loi 25)*

**Constat vérifié — et plus grave que ce que l'audit indiquait.** La route existe et est correctement gardée (`backend/src/modules/user/user.controller.ts`, `@Delete(':id')` + `assertSelfOrAdmin`), mais `UserService.remove()` (`user.service.ts:167`) appelle `usersRepository.remove(user)` sans rien supprimer en amont.

Or la migration initiale crée **12 clés étrangères, dont 10 en `ON DELETE NO ACTION`** :

```
$ grep -o 'ON DELETE [A-Z ]*' backend/src/database/migrations/*InitialSchema.ts | sort | uniq -c
      2 ON DELETE CASCADE ON UPDATE NO ACTION
     10 ON DELETE NO ACTION ON UPDATE NO ACTION
```

Seules `practitioner_profile → user` et `practitioner_diplome → practitioner_profile` cascadent. **Six clés étrangères pointent vers `user` sans cascade**, dont les quatre qui portent les données de santé :

| Table | Colonne | Règle actuelle | Règle attendue | Entité / ligne |
|---|---|---|---|---|
| `pain_record` | `userId` | `NO ACTION` | **`CASCADE`** | `health.entity.ts:16` |
| `hydration_record` | `userId` | `NO ACTION` | **`CASCADE`** | `health.entity.ts:45` |
| `activity` | `userId` | `NO ACTION` | **`CASCADE`** | `activity.entity.ts:22` |
| `notification` | `userId` | `NO ACTION` | **`CASCADE`** | `notification.entity.ts:24` |
| `appointments` | `patient_id` | `NO ACTION` | **`CASCADE`** | `appointment.entity.ts:26` |
| `appointments` | `cancelled_by` | `NO ACTION` | **`SET NULL`** (colonne déjà `nullable: true`) | `appointment.entity.ts:59` |

**Conséquence : dès qu'un utilisateur a saisi une seule douleur, un verre d'eau ou reçu une notification, `DELETE /user/:id` échoue sur une violation de contrainte d'intégrité et renvoie 500.** La suppression de compte ne fonctionne pas. Ce n'est pas un écran manquant, c'est une route non fonctionnelle.

**À faire.**

1. **Une migration** qui reprend les six contraintes du tableau ci-dessus (`DROP CONSTRAINT` puis `ADD CONSTRAINT` avec la bonne règle), **et** l'alignement des décorateurs `@ManyToOne` correspondants, pour que le schéma et les entités ne divergent pas.
2. **Écran « Supprimer mon compte »** dans les réglages (`front-client/app/screens/mine.tsx`), avec confirmation explicite et déconnexion immédiate.
3. **Page web de suppression** à une URL publique : Google Play exige un parcours de suppression accessible **hors de l'application**.

**Critère d'acceptation.**
- Un test d'intégration crée un utilisateur, lui ajoute un relevé de douleur, une activité et une notification, appelle `DELETE /user/:id` et vérifie **204** puis l'absence de toute ligne résiduelle dans les quatre tables.
- La suppression est atteignable en trois interactions au plus depuis les réglages.
- L'URL web de suppression est servie et documentée pour la fiche Play.

---

### CONF-03 — Politique de confidentialité et CGU inexistantes *(bloquant : les deux stores, RGPD art. 13, Loi 25)*

**Constat vérifié.** `front-client/app/screens/mine.tsx:78-79` affiche deux lignes « Bientôt » :

```tsx
<SettingRow label="CGV et mentions légales" value="Bientôt" />
<SettingRow label="Politique de confidentialité" value="Bientôt" last />
```

Les deux stores exigent une **URL publique** de politique de confidentialité dans la fiche. Aucun des deux documents n'existe.

**À faire.** Rédiger les deux documents et les rendre accessibles **à la fois** dans l'app et à une URL publique. La politique doit au minimum couvrir :

- les catégories de données, en nommant explicitement les **données de santé** (douleur, hydratation, âge, sexe, poids, taille) ;
- les finalités et la base légale de chacune ;
- la durée de conservation ;
- les sous-traitants : **OVHcloud (Beauharnois, Québec)** pour l'hébergement, **Sentry** pour la supervision des erreurs — ce dernier impliquant un transfert hors Québec, à mentionner ;
- les droits et la façon concrète de les exercer, avec un contact qui répond ;
- l'identité et les coordonnées du responsable de la protection des renseignements personnels (voir CONF-05).

**Critère d'acceptation.** Les deux écrans sont atteignables depuis les réglages, les deux URL publiques répondent, et plus aucune mention « Bientôt » ne subsiste.

---

### CONF-04 — Aucun avertissement médical *(bloquant : positionnement MDR 2017/745, revue store)*

**Constat vérifié.** Recherche de « professionnel de santé », « avis médical », « ne remplace pas », « consultez un » dans `front-client/app/` et `front-client/components/` : **aucune occurrence**.

C'est doublement problématique. Les équipes de revue des stores sont attentives aux applications de santé sans mise en garde. Et surtout, **toute allégation de diagnostic ou de traitement ferait basculer l'application dans le champ du règlement (UE) 2017/745 sur les dispositifs médicaux**, avec marquage CE à la clé — une charge réglementaire sans commune mesure avec le reste de ce document.

**À faire.**

1. Afficher un avertissement au premier lancement, et le rendre consultable ensuite : l'application est un outil de **prévention et de bien-être**, elle ne pose pas de diagnostic, ne remplace pas un avis médical, et il convient de consulter un professionnel en cas de douleur persistante ou aiguë.
2. Rappeler l'avertissement dans la bibliothèque d'exercices et les pauses actives.
3. **Relire tout le vocabulaire de l'interface et des fiches store** pour en retirer toute formulation de diagnostic ou de traitement. Rester sur le registre de la prévention, du soulagement et du bien-être.

**Critère d'acceptation.** L'avertissement apparaît au moins une fois dans le parcours d'un nouvel utilisateur ; aucune chaîne de l'interface n'affirme diagnostiquer, traiter ou guérir.

---

### CONF-05 — Responsable de la protection des renseignements personnels non désigné *(bloquant : Loi 25)*

**Constat vérifié.** Aucune mention dans le dépôt.

La Loi 25 impose de **désigner** un responsable et de **publier** son titre et ses coordonnées. À défaut de désignation explicite, la fonction revient de plein droit à la personne ayant la plus haute autorité dans l'entreprise.

**À faire.** Décision de l'entreprise, pas du code : désigner la personne, puis publier nom ou fonction, adresse de courriel et moyen de contact dans la politique de confidentialité et sur le site.

**Critère d'acceptation.** La section existe dans la politique et nomme une personne effectivement joignable.

---

### CONF-06 — Procédure d'incident de confidentialité absente *(Loi 25, RGPD art. 33-34)*

**À faire.** Produire un document versionné dans `docs/` décrivant : qui constate, qui décide, sous quel délai, et vers qui notifier — **Commission d'accès à l'information du Québec**, **CNIL** le cas échéant, et les personnes concernées. Tenir un registre des incidents, obligatoire au Québec.

**Critère d'acceptation.** Le document existe, nomme des responsables et des délais.

---

### CONF-07 — Registre des traitements et contrats de sous-traitance

**À faire.** Registre des activités de traitement (RGPD art. 30) et contrats de sous-traitance signés avec **OVHcloud** et **Sentry**. OVHcloud fournit un DPA en français, ce qui est l'un des motifs du choix de l'hébergeur.

**Critère d'acceptation.** Registre versionné dans `docs/`, DPA archivés.

---

## 2. Un point de §5 qui n'est PAS bloquant — ne pas le traiter maintenant

### Loi 96 et marché anglophone

§5 présentait l'absence d'internationalisation comme un risque de conformité. **Correction après vérification : ce n'est pas un blocage pour la V1.**

La Loi 96 exige que le français soit disponible et d'une qualité **au moins équivalente** aux autres langues. L'application étant intégralement en français, sans aucune bibliothèque i18n ni fichier de traduction, **l'exigence est satisfaite par défaut aujourd'hui**.

Ce qui est fermé, c'est le **marché canadien anglophone** — une question commerciale, pas réglementaire. Le point redeviendra sensible le jour où une version anglaise sera ajoutée : il faudra alors que le français reste au moins équivalent, jamais une traduction de second rang.

**À faire maintenant : rien.** Ne pas livrer d'anglais partiel en V1 : un anglais incomplet serait pire que pas d'anglais du tout au regard de la Loi 96.

---

## 3. Résumé exécutable

| # | Point | Nature | Bloquant pour |
|---|---|---|---|
| CONF-01 | Consentement et CGU à l'inscription | Code (front + back + migration) | Publication, RGPD, Loi 25 |
| CONF-02 | Suppression de compte cassée en base | **Code — bug, pas un manque** | Apple 5.1.1(v), Play, RGPD art. 17 |
| CONF-03 | Politique de confidentialité et CGU | Rédaction + 2 écrans + 2 URL | Les deux stores |
| CONF-04 | Avertissement médical et vocabulaire | Code + relecture éditoriale | Revue store, périmètre MDR |
| CONF-05 | Responsable Loi 25 désigné et publié | Décision d'entreprise | Loi 25 |
| CONF-06 | Procédure et registre d'incidents | Documentation | Loi 25, RGPD |
| CONF-07 | Registre des traitements, DPA | Documentation + contrats | RGPD art. 30 |

**Ordre conseillé** : CONF-02 d'abord — c'est un bug, il est isolé et testable. Puis CONF-01, qui touche la même migration et le même DTO. CONF-03 à CONF-07 sont parallélisables et ne dépendent pas du code.

### Ce qu'il ne faut surtout pas faire

- Activer `teleconsultation` ou `proDashboard` : cela ferait entrer la V1 dans le champ HDS et rouvrirait SEC-13.
- Ajouter un avertissement qui promet un résultat thérapeutique : cela produirait l'effet inverse et rapprocherait du champ MDR.
- Livrer une version anglaise partielle.
- Supprimer les données de santé « à la main » dans le service plutôt que par cascade en base : la cohérence doit être garantie par le schéma, pas par du code applicatif qu'un autre chemin de suppression contournerait.
