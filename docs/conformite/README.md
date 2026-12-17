# Conformité — V1

Suivi des points bloquants de conformité (brief du 17/12/2026, issu de l'audit §5). Périmètre
V1 : service de suivi personnel, **sans intervention de professionnel de santé**
(téléconsultation et espace praticien désactivés). Ce dossier n'est pas un avis juridique.

| # | Point | État | Reste à faire |
|---|---|---|---|
| CONF-01 | Consentement et CGU à l'inscription | **Fait** (code, migration, tests) | — |
| CONF-02 | Suppression de compte | **Fait** (cascade en base, écran, page web `/legal/suppression-compte`, test d'intégration) | Déclarer l'URL dans la fiche Google Play |
| CONF-03 | Politique de confidentialité et CGU | **Projets publiés** sous `/legal/` | Relecture par un conseil ; compléter les `[À COMPLÉTER]` ; retirer le bandeau « Projet » ; déclarer l'URL dans les deux fiches |
| CONF-04 | Avertissement médical | **Fait** (premier lancement, réglages, exercices, `/legal/avertissement`) | Relire les **images** des articles et les fiches store (texte non vérifiable par recherche) |
| CONF-05 | Responsable Loi 25 | **Décision à prendre** | [RESPONSABLE-PROTECTION-RENSEIGNEMENTS.md](RESPONSABLE-PROTECTION-RENSEIGNEMENTS.md) |
| CONF-06 | Procédure et registre d'incidents | **Gabarits** | Nommer les responsables ; valider les délais ; [procédure](PROCEDURE-INCIDENT-CONFIDENTIALITE.md), [registre](REGISTRE-INCIDENTS.md) |
| CONF-07 | Registre des traitements, DPA | **Gabarit** | Valider ; **signer et archiver les DPA** OVHcloud et Sentry ; [registre](REGISTRE-TRAITEMENTS.md) |

## Décisions attendues de l'entreprise

Elles conditionnent la publication des textes légaux :

1. identité de l'éditeur (dénomination, adresse, numéro d'entreprise) ;
2. responsable Loi 25 et adresse de contact (CONF-05) ;
3. âge minimum d'utilisation ;
4. durées de conservation : comptes inactifs, sauvegardes, journaux ;
5. région d'hébergement Sentry et garanties de transfert ;
6. droit applicable et clause de responsabilité (à faire valider par le conseil).

## Adresses publiques des textes légaux

La **référence** est `backend/public/legal/`, servie par l'API sous `/legal/` :
`/legal/confidentialite`, `/legal/cgu`, `/legal/avertissement`, `/legal/suppression-compte`.

GitHub Pages en publie une **copie à l'identique** (`scripts/build-legal-pages.sh`,
workflow `pages.yml`), qui fournit une adresse stable indépendante de l'hébergement de l'API.
L'ancienne adresse `privacy-policy.html` y redirige vers la politique de référence. Rien d'autre
n'est publié : en particulier, jamais ce dossier `docs/`.

Pour que le formulaire de suppression fonctionne aussi sur la copie GitHub Pages :
- variable de dépôt `LEGAL_API_BASE_URL` = URL publique de l'API ;
- côté API, `CORS_ORIGINS` doit inclure l'origine GitHub Pages
  (`https://<compte>.github.io`).

Sans cela, le formulaire y est masqué et la page renvoie vers l'application.

## Avant de soumettre aux stores

- [ ] Aucune mention `[À COMPLÉTER]`, `[À DÉCIDER]` ni bandeau « Projet » dans `backend/public/legal/`
  ```bash
  grep -rnE "À COMPLÉTER|À DÉCIDER|À FAIRE VALIDER|PROJET" backend/public/legal/   # doit ne rien renvoyer
  ```
- [ ] Version des textes mise à jour (`data-legal-version` + `legal-versions.ts`) si leur contenu a changé
- [ ] URL publiques déclarées : politique de confidentialité (les deux stores), suppression de compte (Google Play) — l'adresse de l'API ou celle de GitHub Pages, pas une autre copie
- [ ] Aucune capture d'écran du parcours praticien (« prendre rendez-vous pour un court entretien en visioconférence »)
- [ ] Fiches store relues : aucune allégation de diagnostic, de traitement ou de guérison
