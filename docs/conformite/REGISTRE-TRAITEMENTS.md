# Registre des activités de traitement

> **CONF-07** · RGPD, art. 30. Établi à partir du code de l'application (décembre 2026).
> **Statut : gabarit à valider.** À tenir à jour à chaque nouvelle donnée collectée ou
> nouveau sous-traitant.

## Responsable du traitement

| | |
|---|---|
| Entité | `[À COMPLÉTER : dénomination, forme, adresse, numéro d'entreprise]` |
| Représentant légal | `[À COMPLÉTER]` |
| Responsable de la protection des renseignements personnels | `[À COMPLÉTER — CONF-05]` |
| Représentant dans l'UE (RGPD art. 27), si des résidents de l'UE sont servis | `[À DÉCIDER]` |

## Traitements

### T1 — Gestion des comptes

| | |
|---|---|
| Finalité | Création, authentification et sécurité des comptes |
| Personnes concernées | Utilisateurs de l'application |
| Données | Nom d'utilisateur, adresse e-mail, mot de passe haché (bcrypt), rôle, version de jeton, date de confirmation de l'adresse, empreinte des codes envoyés par e-mail |
| Base légale | Exécution du contrat (CGU) |
| Destinataires | Équipe technique habilitée |
| Conservation | Durée de vie du compte ; suppression immédiate à la suppression du compte |
| Code | `backend/src/modules/user`, `backend/src/modules/auth` |

### T2 — Suivi de santé et de bien-être

| | |
|---|---|
| Finalité | Adapter les pauses actives, afficher le suivi personnel |
| Personnes concernées | Utilisateurs |
| Données | **Données de santé** (RGPD art. 9) : âge, sexe, poids, taille ; relevés de douleur (zone, intensité, description, moment) ; hydratation. Habitudes : temps assis, niveau d'activité |
| Base légale | **Consentement explicite** (art. 9.2.a), recueilli à l'inscription par une case distincte, preuve conservée (date et version) |
| Destinataires | Aucun en dehors de l'utilisateur ; aucun professionnel de santé n'intervient en V1 |
| Conservation | Durée de vie du compte ; suppression par cascade en base à la suppression du compte |
| Code | `backend/src/modules/health`, `user.entity.ts` |

### T3 — Historique d'usage et rappels

| | |
|---|---|
| Finalité | Compteurs du jour, série de jours, statistiques ; programmation des rappels |
| Données | Pauses démarrées et terminées, réglages des rappels |
| Base légale | Exécution du contrat |
| Conservation | Durée de vie du compte |
| Code | `backend/src/modules/activity`, `backend/src/modules/summary` |

### T4 — Preuve du consentement

| | |
|---|---|
| Finalité | Démontrer le recueil du consentement (RGPD art. 7.1) |
| Données | Date et version des CGU, de la politique et du consentement santé acceptés |
| Base légale | Obligation légale |
| Conservation | Durée de vie du compte `[À FAIRE VALIDER : conservation au-delà, à titre probatoire ?]` |

### T5 — Sécurité et journaux techniques

| | |
|---|---|
| Finalité | Sécurité, détection des abus, diagnostic |
| Données | Adresse IP, date, user-agent, chemin et code de réponse. En-têtes d'authentification expurgés |
| Base légale | Intérêt légitime |
| Conservation | `[À COMPLÉTER]` |
| Code | `backend/src/common/logging/logger.config.ts` |

### T6 — Supervision des erreurs de l'application

| | |
|---|---|
| Finalité | Corriger les plantages |
| Données | Type d'erreur, appareil, version. Identifiants, e-mails, corps de requête et journaux retirés avant envoi |
| Base légale | Intérêt légitime |
| Destinataire | Sentry (sous-traitant) |
| Transfert hors Québec / UE | Oui — `[À COMPLÉTER : région Sentry et garanties, ex. clauses contractuelles types]` |
| Code | `front-client/utils/sentry.ts` |

## Sous-traitants

| Sous-traitant | Service | Localisation des données | Contrat (DPA) |
|---|---|---|---|
| OVHcloud | Hébergement de l'API et de la base | Beauharnois, Québec | `[À ARCHIVER : DPA signé, date]` |
| `[À COMPLÉTER : fournisseur SMTP]` | Envoi des codes par e-mail (reçoit l'adresse e-mail) | `[À COMPLÉTER]` | `[À ARCHIVER : DPA signé, date]` |
| Sentry (Functional Software, Inc.) | Supervision des erreurs | `[À COMPLÉTER]` | `[À ARCHIVER : DPA signé, date]` |

Les DPA signés sont archivés `[À COMPLÉTER : emplacement — hors de ce dépôt s'ils contiennent
des informations contractuelles confidentielles]`.

## Mesures de sécurité

Chiffrement des échanges (HTTPS) ; mots de passe hachés ; contrôle d'accès par jeton et
vérification de propriété sur chaque ressource ; révocation des jetons ; validation des
entrées ; limitation de débit ; données de santé supprimées par cascade en base ; journaux
expurgés ; aucun secret versionné.

| Version | Date | Modification |
|---|---|---|
| 0.1 | 2026-12-17 | Gabarit initial (CONF-07) |
