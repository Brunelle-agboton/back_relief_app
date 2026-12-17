# Procédure de gestion des incidents de confidentialité

> **CONF-06** · Loi 25 (art. 3.5 à 3.8), RGPD (art. 33 et 34), LPRPDE.
> **Statut : gabarit à valider** par un conseil et par la direction. Les éléments
> `[À COMPLÉTER]` relèvent de l'entreprise. Ce document n'est pas un avis juridique.

## 1. Définition

Est un **incident de confidentialité** tout accès, utilisation ou communication non autorisés
d'un renseignement personnel, ainsi que sa perte ou toute autre atteinte à sa protection.
Exemples pour Back Relief :

- fuite ou exposition de la base de données (comptes, données de santé) ;
- jeton d'accès ou secret (`JWT_SECRET`, mot de passe PostgreSQL) divulgué ;
- accès d'un utilisateur aux données d'un autre (défaut de contrôle d'accès) ;
- envoi de données personnelles à un sous-traitant hors du cadre prévu (Sentry, journaux) ;
- perte d'une sauvegarde ou d'un poste contenant des données.

## 2. Rôles

| Rôle | Personne | Responsabilités |
|---|---|---|
| Responsable de la protection des renseignements personnels (RPRP) | `[À COMPLÉTER — CONF-05]` | Pilote la procédure, décide des notifications, tient le registre |
| Responsable technique | `[À COMPLÉTER]` | Confine, évalue l'étendue technique, corrige |
| Direction | `[À COMPLÉTER]` | Arbitre, valide les communications externes |
| Suppléant du RPRP | `[À COMPLÉTER]` | Remplace le RPRP en cas d'absence |

Toute personne qui constate un incident — salarié, prestataire, ou signalement externe — le
signale **immédiatement** au RPRP : `[À COMPLÉTER : adresse et téléphone d'astreinte]`.

## 3. Déroulé

| Étape | Délai cible | Qui | Action |
|---|---|---|---|
| 1. Signalement | Immédiat | Toute personne | Prévenir le RPRP. Ne rien effacer : conserver journaux et traces. |
| 2. Confinement | Dans l'heure | Responsable technique | Couper l'accès en cause, révoquer les secrets exposés (rotation de `JWT_SECRET` : invalide toutes les sessions), isoler le système. |
| 3. Évaluation | Sous 24 h | RPRP + technique | Quelles données, combien de personnes, depuis quand, quelles conséquences. Évaluer le **risque de préjudice sérieux** (§ 4). |
| 4. Inscription au registre | Sous 24 h | RPRP | Tout incident, même sans risque, est consigné (§ 6). |
| 5. Notifications | Voir § 5 | RPRP, validé par la direction | Autorités et personnes concernées. |
| 6. Correction | Selon gravité | Responsable technique | Corriger la cause, ajouter un test de non-régression. |
| 7. Retour d'expérience | Sous 30 jours | RPRP | Mesures pour éviter la récurrence ; mise à jour de cette procédure. |

## 4. Évaluer le risque de préjudice sérieux

Les données de Back Relief comprennent des **données de santé** (douleurs, hydratation, âge,
sexe, poids, taille) : leur sensibilité est élevée par nature. Critères à documenter :

- sensibilité des renseignements touchés ;
- conséquences appréhendées de leur utilisation (discrimination, atteinte à la réputation,
  préjudice psychologique, usurpation d'identité) ;
- probabilité qu'ils soient utilisés à des fins préjudiciables (données chiffrées ou non,
  accès effectif constaté ou non, récupération possible).

## 5. Notifications

| Destinataire | Quand | Délai | Fondement |
|---|---|---|---|
| **Commission d'accès à l'information du Québec** (formulaire en ligne) | Risque de préjudice sérieux | Avec diligence | Loi 25, art. 3.5 |
| **Personnes concernées** | Risque de préjudice sérieux | Avec diligence | Loi 25, art. 3.5 |
| **CNIL** (si des résidents de l'UE sont touchés) | Sauf risque improbable pour les droits et libertés | **72 heures** au plus après en avoir pris connaissance | RGPD, art. 33 |
| **Personnes concernées dans l'UE** | Risque élevé | Dans les meilleurs délais | RGPD, art. 34 |
| **Commissariat à la protection de la vie privée du Canada** | Risque réel de préjudice grave, si la LPRPDE s'applique | Dès que possible | LPRPDE, art. 10.1 |
| Sous-traitants concernés (OVHcloud, Sentry) | Si l'incident les implique | Sans délai | Contrats de sous-traitance |

> `[À FAIRE VALIDER : applicabilité respective de la Loi 25, de la LPRPDE et du RGPD selon la
> clientèle effectivement servie.]`

L'avis aux personnes indique : la nature de l'incident, les renseignements touchés, les mesures
prises, les mesures qu'elles peuvent prendre (changer leur mot de passe, être vigilantes face à
l'hameçonnage), et le contact du RPRP.

## 6. Registre

Chaque incident est inscrit dans [`REGISTRE-INCIDENTS.md`](REGISTRE-INCIDENTS.md), y compris
ceux qui ne présentent pas de risque de préjudice sérieux. Le registre est conservé **au moins
5 ans** après la date à laquelle l'entreprise a pris connaissance de l'incident
(règlement d'application de la Loi 25), et fourni à la Commission sur demande.

## 7. Révision

Cette procédure est revue une fois par an et après chaque incident.

| Version | Date | Auteur | Modification |
|---|---|---|---|
| 0.1 | 2026-12-17 | — | Gabarit initial (CONF-06) |
