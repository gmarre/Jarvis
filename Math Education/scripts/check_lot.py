r"""
Valide un lot AVANT sa fusion, dans une copie temporaire du contenu.

Plusieurs agents preparent des lots en parallele : aucun ne peut ecrire dans la
banque, mais chacun doit passer le validateur complet sur son travail. Ce script
copie le contenu, y applique en memoire les competences, exercices et cartes
proposes, puis lance validate_content.py sur la copie. La banque n'est jamais
modifiee.

Seules les lignes qui concernent les identifiants du lot sont affichees, plus
toute erreur : les avertissements deja connus de la banque ne noient pas le
resultat.

Usage :
    python .\scripts\check_lot.py [--skills f.json] [--links f.json] [--exercises f.json ...] [--mindmaps f.json] [--figures dossier]

  --skills     tableau de competences (format skills_dag.schema.json)
  --links      prerequis a ajouter a des competences existantes, format de merge_dag.py
  --exercises  tableau d'exercices, ou objet {"exercises": [...]}
  --mindmaps   tableau de cartes (format mindmaps.schema.json), ou lot « Voir autrement »
               (etape A7, format de _travail/A7_pedagogies/exemples_C.json : {"exemples":
               [{"mindmap_id", "autrement"}], "figures": {...}, "methodes": {...}}) ; une
               carte qui ne porte que `autrement` est fusionnee dans la carte existante
  --figures    dossier(s) de descriptions de figures du lot (scripts/figures.py)
"""

from __future__ import annotations

import json
import os
import re
import subprocess
import sys
import tempfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import contenu  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
ORDRE = {"decouverte": 0, "entrainement": 1, "maitrise": 2}


def fichiers(option: str) -> list[Path]:
    """Tous les fichiers qui suivent une option, jusqu'a la suivante."""
    out, actif = [], False
    for a in sys.argv[1:]:
        if a.startswith("--"):
            actif = a == option
        elif actif:
            out.append(Path(a))
    return out


def lire(p: Path):
    data = json.loads(p.read_text(encoding="utf-8"))
    return data["exercises"] if isinstance(data, dict) and "exercises" in data else data


def lire_cartes(chemins: list[Path]) -> tuple[list[dict], dict, dict, dict]:
    """(cartes, figures, methodes d'exercices, methodes de defis) des fichiers --mindmaps.

    Un fichier est un tableau de cartes, ou un lot « Voir autrement » (A7) :
    {"exemples" | "cartes": [...], "figures": {nom: description}, "methodes":
    {"exercices": {id: methode}, "defis": {id: methode}}}.
    """
    cartes: list[dict] = []
    figs: dict = {}
    m_exos: dict = {}
    m_defis: dict = {}
    for p in chemins:
        data = json.loads(p.read_text(encoding="utf-8"))
        if isinstance(data, list):
            cartes += data
            continue
        cartes += data.get("exemples", []) + data.get("cartes", []) + data.get("mindmaps", [])
        figs.update(data.get("figures") or {})
        m_exos.update((data.get("methodes") or {}).get("exercices") or {})
        m_defis.update((data.get("methodes") or {}).get("defis") or {})
    return cartes, figs, m_exos, m_defis


def main() -> int:
    skills_in = [s for f in fichiers("--skills") for s in lire(f)]
    exos_in = [e for f in fichiers("--exercises") for e in lire(f)]
    mm_in, figs_in, m_exos_in, m_defis_in = lire_cartes(fichiers("--mindmaps"))
    liens_in = [lien for f in fichiers("--links") for lien in lire(f)]
    # Un lot A8 peut ne porter que des etiquettes « methode » (sans carte).
    if not (skills_in or exos_in or mm_in or liens_in or m_exos_in or m_defis_in):
        print(__doc__)
        return 1

    with tempfile.TemporaryDirectory() as tmp:
        tmp = Path(tmp)
        dag, exos, mm = contenu.charger()

        dag["skills"].extend(skills_in)
        skills = {s["id"]: s for s in dag["skills"]}
        for lien in liens_in:
            cible = skills.get(lien["skill"])
            if cible is not None and lien["add_prerequisite"] not in cible["prerequisites"]:
                cible["prerequisites"].append(lien["add_prerequisite"])
        # Un exercice du lot qui existe deja le remplace : c'est le cas d'une reprise.
        repris = {e["id"] for e in exos_in}
        exos["exercises"] = [e for e in exos["exercises"] if e["id"] not in repris] + exos_in
        exos["exercises"].sort(key=lambda e: (e["skill_id"], ORDRE.get(e["level"], 9), e["id"]))
        par_comp: dict[str, list[str]] = {}
        for e in exos["exercises"]:
            par_comp.setdefault(e["skill_id"], []).append(e["id"])
        for s in dag["skills"]:
            if s["id"] in par_comp:
                s["exercise_ids"] = par_comp[s["id"]]
        # Une carte du lot qui ne porte que `autrement` (lot A7, sans markdown)
        # complete la carte existante ; une carte entiere s'ajoute.
        existantes = {c["id"]: c for c in mm["mindmaps"]}
        cartes_entieres = []
        for carte in mm_in:
            cid = carte.get("mindmap_id") or carte.get("id")
            if "markdown" not in carte and cid in existantes:
                existantes[cid]["autrement"] = carte.get("autrement") or []
            else:
                cartes_entieres.append(carte)
        mm["mindmaps"].extend(cartes_entieres)
        for carte in cartes_entieres:
            for sid in carte["skill_ids"]:
                if sid in skills:
                    skills[sid]["mindmap_id"] = carte["id"]
        for e in exos["exercises"]:
            if e["id"] in m_exos_in:
                e["methode"] = m_exos_in[e["id"]]

        # Les compteurs des metadonnees sont recalcules par l'ecriture.
        contenu.ecrire(dag, exos, mm, tmp)
        # Les cartes defi ne sont copiees que si le lot en etiquette.
        if m_defis_in:
            defis = contenu.charger_defis()
            for d in defis["flashcards"]:
                if d["id"] in m_defis_in:
                    d["methode"] = m_defis_in[d["id"]]
            contenu.ecrire_defis(defis, tmp)

        # Le contenu temporaire n'a pas de dossier figures : le validateur lit
        # celles de la banque, plus celles du lot (dossiers --figures, et
        # descriptions d'un lot « Voir autrement », ecrites ici en premier).
        # Le lot passe avant la banque : une figure reprise sous le meme nom est
        # controlee dans sa nouvelle version, pas dans l'ancienne (dette A10).
        extra = [str(d) for d in fichiers("--figures")] + [str(contenu.CONTENT / "figures")]
        if figs_in:
            dossier_lot = tmp / "figures_lot"
            dossier_lot.mkdir()
            for nom, spec in figs_in.items():
                (dossier_lot / f"{nom}.json").write_text(json.dumps(spec, ensure_ascii=False), encoding="utf-8")
            extra.insert(0, str(dossier_lot))
        env = dict(os.environ, MATH_EDU_CONTENT_DIR=str(tmp), PYTHONIOENCODING="utf-8",
                   MATH_EDU_FIGURES_EXTRA=os.pathsep.join(extra))
        r = subprocess.run([sys.executable, str(ROOT / "scripts" / "validate_content.py")],
                           capture_output=True, text=True, encoding="utf-8", errors="replace", env=env)

    ids = {s["id"] for s in skills_in} | {e["id"] for e in exos_in} | {e["skill_id"] for e in exos_in}
    ids |= {m.get("mindmap_id") or m["id"] for m in mm_in} | set(figs_in) | set(m_exos_in) | set(m_defis_in)
    motif = re.compile("|".join(re.escape(i) for i in sorted(ids, key=len, reverse=True))) if ids else None

    # Un validateur qui plante n'ecrit rien sur stdout : sans ceci, l'echec
    # etait muet (constate a l'etape 4a, un fichier de DAG en cours d'ecriture).
    if r.returncode != 0 and "Validation" not in r.stdout:
        print("Le validateur a plante :")
        print(r.stderr[-3000:])
        return r.returncode or 1

    sortie = r.stdout.splitlines()
    if "--tout" in sys.argv:
        print(r.stdout)
        return r.returncode
    dans_erreurs = False
    for ligne in sortie:
        # Le validateur ecrit « 3 ERREUR(S) : » : sans re.I, la liste des erreurs
        # etait masquee et seul « Validation ECHOUEE » restait (lot 3 d'A8).
        if re.match(r"^\d+ erreur", ligne, re.I):
            dans_erreurs = True
        elif re.match(r"^\d+ avertissement", ligne, re.I):
            dans_erreurs = False
        if dans_erreurs or (motif and motif.search(ligne)) or "Validation" in ligne:
            print(ligne)
    n_autrement = sum(len(m.get("autrement") or []) for m in mm_in)
    print(f"\n(lot : {len(skills_in)} competence(s), {len(exos_in)} exercice(s), {len(mm_in)} carte(s)"
          + (f", {n_autrement} explication(s) « Voir autrement »" if n_autrement else "") + ")")
    return r.returncode


if __name__ == "__main__":
    raise SystemExit(main())
