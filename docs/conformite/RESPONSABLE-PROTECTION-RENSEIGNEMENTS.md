# Responsable de la protection des renseignements personnels

> **CONF-05** · Loi 25. **Décision de l'entreprise — à prendre.**

La Loi 25 impose de **désigner** une personne responsable et de **publier** son titre et ses
coordonnées. À défaut de désignation écrite, la fonction revient de plein droit à la personne
ayant la plus haute autorité dans l'entreprise.

## Décision

| | |
|---|---|
| Personne désignée | `[À COMPLÉTER : nom]` |
| Titre / fonction | `[À COMPLÉTER]` |
| Adresse de courriel publiée | `[À COMPLÉTER — doit être lue et recevoir une réponse sous 30 jours]` |
| Adresse postale | `[À COMPLÉTER]` |
| Date de la délégation écrite | `[À COMPLÉTER]` |
| Signataire de la délégation | `[À COMPLÉTER : personne ayant la plus haute autorité]` |

## Où publier ces coordonnées

Une fois la décision prise, remplacer les mentions `[À COMPLÉTER — CONF-05]` dans :

- `backend/public/legal/confidentialite.html` (article 2) ;
- `backend/public/legal/suppression-compte.html` (« Mot de passe oublié ») ;
- `backend/public/legal/cgu.html` (article 1, contact) ;
- `docs/conformite/PROCEDURE-INCIDENT-CONFIDENTIALITE.md` et `REGISTRE-TRAITEMENTS.md` ;
- le site web de l'entreprise.

Modifier un texte légal publié impose d'en changer la version, à deux endroits : l'attribut
`data-legal-version` de la page et `backend/src/legal/legal-versions.ts`. La CI vérifie que les
deux concordent — elle ne peut pas détecter un texte modifié sans changement de version.
