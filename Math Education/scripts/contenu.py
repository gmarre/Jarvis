r"""
Lecture et ecriture du contenu pedagogique, decoupe en petits fichiers.

Pourquoi decouper. Le contenu vise le programme complet, du CP a la Terminale :
600 a 800 competences et 5 000 a 10 000 exercices, soit un exercises.json de
6 a 12 Mo. Un fichier de cette taille ne se relit plus dans un diff, ne tient
pas dans le contexte d'un agent, et provoque des conflits des que plusieurs
agents travaillent en parallele (etape 1 : quatre redacteurs a la fois).

Disposition, sous `Specifications DAG, Exos, Mindcards/content/` :

    dag/_metadata.json            metadonnees du DAG (compteurs recalcules)
    dag/<domaine>.json            competences d'un domaine, triees par id
    exercices/_metadata.json      metadonnees de la banque d'exercices
    exercices/<domaine>/<id>.json exercices d'une competence, D puis E puis M
    cartes/_metadata.json         metadonnees des cartes mentales
    cartes/<id>.json              une carte par fichier
    flashcards/_metadata.json     metadonnees des cartes defi (sprint 2, point 4)
    flashcards/<domaine>/<id>.json cartes defi d'une competence, par numero
    super/_metadata.json          metadonnees des super exercices (sprint 2, point 7)
    super/<domaine>/<id>.json     un super exercice par fichier

`charger()` rend les trois structures dans la forme historique (un dict
`{"metadata", "skills"}`, `{"metadata", "exercises"}`, `{"metadata",
"mindmaps"}`) : les controles et les fusions n'ont pas a connaitre le decoupage.
`ecrire()` fait l'inverse, recalcule les compteurs et supprime les fichiers
devenus orphelins. `exporter_app()` assemble les fichiers que
l'application importe en mode demonstration.

Les cartes defi et les super exercices ont leurs propres fonctions
(`charger_defis`, `ecrire_defis`, `charger_super`, `ecrire_super`) :
`charger()` garde sa forme a trois elements, que toutes les fusions emploient.

Usage en ligne de commande :
    python scripts/contenu.py export-app     recopie le contenu dans l'application
    python scripts/contenu.py stats          compte competences, exercices, cartes
"""

from __future__ import annotations

import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CONTENT = ROOT / "Spécifications DAG, Exos, Mindcards" / "content"
APP_CONTENT = ROOT / "Math_Edu_Application" / "src" / "content"

ORDRE_NIVEAUX = {"decouverte": 0, "entrainement": 1, "maitrise": 2}


class ContenuInvalide(Exception):
    """Un fichier du contenu est illisible : le message nomme le fichier."""


def _lire(chemin: Path):
    try:
        return json.loads(chemin.read_text(encoding="utf-8"))
    except json.JSONDecodeError as exc:
        rel = chemin.relative_to(chemin.parents[2]) if len(chemin.parents) > 2 else chemin
        raise ContenuInvalide(f"{rel} : JSON invalide ligne {exc.lineno}, colonne {exc.colno} - {exc.msg}") from exc


def _ecrire_json(chemin: Path, data) -> None:
    chemin.parent.mkdir(parents=True, exist_ok=True)
    texte = json.dumps(data, ensure_ascii=False, indent=2) + "\n"
    # On ne reecrit pas un fichier inchange : les dates de modification et les
    # diffs restent limites a ce qui a reellement bouge.
    if not chemin.is_file() or chemin.read_text(encoding="utf-8") != texte:
        chemin.write_text(texte, encoding="utf-8")


def _tri_exercices(exos: list[dict]) -> list[dict]:
    return sorted(exos, key=lambda e: (e["skill_id"], ORDRE_NIVEAUX.get(e["level"], 9), e["id"]))


def charger(racine: Path = CONTENT) -> tuple[dict, dict, dict]:
    """Rend (dag, exercices, cartes) dans la forme historique des trois fichiers."""
    racine = Path(racine)
    if not (racine / "dag" / "_metadata.json").is_file():
        raise ContenuInvalide(f"Contenu decoupe introuvable sous {racine}")

    skills: list[dict] = []
    for f in sorted((racine / "dag").glob("*.json")):
        if f.name != "_metadata.json":
            skills.extend(_lire(f))
    skills.sort(key=lambda s: s["id"])
    dag = {"metadata": _lire(racine / "dag" / "_metadata.json"), "skills": skills}

    exos: list[dict] = []
    for f in sorted((racine / "exercices").glob("*/*.json")):
        exos.extend(_lire(f))
    exercices = {"metadata": _lire(racine / "exercices" / "_metadata.json"), "exercises": _tri_exercices(exos)}

    cartes_l = [_lire(f) for f in sorted((racine / "cartes").glob("*.json")) if f.name != "_metadata.json"]
    cartes = {"metadata": _lire(racine / "cartes" / "_metadata.json"), "mindmaps": cartes_l}

    return dag, exercices, cartes


def recalculer_compteurs(dag: dict, exercices: dict, cartes: dict) -> None:
    """Les compteurs des metadonnees se deduisent du contenu, jamais a la main."""
    meta = dag["metadata"]
    meta["total_skills"] = len(dag["skills"])
    noms = {d["id"]: d["name"] for d in meta.get("domains", [])}
    for s in dag["skills"]:
        noms.setdefault(s["domain"], s["domain_name"])
    presents = {s["domain"] for s in dag["skills"]}
    meta["domains"] = [
        {"id": d, "name": noms[d], "count": sum(1 for s in dag["skills"] if s["domain"] == d)}
        for d in sorted(presents)
    ]
    exercices["metadata"]["total_exercises"] = len(exercices["exercises"])
    cartes["metadata"]["total_mindmaps"] = len(cartes["mindmaps"])


def ecrire(dag: dict, exercices: dict, cartes: dict, racine: Path = CONTENT) -> None:
    """Ecrit le contenu decoupe, et supprime les fichiers qui ne correspondent plus a rien."""
    racine = Path(racine)
    recalculer_compteurs(dag, exercices, cartes)
    attendus: set[Path] = set()

    def poser(chemin: Path, data) -> None:
        _ecrire_json(chemin, data)
        attendus.add(chemin.resolve())

    poser(racine / "dag" / "_metadata.json", dag["metadata"])
    par_domaine: dict[str, list[dict]] = {}
    for s in sorted(dag["skills"], key=lambda s: s["id"]):
        par_domaine.setdefault(s["domain"], []).append(s)
    for domaine, liste in par_domaine.items():
        poser(racine / "dag" / f"{domaine}.json", liste)

    poser(racine / "exercices" / "_metadata.json", exercices["metadata"])
    par_comp: dict[str, list[dict]] = {}
    for e in _tri_exercices(exercices["exercises"]):
        par_comp.setdefault(e["skill_id"], []).append(e)
    for sid, liste in par_comp.items():
        poser(racine / "exercices" / sid[0] / f"{sid}.json", liste)

    poser(racine / "cartes" / "_metadata.json", cartes["metadata"])
    for carte in cartes["mindmaps"]:
        poser(racine / "cartes" / f"{carte['id']}.json", carte)

    # Orphelins : une competence fusionnee ailleurs, une carte retiree. Seuls les
    # .json des trois dossiers geres sont concernes.
    for dossier, motif in (("dag", "*.json"), ("exercices", "*/*.json"), ("exercices", "*.json"), ("cartes", "*.json")):
        for f in (racine / dossier).glob(motif):
            if f.resolve() not in attendus:
                f.unlink()
    for d in (racine / "exercices").glob("*"):
        if d.is_dir() and not any(d.iterdir()):
            d.rmdir()


def ecrire_et_valider(dag: dict, exercices: dict, cartes: dict, racine: Path = CONTENT) -> tuple[bool, str]:
    """Ecrit le contenu, lance validate_content.py, et restaure tout si la validation echoue.

    Rend (reussi, sortie du validateur). Une fusion qui ne passe pas la
    validation ne laisse aucune trace, y compris quand le validateur ne peut pas
    se lancer.
    """
    import shutil
    import subprocess
    import tempfile

    racine = Path(racine)
    with tempfile.TemporaryDirectory() as tmp:
        sauvegarde = Path(tmp) / "content"
        shutil.copytree(racine, sauvegarde)

        def restaurer() -> None:
            shutil.rmtree(racine)
            shutil.copytree(sauvegarde, racine)

        try:
            ecrire(dag, exercices, cartes, racine)
            r = subprocess.run(
                [sys.executable, str(ROOT / "scripts" / "validate_content.py")],
                capture_output=True, text=True, encoding="utf-8", errors="replace",
                env={**__import__("os").environ, "PYTHONIOENCODING": "utf-8", "MATH_EDU_CONTENT_DIR": str(racine)},
            )
        except Exception as exc:  # validateur introuvable, disque plein...
            restaurer()
            return False, f"Validation impossible : {exc}"
        if r.returncode != 0:
            restaurer()
            return False, r.stdout
        return True, r.stdout


def avec_figures(exercices: list[dict], racine: Path = CONTENT) -> list[dict]:
    """Copie des exercices ou chaque `image` "figures/<nom>" devient le SVG dessine.

    En Git, un exercice renvoie a la description de sa figure ; l'application et
    la base recoivent le dessin lui-meme (scripts/figures.py). Les exercices
    d'origine ne sont pas modifies.
    """
    import figures
    dossiers = figures.dossiers_figures(racine)
    sortie = []
    for e in exercices:
        if e.get("image"):
            e = {**e, "image": figures.svg_de_reference(e["image"], dossiers)}
        sortie.append(e)
    return sortie


def cartes_avec_figures(cartes: list[dict], racine: Path = CONTENT) -> list[dict]:
    """Copie des cartes ou chaque `autrement[].image` "figures/<nom>" devient le SVG.

    Meme principe que `avec_figures` pour les explications « Voir autrement »
    (etape A7) : en Git, la description ; en base et dans l'application, le
    dessin. Une carte sans explication est rendue telle quelle.
    """
    import figures
    dossiers = figures.dossiers_figures(racine)
    sortie = []
    for c in cartes:
        if any(a.get("image") for a in c.get("autrement") or []):
            c = {**c, "autrement": [
                {**a, "image": figures.svg_de_reference(a["image"], dossiers)} if a.get("image") else a
                for a in c["autrement"]
            ]}
        sortie.append(c)
    return sortie


DEFIS_VIDES ={"metadata": {"version": "1.0", "scope": "Cartes defi, CP a 3e", "total_flashcards": 0},
               "flashcards": []}


def _tri_defis(defis: list[dict]) -> list[dict]:
    return sorted(defis, key=lambda d: (d["skill_id"], d["id"]))


def charger_defis(racine: Path = CONTENT) -> dict:
    """Cartes defi, dans la forme {"metadata", "flashcards"} ; vide si le dossier n'existe pas."""
    dossier = Path(racine) / "flashcards"
    if not (dossier / "_metadata.json").is_file():
        return json.loads(json.dumps(DEFIS_VIDES))
    defis: list[dict] = []
    for f in sorted(dossier.glob("*/*.json")):
        defis.extend(_lire(f))
    return {"metadata": _lire(dossier / "_metadata.json"), "flashcards": _tri_defis(defis)}


def ecrire_defis(defis: dict, racine: Path = CONTENT) -> None:
    """Ecrit les cartes defi par competence, et supprime les fichiers orphelins."""
    dossier = Path(racine) / "flashcards"
    defis["metadata"]["total_flashcards"] = len(defis["flashcards"])
    attendus: set[Path] = set()
    _ecrire_json(dossier / "_metadata.json", defis["metadata"])
    attendus.add((dossier / "_metadata.json").resolve())
    par_comp: dict[str, list[dict]] = {}
    for d in _tri_defis(defis["flashcards"]):
        par_comp.setdefault(d["skill_id"], []).append(d)
    for sid, liste in par_comp.items():
        chemin = dossier / sid[0] / f"{sid}.json"
        _ecrire_json(chemin, liste)
        attendus.add(chemin.resolve())
    for f in dossier.glob("*/*.json"):
        if f.resolve() not in attendus:
            f.unlink()
    for d in dossier.glob("*"):
        if d.is_dir() and not any(d.iterdir()):
            d.rmdir()


SUPER_VIDES = {"metadata": {"version": "1.0", "scope": "Super exercices, CP a 3e", "total_super": 0},
               "super": []}


def charger_super(racine: Path = CONTENT) -> dict:
    """Super exercices, dans la forme {"metadata", "super"} ; vide si le dossier n'existe pas."""
    dossier = Path(racine) / "super"
    if not (dossier / "_metadata.json").is_file():
        return json.loads(json.dumps(SUPER_VIDES))
    liste = [_lire(f) for f in sorted(dossier.glob("*/*.json"))]
    liste.sort(key=lambda x: x["id"])
    return {"metadata": _lire(dossier / "_metadata.json"), "super": liste}


def ecrire_super(sup: dict, racine: Path = CONTENT) -> None:
    """Ecrit un super exercice par fichier, et supprime les fichiers orphelins."""
    dossier = Path(racine) / "super"
    sup["metadata"]["total_super"] = len(sup["super"])
    attendus: set[Path] = set()
    _ecrire_json(dossier / "_metadata.json", sup["metadata"])
    attendus.add((dossier / "_metadata.json").resolve())
    for x in sup["super"]:
        chemin = dossier / x["skill_id"][0] / f"{x['id']}.json"
        _ecrire_json(chemin, x)
        attendus.add(chemin.resolve())
    for f in dossier.glob("*/*.json"):
        if f.resolve() not in attendus:
            f.unlink()
    for d in dossier.glob("*"):
        if d.is_dir() and not any(d.iterdir()):
            d.rmdir()


def charger_sujets(racine: Path = CONTENT) -> list[dict]:
    """Sujets d'examen (A12) : `sujets/<examen>/<id>.json`, un par fichier,
    figures decrites dans le sujet lui-meme. Vide si le dossier n'existe pas.
    Chaque sujet recoit `_fichier` (nom sans extension) et `_dossier` (le
    sous-dossier, egal a `examen`) pour le validateur."""
    dossier = Path(racine) / "sujets"
    liste = []
    for f in sorted(dossier.glob("*/*.json")):
        s = _lire(f)
        s["_fichier"] = f.stem
        s["_dossier"] = f.parent.name
        liste.append(s)
    return liste


def sujets_avec_figures(sujets: list[dict]) -> list[dict]:
    """Copie des sujets prets a publier : chaque `images` "figures/<nom>" devient
    le SVG de la figure du sujet ; les champs de travail (`figures`, `format`,
    `_fichier`, `_dossier`) sont retires."""
    import figures
    sortie = []
    for s in sujets:
        figs = s.get("figures") or {}
        propre = {k: v for k, v in s.items() if k not in ("figures", "format", "format_version", "_fichier", "_dossier")}
        propre["exercices"] = [
            {**ex, "images": [figures.rendre(figs[r[len("figures/"):]]) for r in ex.get("images") or []]}
            for ex in s.get("exercices") or []
        ]
        sortie.append(propre)
    return sortie


def exporter_app(dag: dict, exercices: dict, cartes: dict, dest: Path = APP_CONTENT,
                 defis: dict | None = None) -> None:
    """Les fichiers assembles que l'application importe en mode demonstration."""
    recalculer_compteurs(dag, exercices, cartes)
    _ecrire_json(Path(dest) / "skills_dag.json", dag)
    _ecrire_json(Path(dest) / "exercises.json", {**exercices, "exercises": avec_figures(exercices["exercises"])})
    _ecrire_json(Path(dest) / "mindmaps.json", {**cartes, "mindmaps": cartes_avec_figures(cartes["mindmaps"])})
    defis = defis if defis is not None else charger_defis()
    defis["metadata"]["total_flashcards"] = len(defis["flashcards"])
    _ecrire_json(Path(dest) / "flashcards.json", defis)
    sup = charger_super()
    sup["metadata"]["total_super"] = len(sup["super"])
    _ecrire_json(Path(dest) / "super.json", {**sup, "super": avec_figures(sup["super"])})
    # Sujets d'examen (A12) en forme complete : la demonstration corrige seule.
    sujets = sujets_avec_figures(charger_sujets())
    _ecrire_json(Path(dest) / "sujets.json", {"metadata": {"version": "1", "total_sujets": len(sujets)}, "sujets": sujets})


def main() -> int:
    commande = sys.argv[1] if len(sys.argv) > 1 else ""
    if commande == "export-app":
        exporter_app(*charger())
        print(f"Contenu exporte vers {APP_CONTENT}")
        return 0
    if commande == "stats":
        dag, exos, cartes = charger()
        defis = charger_defis()
        sup = charger_super()
        print(f"{len(dag['skills'])} competences, {len(exos['exercises'])} exercices, {len(cartes['mindmaps'])} cartes, "
              f"{len(defis['flashcards'])} cartes defi, {len(sup['super'])} super exercices")
        for d in dag["metadata"]["domains"]:
            print(f"  {d['id']} {d['name']} : {d['count']}")
        return 0
    print(__doc__)
    return 1


if __name__ == "__main__":
    raise SystemExit(main())
