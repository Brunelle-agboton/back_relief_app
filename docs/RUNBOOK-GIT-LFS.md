# Runbook — bascule des vidéos en Git LFS

**Date** : 2026-12-17 — **dépôt** : `brunelle-agboton/back_relief_app`
**Statut** : moitié 1 faite · moitié 2 **en attente d'autorisation**

Ce document traite **MED-01** de l'audit. Tous les chiffres ci-dessous ont été
**mesurés** sur des clones jetables, pas estimés.

---

## 1. Le constat chiffré

| Mesure | Valeur |
|---|---|
| `size-pack` du dépôt | **143,8 Mio** |
| dont MP4 (39 fichiers) | **140 Mo** — soit 97 % |
| dont JPG (151 fichiers d'historique) | 17 Mo |
| dont PNG / TTF | 1,1 Mo / 513 Ko |
| Modifications des MP4 depuis leur ajout | **0** (39 ajouts, 0 modif, 0 suppr.) |

Les vidéos n'ont jamais été réencodées : l'historique n'en contient qu'une
copie. Il n'y a donc **pas de doublons à récupérer** au-delà des 140 Mo.

Branches porteuses des MP4 (arbre **et** historique) :

| Branche | MP4 dans l'arbre | MP4 dans l'historique |
|---|---|---|
| `origin/videos-pauses-actives` | 39 | 39 |
| `claude/audit-architecture-deploiement-75wp0c` | 39 | 39 |
| `main`, `final_branch`, `deploy`, `deploy_on_play`, `deploy_on_play_RTC`, `update_ui`, `secure_backend_for_prod`, `claude/pause-active-lot2-pause-active` | 0 | **0** |

---

## 2. La bascule a deux moitiés très différentes

### Moitié 1 — suivre les futurs fichiers · **FAITE, non destructive**

`.gitattributes` déclare en LFS `*.mov *.webm *.m4v *.m4a *.aac *.mp3 *.ogg`.

**`*.mp4` en est délibérément absent**, et c'est le résultat le plus important
de ce travail.

#### Le piège du suivi rétroactif — mesuré, pas supposé

Première tentative : déclarer `*.mp4 filter=lfs` alors que les 39 vidéos sont
déjà commitées en blobs ordinaires. Le contrôle immédiat était rassurant —
`git status` propre, 0 fichier modifié. **Il était trompeur.**

Git ne réapplique le filtre `clean` que lorsque le cache `stat` d'un fichier est
invalidé. Tant que personne n'y touche, l'illusion tient. Dès qu'on y touche :

| Action | MP4 vus « modifiés » |
|---|---|
| état initial | 0 / 39 |
| `touch` sur les 39 fichiers | **39 / 39** |
| simple changement de branche | **35 / 39** |

Et ce que git croyait voir : `Bin 3577992 -> 132 bytes`. Le fichier sur disque
restait la vraie vidéo (MP4 valide, 3 577 992 octets), mais le filtre `clean` la
réduisait à un **pointeur de 132 octets**. Un `git commit -a` à cet instant
aurait remplacé les vidéos par leurs pointeurs **en laissant les blobs d'origine
dans l'historique** — soit 134 Mo stockés deux fois, l'inverse exact du but
recherché.

`*.wav` est écarté pour la même raison : deux fichiers
(`front-client/local/assets/notification_sound*.wav`) sont déjà dans l'arbre.

#### Ce qui est donc en place, et vérifié

- les 7 extensions suivies n'ont **aucun fichier** dans le dépôt, ni dans l'arbre
  ni dans l'historique : aucun risque de piège ;
- après correction, `touch` sur les 39 MP4 → **0 fichier modifié** (contre 39) ;
- un `.mov` ajouté en test produit bien un pointeur
  (`version https://git-lfs.github.com/spec/v1` + `oid sha256:…`) : la protection
  vers l'avant fonctionne ;
- `git lfs ls-files` : **0 pointeur** — rien n'a migré, c'est attendu.

**Ce que cette moitié ne fait PAS** : elle ne réduit pas `.git` d'un octet, et
elle ne couvre pas les `.mp4`. Une vidéo ajoutée d'ici la migration entrera en
blob git ordinaire — **sans conséquence, la migration la balaiera avec les
autres**, puisque `git lfs migrate import` traite tout l'historique.

**Prérequis équipe** : `git lfs install` sur chaque poste. Sans git-lfs, un
commit touchant un fichier suivi échoue (`filter 'lfs' is not available`).

### Moitié 2 — migrer l'historique · **NON FAITE, destructive**

Gain mesuré sur clone jetable, après `reflog expire` + `gc --prune=now` :

| | `size-pack` | `.git/lfs` | `.git` total |
|---|---|---|---|
| Avant | 143,8 Mio | — | 145 Mo |
| Après `migrate import --everything` | **10,1 Mio** | 134 Mo | 145 Mo |

**Lecture honnête de ce tableau** : `.git` total ne diminue pas. Ce qui change,
c'est la **séparabilité** — les 134 Mo deviennent facultatifs :

- `GIT_LFS_SKIP_SMUDGE=1 git clone` → **10 Mo** au lieu de 143,8 Mio. C'est le
  gain réel pour la CI, qui n'a pas besoin des vidéos pour compiler le backend ;
- un `git clone` normal retélécharge toujours 144 Mo au total.

Intégrité vérifiée : après `git lfs checkout`, **39/39 MP4 bit à bit identiques**
aux originaux (`cmp -s`, 0 divergence).

---

## 3. Pourquoi `--everything` et pas une migration ciblée

Tenté : `--include-ref` limité aux 2 branches porteuses, pour épargner `main`.
**Résultat mesuré : strictement pire.**

| | `--everything` | ciblé (2 refs) |
|---|---|---|
| `size-pack` après | 10,1 Mio | 10,1 Mio |
| Commits atteignables | **134** (inchangé) | **218** |
| Branches réécrites | 10 / 10 | 7 / 10 |
| `merge-base(deploy, main)` | existe | **AUCUNE** |
| Merge `videos-pauses-actives` → `final_branch` | propre | refusé |

La cause : le tip de `main` (`9830c53`) est un **ancêtre** des branches vidéo.
Le réécrire est inévitable. Les 3 branches épargnées (`deploy`, `deploy_on_play`,
`secure_backend_for_prod`) restent alors accrochées à l'ancien graphe et
deviennent **orphelines** — plus aucun ancêtre commun avec la nouvelle `main`.

**Conclusion : `--everything` est le seul mode cohérent.**

---

## 4. Rayon d'impact — à valider avant de lancer

| Impact | Détail |
|---|---|
| Branches force-pushées | **10 / 10**, `main` comprise |
| Commits réécrits | 134 (tous) |
| SHA conservés | **aucun** |
| Clones existants | **tous invalides** — chaque dev doit recloner |
| **PR #13** `videos-pauses-actives` → `final_branch` | **cassée** — à merger ou fermer AVANT |
| **PR #5** `deploy` → `main` | **cassée** — idem |
| Protection de branche sur `main` | aucune — le force-push passera |
| Quota GitHub LFS (Free/Pro) | 10 Gio stockage + 10 Gio/mois de bande passante → 134 Mo tiennent large (~76 clones/mois) |

Le point dur n'est pas technique, il est **humain** : réécrire `main` sur un
dépôt à PR ouvertes impose une fenêtre où personne ne pousse.

---

## 4 bis. À faire dans la MÊME fenêtre : purger le secret (SEC-06)

Ne pas réécrire l'historique deux fois. L'audit impose déjà une purge pour
**SEC-06** : le mot de passe PostgreSQL est toujours récupérable.

Vérifié le 17/12/2026 :

- `render.yaml` a été **introduit par `9830c53`** — encore le tip de `main` ;
- il a été **supprimé du dépôt** par `f900773`, mais le blob reste dans
  l'historique : `git show 9830c53:render.yaml` le restitue toujours ;
- c'est le **seul fichier** de l'historique à contenir la chaîne de connexion.

La migration LFS et la purge du secret réécrivent toutes deux l'intégralité des
commits et invalident tous les clones. Les enchaîner dans une seule fenêtre
divise par deux la perturbation pour l'équipe.

**Rotation d'abord.** Le mot de passe doit être considéré comme compromis
depuis son premier push : il a pu être cloné, indexé ou mis en cache. La purge
ferme la fuite pour l'avenir, elle n'annule pas le passé. **Faire tourner le
mot de passe PostgreSQL AVANT la purge**, pas après.

Outil requis : `git-filter-repo` (non fourni avec git — `pip install
git-filter-repo`). À insérer entre les étapes 3 et 4 de la procédure :

```bash
# 3 bis. Purger render.yaml de tout l'historique (après rotation du mot de passe)
git filter-repo --invert-paths --path render.yaml --force

# Contrôle : la commande suivante doit échouer
git show 9830c53:render.yaml   # attendu : « path does not exist » / commit inconnu
```

`--force` est nécessaire car le dépôt n'est pas un clone frais après l'étape 3.
`filter-repo` supprime la remote `origin` au passage : la rajouter avant de
pousser (`git remote add origin …`).

---

## 5. Procédure (à n'exécuter qu'après feu vert)

```bash
# 0. PRÉALABLE : merger ou fermer les PR #13 et #5. Prévenir l'équipe.

# 1. Sauvegarde complète hors dépôt — non négociable
git clone --mirror git@github.com:brunelle-agboton/back_relief_app.git backup-$(date +%F).git

# 2. Clone de travail avec TOUTES les branches en local
git clone git@github.com:brunelle-agboton/back_relief_app.git travail && cd travail
for b in $(git branch -r | grep -v HEAD | sed 's#origin/##'); do git branch -f "$b" "origin/$b"; done

# 3. Migration
git lfs migrate import --everything --include="*.mp4,*.mov,*.webm,*.m4v,*.wav,*.m4a,*.aac"

# 4. Purge locale et contrôle du gain
git reflog expire --expire=now --expire-unreachable=now --all
git gc --prune=now --aggressive
git count-objects -vH | grep size-pack        # attendu : ~10 Mio

# 5. Contrôle d'intégrité AVANT tout push
git lfs checkout
git lfs ls-files | wc -l                      # attendu : 39

# 6. Push — l'ordre compte : les objets LFS d'abord
git lfs push --all origin
git push --force-with-lease --all origin
git push --force-with-lease --tags origin
```

**Après le push** : chaque développeur **reclone**. Un `git pull` sur un clone
existant fusionnerait les deux historiques et réintroduirait les 140 Mo.

**Retour arrière** : `git push --mirror` depuis la sauvegarde de l'étape 1.
C'est la seule raison d'être de cette sauvegarde — ne pas la sauter.

---

## 6. Ce qui reste non vérifié

- La migration n'a **jamais été poussée** sur le vrai dépôt : les mesures
  viennent de clones jetables locaux, fidèles mais locaux.
- Le comportement exact de GitHub sur les PR #13 et #5 après réécriture n'a pas
  été testé — d'où la consigne de les solder avant.
- Les builds EAS n'ont pas été rejoués après bascule. Ils clonent le dépôt ;
  avec les vidéos désormais hors `assetBundlePatterns`, ils ne devraient pas en
  avoir besoin, mais ce n'est pas démontré.
