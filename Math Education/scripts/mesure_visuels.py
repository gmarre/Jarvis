"""Mesure des visuels du contenu, classe par classe (retours du 25 novembre 2026, V5).

Ce que l'on compte, sans rien modifier :
- les lecons (cartes mentales) : parties `##`, explications « Voir autrement »,
  dont visuelles (methodes `image` et `barres`), et surtout la **couverture** :
  la part des parties `##` qui ont au moins une explication visuelle ;
- les exercices : la part de ceux qui ont une figure.

Le but suivi (V1, V2) : chaque partie `##` d'une lecon a au moins un visuel,
du CP a la 3e d'abord. Une carte est rangee dans sa plus petite classe.

Usage :
    python scripts/mesure_visuels.py            tableau a l'ecran
    python scripts/mesure_visuels.py --ecrire   met a jour pilotage/MESURE_VISUELS.md
                                                et ajoute une ligne datee a son historique
"""

from __future__ import annotations

import argparse
import datetime as dt
import re
import sys
from collections import defaultdict
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import contenu  # noqa: E402

RACINE = Path(__file__).resolve().parent.parent
SORTIE = RACINE / "pilotage" / "MESURE_VISUELS.md"

CLASSES = ["CP", "CE1", "CE2", "CM1", "CM2", "6e", "5e", "4e", "3e", "2nde", "1re", "Tle"]
VISUELLES = {"image", "barres"}
DEBUT_HISTORIQUE = "## Historique"


def rang(classe: str) -> int:
    return CLASSES.index(classe) if classe in CLASSES else len(CLASSES)


def parties_de(markdown: str) -> list[tuple[str, str]]:
    """Les parties `##` d'une carte : (titre, texte de la partie)."""
    parties: list[tuple[str, list[str]]] = []
    for ligne in markdown.splitlines():
        if ligne.startswith("## "):
            parties.append((ligne[3:].strip(), []))
        elif parties:
            parties[-1][1].append(ligne)
    return [(t, "\n".join(l)) for t, l in parties]


def normalise(texte: str) -> str:
    return re.sub(r"\s+", " ", texte.replace("*", "")).strip()


def mesurer() -> dict[str, dict[str, int]]:
    par_classe: dict[str, dict[str, int]] = defaultdict(lambda: defaultdict(int))

    dag, exercices, cartes = contenu.charger()
    for carte in cartes["mindmaps"]:
        classe = min(carte.get("school_levels") or ["?"], key=rang)
        m = par_classe[classe]
        parties = parties_de(carte.get("markdown", ""))
        visuelles = [a for a in carte.get("autrement", []) if a.get("methode") in VISUELLES]
        m["lecons"] += 1
        m["parties"] += len(parties)
        m["autrement"] += len(carte.get("autrement", []))
        m["autrement_visuels"] += len(visuelles)
        if visuelles:
            m["lecons_avec_visuel"] += 1
        # Une explication visuelle couvre la partie qui contient son idee d'ancrage.
        couvertes = set()
        for a in visuelles:
            idee = normalise(a.get("idee", ""))
            for i, (_, texte) in enumerate(parties):
                if idee and idee in normalise(texte):
                    couvertes.add(i)
                    break
        m["parties_couvertes"] += len(couvertes)

    niveaux = {s["id"]: s.get("school_level", "?") for s in dag["skills"]}
    for e in exercices["exercises"]:
        m = par_classe[niveaux.get(e.get("skill_id"), "?")]
        m["exercices"] += 1
        if e.get("image"):
            m["exercices_figure"] += 1
    return par_classe


def pct(a: int, b: int) -> str:
    return f"{round(100 * a / b)} %" if b else "-"


def tableau(par_classe: dict[str, dict[str, int]]) -> tuple[str, dict[str, int]]:
    lignes = [
        "| Classe | Leçons | Leçons avec un visuel | Parties `##` couvertes | « Voir autrement » visuels | Exercices avec figure |",
        "|---|---|---|---|---|---|",
    ]
    total: dict[str, int] = defaultdict(int)
    college: dict[str, int] = defaultdict(int)
    for classe in sorted(par_classe, key=rang):
        m = par_classe[classe]
        for k, v in m.items():
            total[k] += v
            if rang(classe) <= rang("3e"):
                college[k] += v
        lignes.append(ligne(classe, m))
    lignes.append(ligne("**CP à 3e**", college))
    lignes.append(ligne("**Tout**", total))
    return "\n".join(lignes), college


def ligne(nom: str, m: dict[str, int]) -> str:
    return (
        f"| {nom} | {m['lecons']} | {m['lecons_avec_visuel']} ({pct(m['lecons_avec_visuel'], m['lecons'])}) "
        f"| {m['parties_couvertes']} / {m['parties']} ({pct(m['parties_couvertes'], m['parties'])}) "
        f"| {m['autrement_visuels']} / {m['autrement']} ({pct(m['autrement_visuels'], m['autrement'])}) "
        f"| {m['exercices_figure']} / {m['exercices']} ({pct(m['exercices_figure'], m['exercices'])}) |"
    )


def main() -> None:
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("--ecrire", action="store_true", help="mettre a jour pilotage/MESURE_VISUELS.md")
    args = p.parse_args()

    texte, college = tableau(mesurer())
    print(texte)
    if not args.ecrire:
        return

    jour = dt.date.today().isoformat()
    histo = ""
    if SORTIE.exists():
        ancien = SORTIE.read_text(encoding="utf-8")
        if DEBUT_HISTORIQUE in ancien:
            histo = ancien.split(DEBUT_HISTORIQUE, 1)[1].strip("\n") + "\n"
    histo += (
        f"- {jour} : CP à 3e, parties couvertes {college['parties_couvertes']} / {college['parties']} "
        f"({pct(college['parties_couvertes'], college['parties'])}), leçons avec un visuel "
        f"{college['lecons_avec_visuel']} / {college['lecons']}, exercices avec figure "
        f"{college['exercices_figure']} / {college['exercices']}.\n"
    )
    SORTIE.write_text(
        "# Mesure des visuels (retours du 25 novembre 2026, V5)\n\n"
        "> Fichier écrit par `scripts/mesure_visuels.py --ecrire` : ne pas le modifier à la main, "
        "sauf l'historique. Un visuel de leçon est une explication « Voir autrement » à image ou en barres ; "
        "une partie `##` est couverte quand une de ses idées en a une. **But (V1, V2) : toutes les parties "
        "couvertes, du CP à la 3e d'abord.**\n\n"
        f"Dernière mesure : {jour}.\n\n" + texte + "\n\n" + DEBUT_HISTORIQUE + "\n\n" + histo,
        encoding="utf-8",
    )
    print(f"\nEcrit : {SORTIE.relative_to(RACINE)}")


if __name__ == "__main__":
    main()
