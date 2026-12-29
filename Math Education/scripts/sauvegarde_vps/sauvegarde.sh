#!/usr/bin/env bash
# Sauvegarde de nuit du poste de developpement (RAC-09).
#
#   sauvegarde.sh sauver             archive, envoi chiffre, controle, menage
#   sauvegarde.sh lister             sauvegardes presentes dans le bucket
#   sauvegarde.sh restaurer DOSSIER [ARCHIVE]   la derniere, ou celle nommee
#   sauvegarde.sh tester             restaure la derniere a part et la compare
#   sauvegarde.sh alerte             une ligne si la derniere reussite est vieille
#
# Pourquoi : _travail/ et les fichiers Android ne sont pas dans git, et le
# serveur est leur seule copie. L'archive est chiffree avant de partir (remote
# rclone de type « crypt ») : OVH ne voit ni les noms ni le contenu.
set -euo pipefail
umask 077
export PATH="$HOME/.local/bin:$PATH"

RACINE="${RACINE_SAUVEGARDE_BASE:-$HOME}"
DISTANT="${RACINE_SAUVEGARDE_DISTANT:-racine-chiffre:}"
ETAT="${RACINE_SAUVEGARDE_ETAT:-$HOME/.local/state/racine-sauvegarde}"
RETENTION_JOURS=30
PROJET="Jarvis/Math Education"
ELEMENTS=(
  "$PROJET/_travail"
  "$PROJET/Math_Edu_Application/android/app/google-services.json"
  "$PROJET/Math_Edu_Application/android/app/src/main/res/xml/config.xml"
  ".android/debug.keystore"
)
mkdir -p "$ETAT"

# Globale : le menage de sortie (trap) s'execute hors des fonctions.
TMP=""
trap '[ -z "$TMP" ] || rm -rf -- "$TMP"' EXIT

derniere() { rclone lsf "$DISTANT" --files-only --include 'racine-*.tar.zst' | sort | tail -n 1; }

sauver() {
  exec 9>"$ETAT/verrou"
  flock -n 9 || { echo "Une sauvegarde est deja en cours." >&2; exit 1; }
  local element nom taille distante
  # Un fichier absent est une erreur : mieux vaut un echec visible qu'une
  # sauvegarde incomplete que l'on croit bonne.
  for element in "${ELEMENTS[@]}"; do
    [ -e "$RACINE/$element" ] || { echo "Introuvable : $element" >&2; exit 1; }
  done
  nom="racine-$(TZ=Europe/Paris date +%Y-%m-%d_%Hh%M).tar.zst"
  # Reste d'une sauvegarde tuee en cours de route.
  rm -rf -- "$ETAT"/envoi.*
  TMP="$(mktemp -d "$ETAT/envoi.XXXXXX")"
  # tar rend 1 quand un fichier change pendant la lecture (une session de
  # travail ouverte la nuit) : l'archive reste bonne, on continue. 2 est grave.
  local code=0
  tar -C "$RACINE" --warning=no-file-changed --exclude='__pycache__' --exclude='node_modules' \
      -cf - "${ELEMENTS[@]}" | zstd -q -6 -T2 -o "$TMP/$nom" || code="${PIPESTATUS[0]}"
  [ "$code" -le 1 ] || { echo "Archive ratee (tar : $code)." >&2; exit 1; }
  zstd -q -t "$TMP/$nom"
  rclone copyto "$TMP/$nom" "$DISTANT$nom" --retries 5 --low-level-retries 10
  taille="$(stat -c %s "$TMP/$nom")"
  distante="$(rclone lsf "$DISTANT$nom" --format s)"
  [ "$taille" = "$distante" ] || { echo "Taille differente apres envoi." >&2; exit 1; }
  # Le menage ne vient qu'apres un envoi verifie : si les sauvegardes
  # s'arretent, les anciennes ne disparaissent pas toutes seules.
  rclone delete "$DISTANT" --include 'racine-*.tar.zst' --min-age "${RETENTION_JOURS}d"
  date +%s > "$ETAT/derniere_reussite"
  echo "Sauvegarde $nom envoyee : $((taille / 1024 / 1024)) Mo."
}

restaurer() {
  local dossier="${1:?dossier de destination attendu}" nom="${2:-}"
  [ -n "$nom" ] || nom="$(derniere)"
  [ -n "$nom" ] || { echo "Aucune sauvegarde dans le bucket." >&2; exit 1; }
  if [ -e "$dossier" ] && [ -n "$(ls -A "$dossier")" ]; then
    echo "Le dossier $dossier n'est pas vide : rien n'est ecrase." >&2; exit 1
  fi
  mkdir -p "$dossier"
  rclone cat "$DISTANT$nom" | zstd -q -d | tar -C "$dossier" -xpf -
  echo "$nom restauree dans $dossier"
}

tester() {
  local element manque ecarts=0
  TMP="$(mktemp -d "$ETAT/essai.XXXXXX")"
  restaurer "$TMP/r"
  for element in "${ELEMENTS[@]}"; do
    # Les fichiers modifies depuis la sauvegarde sont des ecarts normaux : on
    # les compte, on ne les cache pas.
    manque="$(diff -rq -x __pycache__ -x node_modules "$RACINE/$element" "$TMP/r/$element" 2>&1 | wc -l)" || true
    ecarts=$((ecarts + manque))
  done
  echo "Fichiers restaures : $(find "$TMP/r" -type f | wc -l). Ecarts avec le serveur : $ecarts."
}

alerte() {
  local t=0
  [ -f "$ETAT/derniere_reussite" ] && t="$(cat "$ETAT/derniere_reussite")"
  if [ $(( $(date +%s) - t )) -gt $((36 * 3600)) ]; then
    if [ "$t" = 0 ]; then echo "ATTENTION : aucune sauvegarde de Racine n'a encore reussi."
    else echo "ATTENTION : derniere sauvegarde de Racine le $(TZ=Europe/Paris date -d "@$t" '+%d/%m a %H:%M'). Voir : journalctl --user -u racine-sauvegarde"; fi
  fi
}

case "${1:-}" in
  sauver) sauver ;;
  lister) rclone lsl "$DISTANT" ;;
  restaurer) shift; restaurer "$@" ;;
  tester) tester ;;
  alerte) alerte ;;
  *) sed -n '3,8p' "$0"; exit 2 ;;
esac
