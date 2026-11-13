#!/usr/bin/env bash
# Verifie la migration SQL dans un Postgres jetable, sans toucher a Supabase.
#
# Pourquoi : les politiques RLS sont la seule barriere entre la progression d'un
# eleve et celle d'un autre, et le trigger de protection des colonnes est la
# seule chose qui empeche un mineur de se confirmer a lui-meme le consentement
# de son parent. Tester ca a la main dans le dashboard est long, donc on ne le
# fait pas. Ici tout est rejoue en une commande.
#
#   bash supabase/tests/run.sh
#
# Sort en 0 si tout passe, en 1 sinon. Prerequis : Docker. Pas de psql local.

set -uo pipefail

CONTENEUR=racine-sqltest
ICI="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

# Git Bash reecrit les chemins facon Windows dans les commandes docker. Et comme
# un chemin Windows absolu contient un deux-points, docker cp le confondrait avec
# la syntaxe conteneur:chemin : on copie donc toujours depuis un chemin relatif.
export MSYS_NO_PATHCONV=1

nettoyer() { docker rm -f "$CONTENEUR" >/dev/null 2>&1 || true; }
trap nettoyer EXIT
nettoyer

echo "Demarrage de Postgres..."
docker run -d --name "$CONTENEUR" \
  -e POSTGRES_PASSWORD=test -e POSTGRES_DB=racine \
  postgres:15-alpine >/dev/null || { echo "Docker ne repond pas."; exit 1; }

pret=0
for _ in $(seq 1 60); do
  if docker exec "$CONTENEUR" pg_isready -U postgres >/dev/null 2>&1; then pret=1; break; fi
  sleep 1
done
[ "$pret" -eq 1 ] || { echo "Postgres n'a pas demarre."; exit 1; }

# $1 = dossier, $2 = fichier, $3... = options psql
jouer() {
  local dossier="$1" fichier="$2"; shift 2
  ( cd "$dossier" && docker cp "./$fichier" "$CONTENEUR:/tmp/$fichier" >/dev/null )
  docker exec "$CONTENEUR" psql -U postgres -d racine "$@" -f "/tmp/$fichier" 2>&1
}

echec=0

echo
echo "== Substitut du schema auth de Supabase =="
jouer "$ICI" 00_shim_supabase.sql -v ON_ERROR_STOP=1 -q >/dev/null && echo "ok" \
  || { echo "ECHEC du shim"; exit 1; }

# Toutes les migrations, dans l'ordre, deux fois : le second passage verifie
# qu'elles sont rejouables.
MIGRATIONS=$(cd "$ICI/../migrations" && ls *.sql | sort)

for passage in 1 2; do
  echo
  echo "== Migrations, passage $passage (le 2e doit etre rejouable) =="
  for m in $MIGRATIONS; do
    sortie="$(jouer "$ICI/../migrations" "$m" -v ON_ERROR_STOP=1 -q)"
    if echo "$sortie" | grep -q "ERROR"; then
      echo "  $m :"
      echo "$sortie" | grep "ERROR" | sed 's/^/    /'
      echec=1
    else
      echo "  ok $m"
    fi
  done
done

# Les tests attendent certains refus : ce sont eux qui prouvent que les gardes
# fonctionnent. Tout autre ERROR est un vrai probleme.
REFUS_ATTENDUS='Creneau complet|content_sujets_devoir_chapitre|violates row-level security|ne se modifie pas depuis le client|se confirme par le lien|duplicate key value|permission denied for function publier_contenu|Publication reservee au serveur|invalide_avec_commentaire|accord du parent|profiles_chemins_choisis_format|skill_progress_niveau_borne|flashcard_progress_box_check|super_attempts_score_borne|profiles_rythme_jours_borne|profiles_jours_travail_valides|rappels_heure_plage|permission denied for table rappels|course_offers_valides|permission denied for table seances_visio|Professeur inconnu|permission denied for table messages_suivi|progression ecrite par le serveur|competences non reussies pendant le test|positionnement reserve aux eleves|se repasse 24 h|fige l adresse du parent|Compte bloque : le parent a refuse|refus du consentement ne se modifie pas|permission denied for function supprimer_comptes_refuses|controles_prevus_(chapitres|competences)_valides|profiles_(theme|tableau)_valide|Reserve aux professeurs verifies|Seul un professeur verifie propose un suivi|Seul un eleve demande un suivi|Eleve introuvable|refuse il y a moins de 30 jours|Dix propositions par jour au plus|Demande introuvable|teachers_photo_chemin_format|teachers_photo_attente_format|Cours deja commence|La classe d.un mineur se modifie avec l.accord du parent|positionnement : aucun test en cours|positionnement : aucune reponse dans ce test|positionnement : test commence il y a plus de 7 jours|Seance fermee|Seance reservee a son professeur|Element de seance inconnu|permission denied for table (seances_direct|seance_reponses)|permission denied for table (exercise_attempts|super_attempts|placement_results|placement_reponses|skill_progress)|Contrôle introuvable, ou pas encore passé|controles_prevus_(ressenti_valide|note_valide|test_resultat_borne)|content_exercises_type_check|profiles_(voie_lycee_valide|serie_techno_valide|options_maths_valides)|teachers_ville_valide|sujet_attempts_(mode_exercice|corriges_borne|composition_valide)|permission denied for table (content_sujet_keys|sujet_attempts)'

verifier() {
  local titre="$1" fichier="$2"
  echo
  echo "== $titre =="

  # -A -F'|' : sortie compacte, donc analysable. Chaque test rend une ligne qui
  # se termine par |t (reussi) ou |f (echoue).
  local sortie
  sortie="$(jouer "$ICI" "$fichier" -q -A -F'|')"

  echo "$sortie" | grep -E '^TEST ' || true

  # Un test dont la colonne ok vaut f, ou reste vide (null : rien n'est prouve).
  local rates
  rates="$(echo "$sortie" | grep -E '^TEST .*\|f?$' || true)"
  if [ -n "$rates" ]; then
    echo "Tests en echec :"
    echo "$rates"
    echec=1
  fi

  # Une erreur qui n'est pas un refus attendu.
  local imprevues
  imprevues="$(echo "$sortie" | grep "ERROR" | grep -Ev "$REFUS_ATTENDUS" || true)"
  if [ -n "$imprevues" ]; then
    echo "Erreurs imprevues :"
    echo "$imprevues"
    echec=1
  fi

  # Sentinelle : chaque fichier de test finit par une ligne TEST FIN. Son absence
  # signale un script interrompu en route, dont les assertions restantes n'ont
  # jamais tourne. Sans ce controle, un fichier coupe passait pour vert.
  if ! echo "$sortie" | grep -q '^TEST FIN'; then
    echo "INTERROMPU : le fichier ne s'est pas execute jusqu'au bout."
    echo "$sortie" | grep "ERROR" | head -3
    echec=1
  fi

  local refus
  refus="$(echo "$sortie" | grep -cE "ERROR.*($REFUS_ATTENDUS)" || true)"
  echo "(${refus} refus attendus bien declenches)"
}

verifier "Triggers, capacite des creneaux, cascades" 01_triggers_et_capacite.sql
verifier "Isolation RLS et escalade de privilege" 02_rls_isolation.sql
verifier "Contenu pedagogique : publication et lecture" 03_contenu.sql
verifier "Droits d'execution des fonctions" 04_droits_fonctions.sql
verifier "Recette du contenu" 05_recette.sql
verifier "Accord parental et regles des mineurs" 06_accord_parental.sql
verifier "Chemins choisis" 07_chemins.sql
verifier "Niveau de maitrise" 08_niveau_maitrise.sql
verifier "Cartes defi" 09_cartes_defi.sql
verifier "Super exercices" 10_super_exercices.sql
verifier "Rythme et rappels" 11_rythme_rappels.sql
verifier "Professeur v1" 12_professeur.sql
verifier "Espace parent" 13_espace_parent.sql
verifier "Suivi" 14_suivi.sql
verifier "Progression cote serveur" 15_progression_serveur.sql
verifier "Refus du consentement" 16_refus_consentement.sql
verifier "Devoirs, objectif, note privee" 17_devoirs_objectifs_notes.sql
verifier "Photo du professeur, secret du Cron" 18_photo_prof_secret_cron.sql
verifier "Seance en temps reel" 19_seance_direct.sql
verifier "Revue de securite C3" 20_revue_securite_c3.sql
verifier "Test d entree par domaine" 21_test_entree_domaines.sql
verifier "Nom affiche d un professeur" 22_nom_professeur.sql
verifier "Controles prevus" 23_controles_prevus.sql
verifier "Theme et tableau" 24_theme_et_tableau.sql
verifier "Mise en relation" 25_mise_en_relation.sql
verifier "Test du controle et ressenti" 26_controle_test_ressenti.sql
verifier "Exercice a remettre dans l ordre" 27_exercice_ordre.sql
verifier "Voie et maths du lycee" 28_parcours_lycee.sql
verifier "Ville du professeur" 29_ville_professeur.sql
verifier "Maitrise revue (R4)" 30_maitrise_r4.sql
verifier "Voir autrement (A7)" 31_voir_autrement.sql
verifier "Sujets d examen (A12)" 32_sujets_examen.sql
verifier "Devoirs blancs et domaine Q (A11, A12)" 33_devoirs_domaine_q.sql
verifier "Sujets assembles (D5)" 34_variantes_sujets.sql
verifier "Delai de la publication" 35_delai_publication.sql

echo
if [ "$echec" -ne 0 ]; then
  echo "ECHEC."
  exit 1
fi
echo "Tout est vert."
