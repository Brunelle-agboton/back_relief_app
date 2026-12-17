#!/usr/bin/env bash
#
# Construit la copie GitHub Pages des pages légales.
#
#   scripts/build-legal-pages.sh <dossier-de-sortie> [url-publique-de-l-api]
#
# La source unique des textes est backend/public/legal/, servie par l'API sous
# /legal/. GitHub Pages en publie une copie à l'identique, pour disposer d'une
# adresse publique stable indépendante de l'hébergement de l'API, et pour que
# l'ancienne adresse privacy-policy.html continue de répondre.
#
# Seuls ces fichiers sont publiés : jamais docs/, qui contient les documents
# internes de conformité.
set -euo pipefail

out="${1:?usage: build-legal-pages.sh <dossier-de-sortie> [url-api]}"
api_base="${2:-}"
root="$(cd "$(dirname "$0")/.." && pwd)"
src="$root/backend/public/legal"

rm -rf "$out"
mkdir -p "$out"
cp "$src"/*.html "$src"/*.css "$out"/

# Hébergé hors de l'API, le formulaire de suppression doit viser l'API
# publique ; sans adresse connue, il est masqué (« none »).
sed -i "s|<meta name=\"api-base\" content=\"\">|<meta name=\"api-base\" content=\"${api_base:-none}\">|" \
  "$out/suppression-compte.html"
grep -q "name=\"api-base\" content=\"${api_base:-none}\"" "$out/suppression-compte.html"

redirect() {
  cat > "$1" <<HTML
<!doctype html>
<html lang="fr">
<head>
  <meta charset="utf-8">
  <title>Politique de confidentialité — Back Relief</title>
  <meta http-equiv="refresh" content="0; url=./confidentialite">
  <link rel="canonical" href="./confidentialite">
</head>
<body><p>Redirection vers la <a href="./confidentialite">politique de confidentialité</a>…</p></body>
</html>
HTML
}

# Accueil et ancienne adresse de la politique : redirigent vers la référence.
redirect "$out/index.html"
redirect "$out/privacy-policy.html"

echo "Pages légales prêtes dans $out"
