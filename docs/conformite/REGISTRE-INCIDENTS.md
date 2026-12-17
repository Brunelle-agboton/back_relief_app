# Registre des incidents de confidentialité

> **CONF-06** · Obligatoire au Québec (Loi 25, art. 3.8). Tenu par le responsable de la
> protection des renseignements personnels. Conservation : 5 ans au moins après la prise de
> connaissance de chaque incident. Procédure : [PROCEDURE-INCIDENT-CONFIDENTIALITE.md](PROCEDURE-INCIDENT-CONFIDENTIALITE.md).
>
> **Ne jamais inscrire ici de donnée personnelle** : ce fichier est versionné. Décrire les
> catégories de données et le nombre de personnes, pas leur identité.

| N° | Date de prise de connaissance | Date ou période de l'incident | Description | Renseignements touchés (catégories) | Nombre de personnes | Risque de préjudice sérieux ? Justification | Avis à la CAI (date) | Avis aux personnes (date) | Autres notifications (CNIL, CPVP) | Mesures prises |
|---|---|---|---|---|---|---|---|---|---|---|
| — | — | — | *Aucun incident consigné à ce jour.* | — | — | — | — | — | — | — |

## Antécédent à examiner

Le mot de passe PostgreSQL de production a figuré en clair dans `render.yaml` et reste présent
dans l'historique git (commit `9830c53`). Le RPRP doit évaluer s'il s'agit d'un incident à
consigner. Rotation du mot de passe effectuée : `[À COMPLÉTER : date]`.
