#!/usr/bin/env bash
# Reglage de la sauvegarde (RAC-09), a lancer par Gauthier dans un terminal.
# Les cles et la phrase de passe sont tapees ici : rien ne s'affiche, rien ne
# passe par une conversation, tout reste dans ~/.config/rclone/rclone.conf (600).
set -euo pipefail
umask 077
export PATH="$HOME/.local/bin:$PATH"
CONF="${RCLONE_CONFIG:-$HOME/.config/rclone/rclone.conf}"
[ -t 0 ] || { echo "A lancer dans un vrai terminal." >&2; exit 1; }
if [ -e "$CONF" ]; then
  read -rp "Un reglage existe deja. Le remplacer ? (oui/non) " rep
  [ "$rep" = oui ] || exit 0
fi
read -rp "Nom du bucket [racine-backup] : " BUCKET; BUCKET="${BUCKET:-racine-backup}"
read -rp "Region OVH [gra] : " REGION; REGION="${REGION:-gra}"; REGION="${REGION,,}"
read -rsp "Cle d'acces S3 (rien ne s'affiche) : " ACCES; echo
read -rsp "Cle secrete S3 : " SECRET; echo
read -rsp "Phrase de passe du chiffrement (20 caracteres au moins) : " PHRASE; echo
read -rsp "La meme, une seconde fois : " PHRASE2; echo
[ -n "$ACCES" ] && [ -n "$SECRET" ] || { echo "Cle vide." >&2; exit 1; }
[ "$PHRASE" = "$PHRASE2" ] || { echo "Les deux phrases different." >&2; exit 1; }
[ "${#PHRASE}" -ge 20 ] || { echo "Phrase trop courte." >&2; exit 1; }
OBSCUR="$(printf '%s' "$PHRASE" | rclone obscure -)"
mkdir -p "$(dirname "$CONF")"
cat > "$CONF.nouveau" <<FIN
[racine-s3]
type = s3
provider = Other
env_auth = false
access_key_id = $ACCES
secret_access_key = $SECRET
endpoint = https://s3.$REGION.io.cloud.ovh.net
region = $REGION
location_constraint = $REGION
acl = private
no_check_bucket = true

[racine-chiffre]
type = crypt
remote = racine-s3:$BUCKET
password = $OBSCUR
FIN
# On n'installe le reglage que s'il sait ecrire, relire et effacer.
export RCLONE_CONFIG="$CONF.nouveau"
trap 'rm -f -- "$CONF.nouveau"' EXIT
echo "Essai d'ecriture dans $BUCKET..."
echo essai | rclone rcat racine-chiffre:essai.txt --retries 1
[ "$(rclone cat racine-chiffre:essai.txt --retries 1)" = essai ]
rclone deletefile racine-chiffre:essai.txt --retries 1
mv "$CONF.nouveau" "$CONF"
echo "Reglage enregistre : ecriture, lecture et effacement reussis."
