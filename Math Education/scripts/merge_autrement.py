r"""
Fusionne un lot « Voir autrement » et etiquettes methode (etapes A7, A8) dans le contenu.

Le lot est un fichier JSON au format de _travail/A7_pedagogies/exemples_C.json :

    {
      "exemples": [ {"mindmap_id": "MM-C-02", "autrement": [ {...}, ... ]}, ... ],
      "figures":  { "MM-C-02-A01": {"type": "bandes", "params": {...}, "alt": "..."}, ... },
      "methodes": { "exercices": {"EX-C004-D-01": "variation", ...},
                    "defis":     {"FC-C004-02": "autocontrole", ...} }
    }

(« cartes » est accepte a la place de « exemples » ; « figures » et « methodes »
sont facultatifs ; une methode null retire l'etiquette.) Autres cles ignorees.

Le script :
  1. pose `autrement` dans chaque carte (format : schemas/mindmaps.schema.json) ;
  2. ecrit les figures dans content/figures/<nom>.json ;
  3. pose `methode` sur les exercices et les cartes defi listes ;
  4. lance le validateur complet sur une copie du contenu.

Refuse de fusionner (rien n'est ecrit) si une carte, un exercice ou un defi est
absent, si une carte a deja des explications, une figure existe avec un autre
contenu, ou une etiquette differente est deja posee (sauf --remplacer), ou si la
validation echoue. Sans --apply, la fusion est simulee sur une copie du contenu
et validee : c'est le controle que lance le redacteur.

Usage :
    python .\scripts\merge_autrement.py _travail\A8_pedagogies\lot_C.json [--remplacer] [--apply]
"""

from __future__ import annotations

import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import contenu  # noqa: E402
import figures  # noqa: E402


class LotRefuse(Exception):
    """Le lot ne peut pas etre fusionne : le message dit pourquoi."""


def lire_lot(chemins: list[Path]) -> tuple[list[dict], dict, dict, dict]:
    """(blocs de cartes, figures, methodes d'exercices, methodes de defis) de tous les fichiers."""
    blocs: list[dict] = []
    figs: dict = {}
    m_exos: dict = {}
    m_defis: dict = {}
    for chemin in chemins:
        data = json.loads(Path(chemin).read_text(encoding="utf-8"))
        if isinstance(data, list):
            data = {"exemples": data}
        blocs += data.get("exemples", []) + data.get("cartes", [])
        for nom, spec in (data.get("figures") or {}).items():
            if nom in figs and figs[nom] != spec:
                raise LotRefuse(f"figure {nom} decrite deux fois, differemment")
            figs[nom] = spec
        methodes = data.get("methodes") or {}
        m_exos.update(methodes.get("exercices") or {})
        m_defis.update(methodes.get("defis") or {})
    return blocs, figs, m_exos, m_defis


def fusionner(cartes: dict, exos: dict, defis: dict, blocs: list[dict], m_exos: dict, m_defis: dict,
              remplacer: bool) -> None:
    """Pose le lot dans les structures chargees (en memoire)."""
    par_id = {c["id"]: c for c in cartes["mindmaps"]}
    vus: set[str] = set()
    for b in blocs:
        mid = b.get("mindmap_id") or b.get("id")
        if mid not in par_id:
            raise LotRefuse(f"carte absente du contenu : {mid}")
        if mid in vus:
            raise LotRefuse(f"carte {mid} presente deux fois dans le lot")
        vus.add(mid)
        if not isinstance(b.get("autrement"), list):
            raise LotRefuse(f"carte {mid} : `autrement` doit etre une liste")
        if par_id[mid].get("autrement") and not remplacer:
            raise LotRefuse(f"carte {mid} : a deja des explications (--remplacer pour les remplacer)")
        par_id[mid]["autrement"] = b["autrement"]

    for objets, etiquettes, quoi in ((exos["exercises"], m_exos, "exercice"), (defis["flashcards"], m_defis, "carte defi")):
        index = {o["id"]: o for o in objets}
        for oid, methode in etiquettes.items():
            if oid not in index:
                raise LotRefuse(f"{quoi} absent du contenu : {oid}")
            avant = index[oid].get("methode")
            if avant is not None and avant != methode and not remplacer:
                raise LotRefuse(f"{quoi} {oid} : deja etiquete {avant} (--remplacer pour changer)")
            if methode is None:
                index[oid].pop("methode", None)
            else:
                index[oid]["methode"] = methode


def poser_figures(figs: dict, dossier: Path, remplacer: bool, ecrire: bool) -> None:
    """Controle (et ecrit si `ecrire`) les descriptions de figures du lot."""
    for nom, spec in figs.items():
        if not figures.NOM_FIGURE.match(nom):
            raise LotRefuse(f"figure {nom} : nom invalide (lettres, chiffres, - et _)")
        try:
            figures.rendre(spec)
        except figures.FigureInvalide as exc:
            raise LotRefuse(f"figure {nom} : {exc}") from exc
        chemin = dossier / f"{nom}.json"
        if chemin.is_file() and json.loads(chemin.read_text(encoding="utf-8")) != spec and not remplacer:
            raise LotRefuse(f"figure {nom} : existe deja avec un autre contenu (--remplacer pour la remplacer)")
        if ecrire:
            contenu._ecrire_json(chemin, spec)


def ecrire_tout(dag: dict, exos: dict, cartes: dict, defis: dict, figs: dict, racine: Path, remplacer: bool) -> None:
    poser_figures(figs, racine / "figures", remplacer, ecrire=True)
    contenu.ecrire(dag, exos, cartes, racine)
    contenu.ecrire_defis(defis, racine)


def valider(racine: Path) -> tuple[bool, str]:
    env = {**os.environ, "PYTHONIOENCODING": "utf-8", "MATH_EDU_CONTENT_DIR": str(racine)}
    env.pop("MATH_EDU_FIGURES_EXTRA", None)  # seules les figures de la copie comptent
    r = subprocess.run([sys.executable, str(contenu.ROOT / "scripts" / "validate_content.py")],
                       capture_output=True, text=True, encoding="utf-8", errors="replace", env=env)
    if r.returncode != 0 and "Validation" not in r.stdout:
        return False, "Le validateur a plante :\n" + r.stderr[-3000:]
    return r.returncode == 0, r.stdout


def extrait(sortie: str, ids: set[str]) -> str:
    """Les lignes du validateur qui concernent le lot, le compteur A7 et toutes les erreurs."""
    motif = re.compile("|".join(re.escape(i) for i in sorted(ids, key=len, reverse=True))) if ids else None
    garder, section = [], None
    for ligne in sortie.splitlines():
        if re.match(r"^\d+ ERREUR", ligne):
            section = "erreurs"
        elif re.match(r"^\d+ avertissement", ligne):
            section = None
        elif ligne.startswith("Voir autrement et methodes"):
            section = "compteur"
        elif section == "compteur" and not ligne.startswith("  "):
            section = None
        if section or (motif and motif.search(ligne)) or "Validation" in ligne or "voir autrement (" in ligne:
            garder.append(ligne)
    return "\n".join(garder)


def main() -> int:
    chemins = [Path(a) for a in sys.argv[1:] if not a.startswith("--")]
    if not chemins:
        print(__doc__)
        return 1
    appliquer = "--apply" in sys.argv
    remplacer = "--remplacer" in sys.argv

    dag, exos, cartes = contenu.charger()
    defis = contenu.charger_defis()
    try:
        blocs, figs, m_exos, m_defis = lire_lot(chemins)
        fusionner(cartes, exos, defis, blocs, m_exos, m_defis, remplacer)
        poser_figures(figs, contenu.CONTENT / "figures", remplacer, ecrire=False)
    except (LotRefuse, json.JSONDecodeError) as exc:
        print(f"Fusion annulee : {exc}", file=sys.stderr)
        return 1

    n_expl = sum(len(b["autrement"]) for b in blocs)
    print(f"{n_expl} explication(s) pour {len(blocs)} carte(s), {len(figs)} figure(s), "
          f"{len(m_exos)} exercice(s) et {len(m_defis)} carte(s) defi etiquetes")

    # Toujours valider sur une copie d'abord : une fusion refusee ne laisse rien.
    with tempfile.TemporaryDirectory() as tmp:
        copie = Path(tmp) / "content"
        shutil.copytree(contenu.CONTENT, copie)
        ecrire_tout(json.loads(json.dumps(dag)), json.loads(json.dumps(exos)), json.loads(json.dumps(cartes)),
                    json.loads(json.dumps(defis)), figs, copie, remplacer)
        ok, sortie = valider(copie)

    ids = {b.get("mindmap_id") or b.get("id") for b in blocs} | set(figs) | set(m_exos) | set(m_defis)
    print(extrait(sortie, ids))
    if not ok:
        print("\nValidation ECHOUEE : rien n'est ecrit.")
        return 1

    if not appliquer:
        print("\nSimulation. Relancer avec --apply.")
        return 0

    ecrire_tout(dag, exos, cartes, defis, figs, contenu.CONTENT, remplacer)
    print("\nFusion ecrite, validation reussie.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
