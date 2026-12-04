r"""
Validation du contenu pedagogique MATH EDUCATION.

C'est le script exige par la roadmap v2.0 :
  - section 2.2 : validation des 3 schemas JSON du contrat d'interface ;
  - Jalon 1, section 1.1 : "un script Python (networkx) qui detecte cycles,
    noeuds orphelins, prerequis inexistants et incoherences de niveau (un noeud
    CE1 qui depend d'un noeud de 3e, par exemple). A lancer a chaque
    modification du DAG."

A lancer sur chaque livraison de contenu, avant toute PR.

Usage :
    . .\tools\activate.ps1
    python .\scripts\validate_content.py

Codes de sortie : 0 si tout passe, 1 si au moins une erreur bloquante.
Les avertissements n'empechent pas la sortie 0 : ils signalent ce qui reste a
faire (competence sans exercice, sans carte mentale, contenu non relu).
"""

from __future__ import annotations

import json
import os
import re
import shutil
import subprocess
import sys
from pathlib import Path

import networkx as nx
from jsonschema import Draft202012Validator

sys.path.insert(0, str(Path(__file__).resolve().parent))
import contenu  # noqa: E402

PROJECT_ROOT = Path(__file__).resolve().parent.parent
SPEC_DIR = PROJECT_ROOT / "Spécifications DAG, Exos, Mindcards"
SCHEMA_DIR = SPEC_DIR / "schemas"
# Surchargeable : check_lot.py valide un lot dans une copie temporaire du
# contenu, sans toucher a la banque.
CONTENT_DIR = Path(os.environ.get("MATH_EDU_CONTENT_DIR", SPEC_DIR / "content"))

# Ordre scolaire : sert a detecter qu'une competence depend d'une competence
# enseignee plus tard, ce qui rendrait le noeud inatteignable pour l'eleve.
LEVEL_ORDER = [
    "CP", "CE1", "CE2", "CM1", "CM2",
    "6e", "5e", "4e", "3e",
    "2nde", "1ere", "Terminale",
]
LEVEL_RANK = {lvl: i for i, lvl in enumerate(LEVEL_ORDER)}

errors: list[str] = []
warnings: list[str] = []



PARCOURS = ("specialite", "integree", "techno")


def controles_parcours(skills: list, by_id: dict) -> list[str]:
    """Parcours du lycee (decision de Gauthier du 3 decembre 2026).

    La 1re et la terminale ont trois parcours (specialite maths, maths integrees
    a l'enseignement scientifique, tronc commun techno) ; l'application ne
    montre a l'eleve que les noeuds du sien. Une notion commune est un seul
    noeud qui liste ses parcours, et chaque parcours doit avoir sa chaine
    complete : un prerequis de 1re ou de terminale porte tous les parcours du
    noeud qui s'appuie sur lui (la 2nde et le college sont communs a tous).
    """
    erreurs = []
    for s in skills:
        pc = s.get("parcours")
        if pc is not None and s["school_level"] not in ("1ere", "Terminale"):
            erreurs.append(f"DAG : {s['id']} ({s['school_level']}) a un champ parcours, reserve a la 1re et a la terminale")
        if s["school_level"] == "1ere" and not pc:
            erreurs.append(f"DAG : {s['id']} (1re) n'a pas de parcours ({', '.join(PARCOURS)})")
        for x in pc or []:
            if x not in PARCOURS:
                erreurs.append(f"DAG : {s['id']} a un parcours inconnu '{x}'")
        for p in s["prerequisites"]:
            parent = by_id.get(p)
            if not parent or not pc or not parent.get("parcours"):
                continue
            manquants = [x for x in pc if x not in parent["parcours"]]
            if manquants:
                erreurs.append(f"DAG : {s['id']} (parcours {', '.join(manquants)}) depend de {p}, absent de ce parcours : chaine incomplete")
    return erreurs

def err(msg: str) -> None:
    errors.append(msg)


def warn(msg: str) -> None:
    warnings.append(msg)


def load_json(path: Path) -> dict | None:
    if not path.is_file():
        return None
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except json.JSONDecodeError as exc:
        err(f"{path.name} : JSON invalide ligne {exc.lineno}, colonne {exc.colno} - {exc.msg}")
        return None


def validate_schema(data: dict, schema_path: Path, label: str) -> None:
    schema = load_json(schema_path)
    if schema is None:
        err(f"Schema introuvable ou illisible : {schema_path}")
        return
    validator = Draft202012Validator(schema)
    found = 0
    for issue in sorted(validator.iter_errors(data), key=lambda e: list(e.path)):
        location = "/".join(str(p) for p in issue.path) or "(racine)"
        err(f"{label} : {location} - {issue.message}")
        found += 1
        if found >= 20:
            err(f"{label} : ... erreurs de schema suivantes tronquees")
            break


def check_dag(dag: dict, exercises: dict | None, mindmaps: dict | None) -> None:
    skills = dag["skills"]
    by_id = {s["id"]: s for s in skills}

    # --- doublons ---
    if len(by_id) != len(skills):
        seen: set[str] = set()
        for s in skills:
            if s["id"] in seen:
                err(f"DAG : competence en double - {s['id']}")
            seen.add(s["id"])

    # --- coherence des compteurs de metadata ---
    meta = dag["metadata"]
    if meta["total_skills"] != len(skills):
        err(f"DAG : metadata.total_skills = {meta['total_skills']} mais {len(skills)} competences presentes")
    counts: dict[str, int] = {}
    for s in skills:
        counts[s["domain"]] = counts.get(s["domain"], 0) + 1
    for d in meta["domains"]:
        if counts.get(d["id"], 0) != d["count"]:
            err(f"DAG : domaine {d['id']} annonce {d['count']} competences, {counts.get(d['id'], 0)} presentes")

    # --- prerequis inexistants ---
    graph = nx.DiGraph()
    for s in skills:
        graph.add_node(s["id"])
    for s in skills:
        for p in s["prerequisites"]:
            if p not in by_id:
                err(f"DAG : {s['id']} a pour prerequis {p}, qui n'existe pas dans ce fichier")
            else:
                graph.add_edge(p, s["id"])

    # --- acyclicite ---
    if not nx.is_directed_acyclic_graph(graph):
        for cycle in nx.simple_cycles(graph):
            err(f"DAG : cycle detecte - {' -> '.join(cycle)} -> {cycle[0]}")
    else:
        print(f"  acyclicite            OK  ({graph.number_of_nodes()} noeuds, {graph.number_of_edges()} aretes)")

    # --- incoherences de niveau ---
    level_issues = 0
    for s in skills:
        rank = LEVEL_RANK.get(s["school_level"])
        if rank is None:
            err(f"DAG : {s['id']} a un niveau inconnu '{s['school_level']}'")
            continue
        for p in s["prerequisites"]:
            parent = by_id.get(p)
            if not parent:
                continue
            prank = LEVEL_RANK.get(parent["school_level"])
            if prank is not None and prank > rank:
                err(
                    f"DAG : {s['id']} ({s['school_level']}) depend de {p} ({parent['school_level']}), "
                    f"enseigne plus tard - la competence serait inatteignable"
                )
                level_issues += 1
    if level_issues == 0:
        print("  coherence des niveaux OK")

    # --- parcours du lycee (decision de Gauthier du 3 decembre 2026) ---
    erreurs_parcours = controles_parcours(skills, by_id)
    for e in erreurs_parcours:
        err(e)
    if not erreurs_parcours:
        print("  parcours du lycee     OK")

    # --- noeuds orphelins (ni prerequis, ni consequence) ---
    for node in graph.nodes:
        if graph.in_degree(node) == 0 and graph.out_degree(node) == 0:
            warn(f"DAG : {node} est isole (aucun prerequis, aucune competence ne s'appuie dessus)")

    # --- seuils de maitrise ---
    for s in skills:
        mt = s["mastery_threshold"]
        if mt["required"] > mt["out_of"]:
            err(f"DAG : {s['id']} a un seuil impossible ({mt['required']} sur {mt['out_of']})")

    # --- references croisees vers les exercices ---
    if exercises is not None:
        ex_by_id = {e["id"]: e for e in exercises["exercises"]}
        for s in skills:
            for ex_id in s["exercise_ids"]:
                if ex_id not in ex_by_id:
                    err(f"DAG : {s['id']} reference l'exercice {ex_id}, absent de exercises.json")
                elif ex_by_id[ex_id]["skill_id"] != s["id"]:
                    err(
                        f"Exercices : {ex_id} est rattache a {s['id']} dans le DAG "
                        f"mais declare skill_id={ex_by_id[ex_id]['skill_id']}"
                    )
            if not s["exercise_ids"]:
                warn(f"DAG : {s['id']} n'a aucun exercice")

        for e in exercises["exercises"]:
            if e["skill_id"] not in by_id:
                err(f"Exercices : {e['id']} porte sur {e['skill_id']}, competence absente du DAG")
            # l'identifiant doit refleter la competence et le niveau annonces
            expected_letter = {"decouverte": "D", "entrainement": "E", "maitrise": "M"}[e["level"]]
            parts = e["id"].split("-")
            if parts[1] != e["skill_id"]:
                err(f"Exercices : {e['id']} ne correspond pas a skill_id={e['skill_id']}")
            if parts[2] != expected_letter:
                err(f"Exercices : {e['id']} annonce le niveau '{e['level']}' ({expected_letter} attendu dans l'id)")

        # doublons d'identifiants
        if len(ex_by_id) != len(exercises["exercises"]):
            err("Exercices : au moins un identifiant est en double")
        if exercises["metadata"]["total_exercises"] != len(exercises["exercises"]):
            err(
                f"Exercices : metadata.total_exercises = {exercises['metadata']['total_exercises']} "
                f"mais {len(exercises['exercises'])} exercices presents"
            )

        # un QCM doit designer une proposition existante
        for e in exercises["exercises"]:
            if e["type"] == "qcm":
                keys = {c["key"] for c in e.get("choices", [])}
                if str(e["answer"]["value"]) not in keys:
                    err(f"Exercices : {e['id']} a pour reponse '{e['answer']['value']}', absente des propositions")
            elif e["type"] == "ordre":
                check_ordre(e, f"Exercices : {e['id']}")

    # --- references croisees vers les cartes mentales ---
    if mindmaps is not None:
        mm_by_id = {m["id"]: m for m in mindmaps["mindmaps"]}
        for s in skills:
            mid = s["mindmap_id"]
            if mid is None:
                warn(f"DAG : {s['id']} n'a pas de carte mentale")
            elif mid not in mm_by_id:
                err(f"DAG : {s['id']} reference la carte {mid}, absente de mindmaps.json")

        for m in mindmaps["mindmaps"]:
            for sid in m["skill_ids"]:
                if sid not in by_id:
                    err(f"Cartes : {m['id']} couvre {sid}, competence absente du DAG")
            # Markmap attend un seul titre de niveau 1
            h1 = [ln for ln in m["markdown"].splitlines() if ln.startswith("# ")]
            if len(h1) != 1:
                err(f"Cartes : {m['id']} contient {len(h1)} titres de niveau 1, un seul est attendu")
        if mindmaps["metadata"]["total_mindmaps"] != len(mindmaps["mindmaps"]):
            err(
                f"Cartes : metadata.total_mindmaps = {mindmaps['metadata']['total_mindmaps']} "
                f"mais {len(mindmaps['mindmaps'])} cartes presentes"
            )

    # --- etat de relecture (regle d'or roadmap section 9) ---
    if exercises is not None:
        not_validated = [e["id"] for e in exercises["exercises"] if e["review_status"] != "valide"]
        if not_validated:
            warn(
                f"Exercices : {len(not_validated)} exercice(s) pas encore en etat 'valide'. "
                "Aucun ne doit partir en production sans relecture humaine de Marius."
            )


# ---------------------------------------------------------------------------
#  Controle du champ numerique par niveau
# ---------------------------------------------------------------------------
# Le programme officiel borne explicitement les nombres manipulables a chaque
# niveau. Un exercice mathematiquement juste mais hors de ces bornes est
# inutilisable pour l'eleve auquel il est destine. Ce controle a ete ajoute
# apres la relecture du lot 001, ou 12 exercices sur 69 (17,4 %) etaient hors
# champ sans qu'aucun outil ne le detecte. Voir QUALITY.md.

# Plus grand entier manipulable. None = pas de borne a ce niveau.
#   "Les connaissances et les savoir-faire attendus concernent les nombres
#    entiers jusqu'a cent."            (cycle 2, CP)
#   "... les nombres jusqu'a mille."   (cycle 2, CE1)
#   "... les nombres jusqu'a 10 000."  (cycle 2, CE2)
MAX_ENTIER = {
    "CP": 100,
    "CE1": 1000,
    "CE2": 10000,
    "CM1": 1000000,
    "CM2": 1000000000,
}

# Denominateurs autorises.
#   "Les fractions rencontrees au CE1 ont un denominateur egal a 2, 3, 4, 5, 6,
#    8 ou 10."                                                  (cycle 2, CE1)
#   "Les fractions rencontrees au CE2 ont un denominateur inferieur ou egal a
#    douze et sont toutes inferieures ou egales a un."           (cycle 2, CE2)
#   "Les fractions rencontrees au CM1 ont toutes un denominateur inferieur ou
#    egal a 20."                                                 (cycle 3, CM1)
#   "... inferieur ou egal a 60."                                (cycle 3, CM2)
DENOMINATEURS_AUTORISES = {"CE1": {2, 3, 4, 5, 6, 8, 10}}
MAX_DENOMINATEUR = {"CE2": 12, "CM1": 20, "CM2": 60}
# Niveaux ou toute fraction doit rester inferieure ou egale a 1.
FRACTIONS_INFERIEURES_A_UN = {"CE1", "CE2"}

# Les fractions decimales echappent au plafond de denominateur : le cycle 3 les
# etudie pour elles-memes (« Interpreter, representer, ecrire et lire des
# fractions decimales », CM1 ; « L'etude des nombres decimaux s'etend aux
# milliemes », CM2). Sans cette exception, aucun exercice de 37/100 au CM1 ne
# passait (etape 2, domaine D).
FRACTIONS_DECIMALES = {"CM1": {10, 100}, "CM2": {10, 100, 1000}}


def _denominateur_hors_plafond(niveau: str, den: int, max_den: int | None) -> bool:
    if max_den is None or den <= max_den:
        return False
    return den not in FRACTIONS_DECIMALES.get(niveau, set())

_ESPACES_MILLIERS = re.compile(r"(?<=\d)(?:\\,|[\s\u00a0\u202f])(?=\d)")
_ENTIER = re.compile(r"\d+")
_FRAC_LATEX = re.compile(r"\\frac\{(\d+)\}\{(\d+)\}")
_FRAC_PLATE = re.compile(r"(?<![\d/])(\d+)\s*/\s*(\d+)(?![\d/])")


def _normalise(texte: str) -> str:
    """Recolle les separateurs de milliers : '4 302' et '4\\,302' -> '4302'."""
    return _ESPACES_MILLIERS.sub("", texte)


def _entiers(texte: str) -> list[int]:
    """Entiers d'un texte, hors ceux deja consommes par une fraction."""
    t = _normalise(texte)
    t = _FRAC_LATEX.sub(" ", t)
    t = _FRAC_PLATE.sub(" ", t)
    return [int(m) for m in _ENTIER.findall(t)]


def _fractions(texte: str) -> list[tuple[int, int]]:
    t = _normalise(texte)
    return [(int(a), int(b)) for a, b in _FRAC_LATEX.findall(t) + _FRAC_PLATE.findall(t)]


def _textes_exercice(ex: dict) -> list[tuple[str, str, bool]]:
    """(libelle, texte, bloquant) pour chaque zone de texte d'un exercice.

    Enonce et reponse sont bloquants : c'est ce que l'eleve doit traiter.
    Propositions et corrige ne sont qu'avertissements : un distracteur peut
    legitimement sortir du champ pour materialiser une erreur.
    """
    zones = [("enonce", ex["statement"], True)]
    val = ex["answer"].get("value")
    if isinstance(val, (int, str)):
        zones.append(("reponse", str(val), True))
    for c in ex.get("choices", []):
        zones.append((f"proposition {c['key']}", c["text"], False))
    for i, s in enumerate(ex["solution_steps"], 1):
        zones.append((f"corrige etape {i}", s, False))
    return zones


def check_validation_tests(dag: dict) -> None:
    """Le validation_test doit lui aussi respecter le champ numerique du niveau.

    C'est la cause racine des exercices hors niveau : le generateur suit
    fidelement une consigne fausse. Cinq occurrences du meme mecanisme ont ete
    constatees sur trois relectures successives (A004, A008, C009, C012, C004),
    a chaque fois corrigees une par une. Ce controle traite la classe.
    """
    for s in dag["skills"]:
        niveau = s["school_level"]
        texte = s["validation_test"]
        plafond = MAX_ENTIER.get(niveau)
        autorises = DENOMINATEURS_AUTORISES.get(niveau)
        max_den = MAX_DENOMINATEUR.get(niveau)

        if plafond is not None:
            hors = sorted({n for n in _entiers(texte) if n > plafond})
            if hors:
                err(
                    f"Test de positionnement : {s['id']} ({niveau}, plafond {plafond}) "
                    f"utilise {', '.join(str(n) for n in hors)} - « {texte} »"
                )
        for num, den in _fractions(texte):
            if autorises is not None and den not in autorises:
                err(
                    f"Test de positionnement : {s['id']} ({niveau}) utilise le denominateur "
                    f"{den}, hors de {sorted(autorises)} - « {texte} »"
                )
            elif _denominateur_hors_plafond(niveau, den, max_den):
                err(
                    f"Test de positionnement : {s['id']} ({niveau}) utilise le denominateur "
                    f"{den} > {max_den} - « {texte} »"
                )
            if niveau in FRACTIONS_INFERIEURES_A_UN and num > den:
                err(
                    f"Test de positionnement : {s['id']} ({niveau}) utilise la fraction "
                    f"{num}/{den}, superieure a 1 - « {texte} »"
                )


_CLASSE_TITRE = re.compile(r"\b(CP|CE1|CE2|CM1|CM2|6e)\b")


def check_images(exercises: dict) -> None:
    """Chaque image renvoie a une description de figure qui se dessine.

    Les figures sont decrites en JSON (scripts/figures.py) et dessinees par
    script : une reference cassee, ou une description incoherente (point hors
    graduation, segment plus long que la regle), est bloquante.
    """
    import figures
    dossiers = figures.dossiers_figures(CONTENT_DIR)
    for ex in exercises["exercises"]:
        ref = ex.get("image")
        if not ref:
            continue
        try:
            figures.svg_de_reference(ref, dossiers)
        except (figures.FigureInvalide, json.JSONDecodeError) as exc:
            err(f"Figure : {ex['id']} : {exc}")


def check_angle_mesurable(dag: dict, exercises: dict) -> None:
    """Un angle cherche ne se lit pas au rapporteur sur la figure (etape 8).

    Des la 5e, la mesure n'est pas une preuve : un angle marque « ? » dont la
    reponse attendue est en degres doit etre dessine a au moins 5 degres de sa
    valeur, sinon un rapporteur pose sur l'ecran donne la reponse (releve aux
    lots M1 et M7 de l'etape 8, 13 exercices bloquants). Au cycle 3, mesurer
    est souvent la competence elle-meme : la regle ne s'y applique pas.
    """
    import math
    import figures
    niveau = {s["id"]: s["school_level"] for s in dag["skills"]}
    dossiers = figures.dossiers_figures(CONTENT_DIR)
    for ex in exercises["exercises"]:
        ref = ex.get("image")
        reponse = ex.get("answer", {})
        if not ref or niveau.get(ex.get("skill_id")) not in ("5e", "4e", "3e"):
            continue
        if ex.get("type") != "numerique" or reponse.get("unit") != chr(176):
            continue
        try:
            spec = json.loads(figures.trouver(ref, dossiers).read_text(encoding="utf-8"))
        except Exception:
            continue  # une reference cassee est signalee par check_images
        params = spec.get("params", {})
        points = params.get("points", {})
        for el in params.get("elements", []):
            sommets = el.get("angle")
            if not sommets or el.get("nom") != "?" or not all(p in points for p in sommets):
                continue
            # Coordonnees lues comme figures.py les lit : nombre, ou texte « 5.43 ».
            try:
                (ax, ay), (bx, by), (cx, cy) = (
                    tuple(float(figures._nombre(c, f'point {p}')) for c in points[p]) for p in sommets
                )
            except (figures.FigureInvalide, TypeError, ValueError):
                continue  # une figure illisible est signalee par check_images
            u, v = (ax - bx, ay - by), (cx - bx, cy - by)
            norme = math.hypot(*u) * math.hypot(*v)
            if norme == 0:
                continue
            dessine = math.degrees(math.acos(max(-1.0, min(1.0, (u[0] * v[0] + u[1] * v[1]) / norme))))
            try:
                attendu = float(reponse.get("value"))
            except (TypeError, ValueError):
                continue
            if abs(dessine - attendu) < 5:
                err(f"Figure mesurable : {ex['id']} dessine l'angle cherche a {dessine:.1f} degres pour "
                    f"une reponse de {attendu:g} ; l'ecarter d'au moins 5 degres")


def check_champ_cartes(mindmaps: dict | None) -> None:
    """Champ numerique des cartes, section par section.

    Une section ``##`` dont le titre porte une classe entre parentheses
    (« Comparer des masses (CE1) ») est lue par un eleve de cette classe : ses
    nombres respectent le meme plafond que les exercices. Avec plusieurs
    classes dans le titre, la plus petite fait foi. Une section sans classe
    n'est pas controlee. Constat de l'etape 4a : 1 400 g dans une section de
    CE1, que seul le controle des exercices aurait vu.
    """
    ordre = list(MAX_ENTIER)
    for mm in (mindmaps or {}).get("mindmaps", []):
        sections = re.split(r"(?m)^## ", mm.get("markdown", ""))[1:]
        for section in sections:
            titre, _, corps = section.partition("\n")
            dans_parentheses = " ".join(re.findall(r"\(([^)]*)\)", titre))
            classes = [c for c in _CLASSE_TITRE.findall(dans_parentheses) if c in MAX_ENTIER]
            if not classes:
                continue
            classe = min(classes, key=ordre.index)
            plafond = MAX_ENTIER[classe]
            hors = sorted({n for n in _entiers(section) if n > plafond})
            if hors:
                err(
                    f"Champ numerique : carte {mm['id']}, section « {titre.strip()} » "
                    f"({classe}, plafond {plafond}) utilise {', '.join(str(n) for n in hors)}"
                )


def check_champ_numerique(dag: dict, exercises: dict) -> None:
    niveaux = {s["id"]: s["school_level"] for s in dag["skills"]}

    for ex in exercises["exercises"]:
        niveau = niveaux.get(ex["skill_id"])
        if niveau is None:
            continue

        plafond = MAX_ENTIER.get(niveau)
        autorises = DENOMINATEURS_AUTORISES.get(niveau)
        max_den = MAX_DENOMINATEUR.get(niveau)

        for libelle, texte, bloquant in _textes_exercice(ex):
            signaler = err if bloquant else warn

            if plafond is not None:
                hors = sorted({n for n in _entiers(texte) if n > plafond})
                if hors:
                    signaler(
                        f"Champ numerique : {ex['id']} ({niveau}, plafond {plafond}) "
                        f"utilise {', '.join(str(n) for n in hors)} dans {libelle}"
                    )

            for num, den in _fractions(texte):
                if autorises is not None and den not in autorises:
                    signaler(
                        f"Champ numerique : {ex['id']} ({niveau}) utilise le denominateur {den} "
                        f"dans {libelle} ; autorises : {sorted(autorises)}"
                    )
                elif _denominateur_hors_plafond(niveau, den, max_den):
                    signaler(
                        f"Champ numerique : {ex['id']} ({niveau}) utilise le denominateur {den} "
                        f"dans {libelle} ; maximum {max_den}"
                    )
                if niveau in FRACTIONS_INFERIEURES_A_UN and num > den:
                    signaler(
                        f"Champ numerique : {ex['id']} ({niveau}) utilise la fraction {num}/{den}, "
                        f"superieure a 1, dans {libelle}"
                    )


# ---------------------------------------------------------------------------
#  Une notation ne s'emploie qu'une fois enseignee
# ---------------------------------------------------------------------------
# L'eleve parcourt le DAG lineairement. Un exercice ne peut donc pas employer
# une notation dont la competence introductrice n'est pas un ancetre de la
# sienne : il la decouvrirait dans l'enonce.
# < et > ne sont plus controles (25 octobre 2026, Gauthier) : le programme du
# CP les emploie (« comparer, encadrer, intercaler des nombres entiers en
# utilisant les symboles =, < et > »), alors que A006, qui les introduisait
# ici, est au CE1. Permis des le CP, ils le sont dans toute classe.

NOTATIONS = {
    # Introduit au CE2 avec le sens de la division (etape 1, domaine B). Sans
    # cette entree, rien n'empechait un exercice de CP d'ecrire 12 ÷ 3.
    "B039": (re.compile(r"÷|\\div"), "le symbole ÷"),
    # Le signe × est introduit au CE1 avec la multiplication (B005). Sans cette
    # entree, un exercice de CP pouvait l'ecrire sans alerte (releve sur le lot G4).
    "B005": (re.compile(r"×|\\times"), "le signe ×"),
    # La virgule decimale arrive au CE1, pour les sommes d'argent (D016). Le
    # motif exige un chiffre de chaque cote : « 3, 5 et 7 » (liste) ne compte pas,
    # d'ou la consigne de separer les listes de nombres par « ; ».
    # Dans une formule KaTeX, la virgule s'ecrit {,} (sinon « 3, 5 ») : les deux
    # ecritures sont reconnues.
    "D016": (re.compile(r"\d(?:,|\{,\})\d"), "la virgule decimale"),
    # Le symbole % est introduit en 6e avec la definition du pourcentage (E032,
    # etape 3). Dans une formule KaTeX il s'ecrit \% (sinon il ouvre un
    # commentaire) : le motif reconnait les deux ecritures.
    # Etape 14 : le reste de Python (« n % 3 », « L[i] % 2 ») n'est pas un
    # pourcentage ; un % colle ou separe d'un espace apres un nom, un crochet ou
    # une parenthese fermante ne compte pas (arbitrage 23 du cartographe).
    "E032": (re.compile(r"(?<![A-Za-z_\])\]])(?<![A-Za-z_\])\]]\s)%"), "le symbole %"),
    # Unites d'aire et de volume (etape 4a, domaine P) : cm² arrive avec l'aire
    # mesuree au CM1 (P017), cm³ avec le volume en 6e (P026). Dans une formule
    # KaTeX, ^2 et ^3 sur une unite comptent aussi.
    # Un exposant apres une lettre d'unite (cm², m³) est une unite d'aire ou de
    # volume ; apres un nombre ou une parenthese (5², (−2)³), c'est une puissance
    # (etape 6, regles ci-dessous). Separes le 20 octobre 2026.
    "P017": (re.compile(r"(?:mm|cm|dm|km|hm|dam|m)²|(?:mm|cm|dm|km|m)\^\{?2"), "les unites d'aire (²)"),
    "P026": (re.compile(r"(?:mm|cm|dm|km|m)³|(?:mm|cm|dm|m)\^\{?3"), "les unites de volume (³)"),
    # Puissances (etape 6) : le carre et le cube d'un nombre arrivent en 5e
    # (A029), les autres exposants en 4e (A031), l'exposant negatif en 3e
    # (A036), la racine carree en 4e (A034).
    # Etape 7 (calcul litteral) : x² et x^{2} apres une lettre isolee sont aussi
    # un carre. « m » est exclu, pris par l'unite d'aire (P017) : la consigne de
    # l'etape 7 interdit m comme inconnue. Une lettre collee a une autre (cm²,
    # km²) reste une unite.
    "A029": (re.compile(r"(?<=[\d)])[²³]|(?<=[\d)}])\^\{?[23](?!\d)"
                        r"|(?<![A-Za-z\\])[a-ln-z](?:[²³]|\^\{?[23](?!\d))"
                        # Etape 8 : AB², le carre d'une longueur (Pythagore).
                        # Deux majuscules : les unites (cm², km²) sont en minuscules.
                        r"|(?<![A-Za-z])[A-Z]{2}(?:²|\^\{?2(?!\d))"), "un carre ou un cube (a², a³, AB²)"),
    "A031": (re.compile(r"(?<=[\d)])[⁰¹⁴⁵⁶⁷⁸⁹]|(?<=[\d)}])\^\{?(?:[4-9]|1\d|[01](?![\d.]))"), "un exposant autre que 2 et 3"),
    "A036": (re.compile(r"⁻|(?<=[\d)}])\^\{?-"), "un exposant negatif"),
    "A034": (re.compile(r"√|\\sqrt"), "la racine carree (√)"),
    # Inegalites larges (etape 7) : ⩽ et ⩾ arrivent avec les inequations de 3e
    # (F031) ; < et > restent libres. Commandes KaTeX \le, \leq, \leqslant
    # et leurs pendants ; \left n'est pas une inegalite.
    "F031": (re.compile(r"[≤≥⩽⩾]|\\[lg]e(?:q(?:slant)?)?(?![a-zA-Z])"), "les symboles ⩽ et ⩾"),
    # Le degre (symbole DEG) est introduit au CM2 a partir de l'angle droit (G022,
    # etape 4b). Ecrit par son code : invisible a la relecture sinon.
    # « °C » (temperature, etape 5) n'est pas un angle : le motif l'exclut.
    # Etape 8 (geometrie et grandeurs du cycle 4) : π arrive avec le perimetre
    # du disque (P023, 6e) ; cos, sin, tan avec la trigonometrie (G063, 3e) ;
    # la notation vecteur avec les vecteurs (G066, 3e). La fleche seule n'est
    # pas controlee : elle sert aussi aux programmes de calcul.
    "P023": (re.compile(r"π|\\pi(?![a-zA-Z])"), "le nombre π"),
    "G063": (re.compile(r"\b(?:cos|sin|tan)\b|\\(?:cos|sin|tan)(?![a-zA-Z])"), "cos, sin, tan"),
    "G066": (re.compile(r"\\overrightarrow|\\vec(?![a-zA-Z])"), "la notation vecteur"),
    "G022": (re.compile(chr(176) + r"(?!\s?C\b)|\^\{?\\circ(?!\}?\s*(?:\\text\{\s*)?C\b)"), "le symbole du degre"),
    # Etape 9 (proportionnalite du cycle 4, fonctions). Le programme reserve
    # ces mots a la 4e (« ratio », « quatrieme proportionnelle », « coefficient
    # multiplicateur ») et a la 3e (« Definir et connaitre le vocabulaire :
    # image, antecedents », fonctions lineaires, affines, carre). « Image »
    # seul reste aux transformations (G038) : seule l'image d'un nombre ou
    # « par f » compte. La fleche → reste libre (programmes de calcul).
    # Une seule entree par competence : J001 regroupe ses notations.
    "E001": (re.compile(r"\bratios?\b", re.I), "le mot « ratio »"),
    "E005": (re.compile(r"quatrièmes?\s+proportionnelles?", re.I), "« quatrième proportionnelle »"),
    "E016": (re.compile(r"coefficients?\s+multiplicateurs?", re.I), "« coefficient multiplicateur »"),
    "J001": (re.compile(r"(?<!en )\bfonctions?\b(?! d[eu'’])|antécédents?"
                        r"|\bimages?\s+(?:de|du)\s+\$?[−-]?\d|\bimages?\s+par\s+(?:la fonction|\$?[fgh]\b)"
                        r"|(?<![A-Za-z\\])[fgh]\((?:[a-z]|[−-]?\d)|↦|\\mapsto", re.I),
             "le vocabulaire des fonctions (fonction f, image, antécédent, f(x), ↦)"),
    "J004": (re.compile(r"𝒞|\\mathcal\{C\}"), "la notation 𝒞f d'une courbe"),
    "J006": (re.compile(r"fonctions?\s+linéaires?", re.I), "« fonction linéaire »"),
    "J005": (re.compile(r"fonctions?\s+affines?", re.I), "« fonction affine »"),
    "J008": (re.compile(r"fonction\s+carré", re.I), "« fonction carré »"),
    "J043": (re.compile(r"ordonnée\s+à\s+l.origine|coefficient\s+directeur", re.I),
             "« ordonnée à l'origine », « coefficient directeur »"),
    # Etape 10 (statistiques et probabilites). Chaque mot arrive avec l'attendu
    # qui le nomme (cartographe, §6). « Une chance sur deux » reste libre au
    # CM1 ; une probabilite ecrite comme un nombre n'arrive qu'en 6e (« passer
    # de la traduction d'une probabilite en termes de chances [...] a son
    # expression par le nombre »). « Diagramme circulaire » est reserve par
    # noeud et non par classe : une regle de classe toucherait les cartes qui
    # commencent avant le CM2. Une cle a plusieurs sources (tuple) permet le
    # mot dans les descendants de l'une ou l'autre : la mediane d'un triangle
    # (G053, 5e) precede la mediane statistique (K006, 4e).
    "L001": (re.compile(r"équiprobab", re.I), "« équiprobable »"),
    "L010": (re.compile(r"\b(?:\d+|une?|deux|trois|quatre|cinq|six|sept|huit|neuf|dix)\s+chances?\s+sur\s+"
                        r"(?!(?:deux|2)\b)", re.I), "« a chances sur b »"),
    "K041": (re.compile(r"diagrammes?\s+circulaires?", re.I), "« diagramme circulaire »"),
    "L006": (re.compile(r"probabilit[ée]s?\b[^.?!:]{0,80}?\b(?:est(?:\s+de)?|vaut|égale?(?:\s+à)?|=)\s*\$?(?:\\frac|\d)",
                        re.I), "une probabilité écrite comme un nombre"),
    "K047": (re.compile(r"effectifs?\s+cumulés?", re.I), "« effectifs cumulés »"),
    ("K006", "G053"): (re.compile(r"\bmédianes?\b", re.I), "« médiane »"),
    "K009": (re.compile(r"\bétendues?\b", re.I), "« étendue »"),
    # « Construire un arbre pondéré » (2nde, L041, etape 14) : le mot vient de
    # la moyenne ponderee (K044) ou de l'arbre (L041).
    ("K044", "L041"): (re.compile(r"pondér", re.I), "« moyenne pondérée », « arbre pondéré »"),
    "K008": (re.compile(r"quartiles?|\bQ[13]\b", re.I), "« quartile », Q1, Q3"),
    "K013": (re.compile(r"bo[iî]tes?\s+à\s+moustaches?", re.I), "« boîte à moustaches »"),
    # Notations ensemblistes de 4e : « Definir : complementaire, reunion,
    # intersection, ensemble vide ». P(2 ; 3), un point, ne compte pas.
    "L004": (re.compile(r"[ée]v[éè]nements?\s+contraires?|\\overline\{[A-Z]\}|Ā|Ā|\bnon\s+[A-Z]\b"
                        r"|∪|∩|∅|\\cup|\\cap|\\emptyset|\\varnothing"
                        r"|(?<![A-Za-z\\])P\s?\(\s*(?:non\s|\\overline|Ā|[A-Z]\s*(?:\)|∪|∩|\\c[au]p))"),
             "les notations des évènements (contraire, non A, ∪, ∩, ∅, P(A))"),
    # Etape 12 (seconde, nombres reels et fonctions ; rapport du cartographe,
    # _travail/L1/rapport_cartographe.md §8, arbitrage 17). Chaque mot arrive
    # avec le noeud qui l'enseigne. Le controle s'arme a la fusion du DAG de
    # l'etape (une cle absente du DAG est ignoree). Restent libres : « maximum »,
    # « minimum » (statistiques), « rationnel » (C034, 4e), « sens de variation »
    # (MM-J-01, 5e), « ordre croissant », et « amplitude » (amplitude thermique,
    # SX-B045-01).
    "J046": (re.compile(r"ensembles?\s+de\s+définition|valeurs?\s+interdites?", re.I),
             "« ensemble de définition », « valeur interdite »"),
    "J012": (re.compile(r"\b(?:dé)?croissantes?\s+sur\b|fonctions?\s+(?:strictement\s+)?(?:dé)?croissantes?"
                        r"|\bmonotones?\b", re.I), "« fonction croissante, décroissante », « monotone »"),
    "J018": (re.compile(r"tableaux?\s+de\s+variations?", re.I), "« tableau de variations »"),
    "J013": (re.compile(r"extr[ée]mums?", re.I), "« extremum »"),
    # Le tableau de signes arrive deux fois : lu sur une courbe (J049) et
    # dresse pour mx + p (J051), sans que l'un descende de l'autre.
    ("J049", "J051"): (re.compile(r"tableaux?\s+de\s+signes?", re.I), "« tableau de signes »"),
    "J050": (re.compile(r"taux\s+d.accroissement", re.I), "« taux d'accroissement »"),
    "J054": (re.compile(r"fonctions?\s+inverses?|hyperboles?", re.I), "« fonction inverse », « hyperbole »"),
    "J011": (re.compile(r"fonctions?\s+racines?\s+carrées?", re.I), "« fonction racine carrée »"),
    "J055": (re.compile(r"fonctions?\s+cubes?", re.I), "« fonction cube »"),
    "J031": (re.compile(r"fonctions?\s+valeurs?\s+absolues?", re.I), "« fonction valeur absolue »"),
    "A043": (re.compile(r"irrationnel", re.I), "« irrationnel »"),
    "A045": (re.compile(r"chiffres?\s+significatifs?", re.I), "« chiffres significatifs »"),
    # Etape 13 (seconde, arithmetique, calcul, vecteurs, droites ; rapport du
    # cartographe, _travail/L2/rapport_cartographe.md §9, arbitrage 19), meme
    # regle que l'etape 12. Sonde de la banque (26 novembre 2026) : aucun de ces
    # mots n'y est employe. Restent libres : « pente » seul (toit, jardin,
    # sujets du DNB, SX-G040-01), « repère orthonormé » (SX-J053-01), « norme »
    # seul (sujet du DNB), « inéquation quotient » (F033, MM-F-09), « multiple »,
    # « diviseur », « pair », « impair », « produit nul » (college).
    "H007": (re.compile(r"colinéa(?:ire|rité)s?", re.I), "« colinéaire », « colinéarité »"),
    "H008": (re.compile(r"vecteurs?\s+directeurs?|équations?\s+cartésiennes?", re.I),
             "« vecteur directeur », « équation cartésienne »"),
    # « pente de la droite », « d'une droite », « des droites », « de d »,
    # « de (AB) » ; « la pente de 12 % » d'une route reste libre.
    "H009": (re.compile(r"équations?\s+réduites?|pentes?\s+(?:de\s+la\s+droite|d.une\s+droite|des\s+droites"
                        r"|de\s+\$?\(?(?-i:d|[A-Z]{2})\)?(?![A-Za-zÀ-ÿ]))", re.I),
             "« équation réduite », « pente de la droite »"),
    "H023": (re.compile(r"bases?\s+orthonormées?", re.I), "« base orthonormée »"),
    "H006": (re.compile(r"normes?\s+(?:d.un|du|des)\s+vecteurs?", re.I), "« norme d'un vecteur »"),
    "H026": (re.compile(r"déterminants?", re.I), "« déterminant »"),
    # « inéquation quotient » (F033) ne compte pas.
    "F028": (re.compile(r"(?<![A-Za-zÀ-ÿ])équations?\s+quotients?", re.I), "« équation quotient »"),
}


# ---------------------------------------------------------------------------
#  Notations du lycee (L0a, PLAN_LYCEE.md §5)
# ---------------------------------------------------------------------------
# Meme regle que NOTATIONS : une notation ne s'emploie que dans les
# descendants de la competence qui l'introduit. Mais ces competences
# n'existent pas encore (le DAG s'arrete a la 3e) : le cartographe de chaque
# etape L1 a L9 inscrit ici, dans le quatrieme champ, l'identifiant de la
# competence qui introduit la notation. Le controle par le DAG s'applique alors
# exactement comme pour le college (check_notations).
# En attendant, et en plus ensuite, un plancher de classe tient lieu de garde-
# fou : la notation est refusee avant la premiere classe ou le programme la
# nomme (citation en commentaire). Sans lui, un exercice de 3e qui ecrirait ln
# passerait : check_notations ignore une cle absente du DAG.
# Le plancher est la PREMIERE classe ou le programme emploie la notation, meme
# en passant : il ne doit jamais refuser un emploi legitime ; la precision
# vient de la competence, une fois nommee.
# (motif, libelle, premiere classe, competences introductrices)

# Borne d'un intervalle : nombre (virgule ou point), ±∞, fraction, racine, π.
_BORNE = (r"[+−-]?\s*(?:\d+(?:[.,]\d+)?|\\infty(?![a-zA-Z])|∞|\\[dt]?frac\{[^{}]*\}\{[^{}]*\}"
          r"|\\sqrt\{[^{}]*\}|√\s*\d+|\\pi(?![a-zA-Z])|π)")

NOTATIONS_LYCEE = {
    # Ensembles de nombres, scindes a l'etape 12 (arbitrage 17 du cartographe,
    # 26 novembre 2026) : chaque ensemble a sa competence introductrice.
    # 2nde : « Ensemble ℝ des nombres réels, droite numérique. » (A041).
    # KaTeX accepte aussi \R et \reals.
    "reels": (re.compile(r"ℝ|\\mathbb\s*\{?R\}?|\\(?:R|reals|Reals)(?![a-zA-Z])"),
              "l'ensemble ℝ des réels", "2nde", ("A041",)),
    # 2nde : « Notations ℕ et ℤ. » ; « Ensemble 𝔻 des nombres décimaux. » (A042).
    "entiers_decimaux": (re.compile(r"[ℕℤ𝔻]|\\mathbb\s*\{?[NZD]\}?|\\(?:N|Z|natnums)(?![a-zA-Z])"),
                         "les ensembles ℕ, ℤ, 𝔻", "2nde", ("A042",)),
    # 2nde : « Ensemble ℚ des nombres rationnels. » (A043).
    "rationnels": (re.compile(r"ℚ|\\mathbb\s*\{?Q\}?|\\Q(?![a-zA-Z])"), "l'ensemble ℚ des rationnels", "2nde",
                   ("A043",)),
    # 2nde : « Intervalles de ℝ. Représentation graphique, notations du type
    # [a, +∞[, ] –∞, a], [a, b], etc. » (F034).
    "infini": (re.compile(r"∞|\\infty(?![a-zA-Z])"), "le symbole ∞", "2nde", ("F034",)),
    # Meme citation : un intervalle a bornes numeriques ([2 ; 5[, ]−∞ ; 1],
    # \left[ \frac{1}{2} ; 3 \right]). Le point-virgule seul separe les bornes
    # (convention de l'etape 12) : [AB] (segment) et [2, 3] (liste Python) ne
    # comptent pas. Une coordonnee s'ecrit entre parentheses.
    "intervalle_numerique": (re.compile(
        r"(?:\\(?:left|right)\s*)?[\[\]]\s*" + _BORNE + r"\s*;\s*" + _BORNE + r"\s*(?:\\(?:left|right)\s*)?[\[\]]"),
        "la notation d'un intervalle ([a ; b[)", "2nde", ("F034",)),
    # 2nde : « Notation en valeur absolue |a| pour la distance de a à 0.
    # Distance entre deux nombres réels. » (A046). Au college, la notation est
    # refusee par VOCABULAIRE_PROPORTIONNALITE (decision du 19 octobre 2026) ;
    # ici, |x − 3| et |a − b| comptent aussi. Pas apres une lettre, un \, un |
    # ou une accolade : {c|c|c} (tableau KaTeX) et ‖u‖ (norme) ne comptent pas.
    "valeur_absolue": (re.compile(r"(?<![a-zA-Z\\|{])\|\s*[-+−]?\s*(?:\d|[a-z]\b|\\sqrt|√)[^|$\n]{0,24}\|"
                                  r"|\\[lr]?vert(?![a-zA-Z])|\\left\s*\|"),
                       "la notation |x| de la valeur absolue", "2nde", ("A046",)),
    # 2nde : « savoir utiliser les symboles de base correspondants : Ø, ∈, ⊂,
    # ∩, ∪ » (∩, ∪ et Ø sont deja au college, L004). Introduits par A042.
    "appartenance": (re.compile(r"[∈∉⊂⊄⊆]|\\(?:in|notin|subset|subseteq|not\s*\\in)(?![a-zA-Z])"),
                     "les symboles ∈ et ⊂", "2nde", ("A042",)),
    # 2nde : « Base orthonormée. Coordonnées d'un vecteur. Expression de la
    # norme d'un vecteur. » En KaTeX : \| ou \lVert ... \rVert. Introduite
    # par H006 (cartographe de l'etape 13, arbitrage 19).
    "norme": (re.compile(r"‖|\\\||\\[lr]?Vert(?![a-zA-Z])"), "la norme ‖u‖ d'un vecteur", "2nde", ("H006",)),
    # 2nde : « Déterminant de deux vecteurs dans une base orthonormée, critère
    # de colinéarité. » Notation det(u⃗, v⃗) (arbitrage 12 de l'etape 13), en
    # KaTeX \det ; introduite par H026.
    "determinant": (re.compile(r"\\det(?![a-zA-Z])|(?<![A-Za-z\\])det\s*\("),
                    "la notation det(u, v) du déterminant", "2nde", ("H026",)),
    # 2nde : « on met en évidence les relations P(A) = Card(A)/Card(Ω) et
    # PB(A) = Card(A∩B)/Card(B) » (programme 2026 ; en 2019, c'etait en 1re).
    # 1re : « Distinguer P(A ∩ B), PA (B), PB (A). »
    "proba_cond": (re.compile(r"(?<![A-Za-z\\])P_\s*\{?\s*(?:\\overline\s*\{?\s*|\\bar\s*\{?\s*)?[A-Z]"),
                   "la notation P_A(B) d'une probabilité conditionnelle", "2nde", ("L014",)),
    # Etape 14 (2nde, cartographe, arbitrage 24) : « P(A) = Card(A)/Card(Ω) ».
    "cardinal": (re.compile(r"(?<![A-Za-z\\])Card\s*\}?\s*\("), "la notation Card(A)", "2nde", ("L014",)),
    # Algorithmique et programmation de 2nde : « le langage choisi est Python ».
    # Un bloc de code Python, print, def : introduits par Q012 ; les boucles
    # par Q014 (for ... in range) et Q015 (while) ; le hasard par Q019.
    "python": (re.compile(r"```\s*python|(?<![A-Za-z_])print\s*\(|(?<![A-Za-z_])def\s+[A-Za-z_]\w*\s*\("),
               "un programme Python", "2nde", ("Q012",)),
    "boucle_for": (re.compile(r"(?<![A-Za-z_])for\s+[A-Za-z_]\w*\s+in\s+range\b"),
                   "la boucle for ... in range", "2nde", ("Q014",)),
    "boucle_while": (re.compile(r"(?<![A-Za-z_])while\s"), "la boucle while", "2nde", ("Q015",)),
    "aleatoire": (re.compile(r"(?<![A-Za-z_])(?:random|randint|randrange)\s*\(|import\s+random|from\s+random\s+import"),
                  "le module random", "2nde", ("Q019",)),
    # 1re : « Notations : u(n), u_n, (u(n)), (u_n). » (u(n) seul est deja
    # employe en 2nde : « La notation u(n) est alors utilisée. »)
    "suite": (re.compile(r"(?<![A-Za-z\\])[uvw](?:_\s*\{?\s*(?:[nkp]|\d)|[ₙₖₚ₀₁₂₃₄₅₆₇₈₉])"),
              "la notation indicielle u_n d'une suite", "1ere", ('M001',)),
    # 1re : « Nombre dérivé d'une fonction en un point, comme limite du taux de
    # variation. Notation ƒ '(a). » Une lettre isolee suivie d'une apostrophe
    # droite ou d'un prime : l'elision du francais (l', d', qu') ne touche
    # jamais f, g, h, u, v seuls. En majuscule, seul F'(x) compte (primitive,
    # Tle) : A', G' sont des images de points au college (MM-G-07).
    "derivee": (re.compile(r"(?<![A-Za-z\\])(?:[fghuv](?:'|′|\^\s*\{?\s*\\prime)|[FG](?:'|′)\s*\()"),
                "la notation f' de la dérivée", "1ere", ('N007',)),
    # 1re : « Sur des exemples, introduction intuitive de la notion de limite,
    # finie ou infinie, ou l'absence de limite d'une suite » ; nombre dérivé
    # « comme limite du taux de variation ». Le mot « limite » reste libre.
    "limite": (re.compile(r"\\lim(?![a-zA-Z])|(?<![A-Za-z\\])lim(?![A-Za-z])"), "la notation lim", "1ere", ('N007', 'M014')),
    # 1re : « Fonction exponentielle » ; « Définition de la fonction
    # exponentielle comme unique fonction dérivable sur ℝ vérifiant ƒ ' = ƒ et
    # ƒ (0) = 1 ». e^x avec une lettre dans l'exposant : e² ou e^{2}, avec un
    # nombre seul, reste le carre d'une lettre (A029).
    "exponentielle": (re.compile(r"\\exp(?![a-zA-Z])|(?<![A-Za-z\\])exp\s*\(|\\mathrm\s*\{\s*e\s*\}"
                                 r"|(?<![A-Za-z\\])e\^(?:\{[^}]*[a-z\\][^}]*\}|[a-z(\\−-])"),
                      "la fonction exponentielle (e^x, exp)", "1ere", ('N039',)),
    # Etape 15 (1re, 4 decembre 2026) : notations nouvelles, motifs du cartographe
    # (`_travail/L4/rapport_cartographe.md` §10), sondes sur le contenu existant.
    'produit_scalaire': (re.compile('[a-zA-Z]⃗\\s*[·⋅]|\\\\cdot'), 'le produit scalaire u⃗ · v⃗', "1ere", ('H013',)),
    'esperance': (re.compile('(?<![A-Za-z\\\\_])E\\s*\\(\\s*[XYZG]\\s*[)²+−-]'), "l'espérance E(X)", "1ere", ('L019',)),
    'variance': (re.compile('(?<![A-Za-z\\\\_])V\\s*\\(\\s*[XYZG]\\s*\\)|σ\\s*\\(\\s*[XYZG]'), "la variance V(X) et l'écart type σ(X)", "1ere", ('L020',)),
    'variable_aleatoire': (re.compile('(?:P\\s*\\(|\\{)\\s*[XYZG]\\s*(?:=|⩽|⩾|<|>)\\s*[a-z0-9−-]'), "la notation P(X = a) d'une variable aléatoire", "1ere", ('L017',)),
    'exposant_reel': (re.compile('\\^\\s*\\{\\s*[−-]?\\s*\\d+,\\d|\\^\\s*\\{\\s*\\d+/\\d|\\^\\s*\\{\\s*1/n'), 'un exposant décimal ou fractionnaire', "1ere", ('N041', 'N039')),
    'liste_python': (re.compile('\\.append\\s*\\(|\\.remove\\s*\\(|(?<![A-Za-z_])del\\s+[A-Za-z_]\\w*\\['), 'les méthodes de liste de Python (append, remove, del)', "1ere", ('Q021',)),
    'comprehension': (re.compile('\\[[^\\]\\n]{0,40}\\bfor\\s+\\w+\\s+in\\b[^\\]\\n]{0,40}\\bif\\b[^\\]\\n]{0,40}\\]|\\[[^\\]\\n;]{1,20}\\bfor\\s+\\w+\\s+in\\s+range\\b[^\\]\\n]{0,20}\\]'), 'une liste en compréhension de Python', "1ere", ('Q022',)),
    # 1re, exemples d'algorithme des suites : « Calcul de factorielle. »
    # Tle : « Définition de n! ». Sans espace avant « ! » : la ponctuation
    # francaise en met une ; « != » est l'operateur de Python.
    "factorielle": (re.compile(r"(?<![A-Za-z0-9_\\])(?:[nkpN]|\d+|\([^()$]*\))!(?![=!])"),
                    "la factorielle n!", "1ere", ()),
    # Tle : « Fonction logarithme népérien, notée ln ».
    "logarithme": (re.compile(r"\\ln(?![a-zA-Z])|(?<![A-Za-z\\])ln(?![A-Za-z])"),
                   "le logarithme népérien ln", "Terminale", ()),
    # Tle : « comme aire sous la courbe représentative de ƒ. Notation ∫ ƒ(x)dx ».
    "integrale": (re.compile(r"∫|\\i+nt(?![a-zA-Z])|\\oint(?![a-zA-Z])"), "le symbole ∫ de l'intégrale",
                  "Terminale", ()),
    # Tle : « Le symbole de somme ∑ peut être introduit et utilisé pour écrire
    # certaines expressions de façon concise ».
    "somme": (re.compile(r"[∑Σ]|\\(?:sum|Sigma)(?![a-zA-Z])"), "le symbole ∑", "Terminale", ()),
    # Tle : « Pour 0 ⩽ k ⩽ n, formules : (n k) = ... » ; « Loi binomiale
    # ℬ(n,p) [...] Expression à l'aide des coefficients binomiaux. »
    "binomial": (re.compile(r"\\[dt]?binom(?![a-zA-Z])|\\choose(?![a-zA-Z])"),
                 "le coefficient binomial (n k)", "Terminale", ()),
}


# Etape 15 (1re, 4 decembre 2026) : vocabulaire reserve a sa competence
# introductrice (`_travail/L4/etape15_dag_L4.md` §10). Un mot de cours employe
# avant d'etre enseigne fait croire a l'eleve qu'il a manque une lecon ; le
# controle etait fait par les scripts des redacteurs seulement (lot R1).
# Meme forme que NOTATIONS_LYCEE : plancher de classe, puis chaine du DAG.
# Non reserves : « radian », « indépendance » seule, « parabole », « axe de
# symétrie », « nuage de points », « limite » (employes avant la 1re).
def _mot(motif: str) -> re.Pattern:
    return re.compile(motif, re.I)


VOCABULAIRE_PREMIERE = {
    "mot_recurrence": (_mot(r"relations?\s+de\s+récurrence|par\s+récurrence"), "« relation de récurrence »", "1ere", ("M003",)),
    "mot_arithmetique": (_mot(r"suites?\s+arithmétiques?"), "« suite arithmétique »", "1ere", ("M006",)),
    "mot_geometrique": (_mot(r"suites?\s+géométriques?"), "« suite géométrique »", "1ere", ("M010",)),
    "mot_croissance_lineaire": (_mot(r"croissance\s+linéaire"), "« croissance linéaire »", "1ere", ("M016",)),
    "mot_croissance_exponentielle": (_mot(r"(?:dé)?croissance\s+exponentielle"), "« croissance exponentielle »", "1ere", ("M017",)),
    "mot_racine_evidente": (_mot(r"racines?\s+évidentes?"), "« racine évidente »", "1ere", ("F086",)),
    "mot_forme_canonique": (_mot(r"formes?\s+canoniques?"), "« forme canonique »", "1ere", ("F040",)),
    "mot_discriminant": (_mot(r"discriminant"), "« discriminant »", "1ere", ("F041",)),
    "mot_taux_variation": (_mot(r"taux\s+de\s+variation"), "« taux de variation »", "1ere", ("N006",)),
    "mot_nombre_derive": (_mot(r"nombres?\s+dérivés?"), "« nombre dérivé »", "1ere", ("N007",)),
    "mot_fonction_derivee": (_mot(r"fonctions?\s+dérivées?|dérivable"), "« fonction dérivée », « dérivable »", "1ere", ("N009",)),
    "mot_approximation_affine": (_mot(r"approximation\s+affine"), "« approximation affine »", "1ere", ("N037",)),
    "mot_parite": (_mot(r"fonctions?\s+(?:im)?paires?"), "« fonction paire », « fonction impaire »", "1ere", ("N044",)),
    "mot_fonction_exponentielle": (_mot(r"fonctions?\s+exponentielles?"), "« fonction exponentielle »", "1ere", ("N039", "N041")),
    "mot_taux_moyen": (_mot(r"taux\s+d.évolution\s+moyen|racine\s+n-ième"), "« taux d'évolution moyen »", "1ere", ("N043",)),
    "mot_cercle_trigo": (_mot(r"cercle\s+trigonométrique"), "« cercle trigonométrique »", "1ere", ("I003",)),
    "mot_produit_scalaire": (_mot(r"produits?\s+scalaires?|projeté\s+orthogonal"), "« produit scalaire », « projeté orthogonal »", "1ere", ("H013",)),
    "mot_vecteur_normal": (_mot(r"vecteurs?\s+norma(?:l|ux)"), "« vecteur normal »", "1ere", ("H020",)),
    "mot_al_kashi": (_mot(r"Al-Kashi"), "« Al-Kashi »", "1ere", ("H032",)),
    "mot_independants": (_mot(r"(?:évènements?|événements?)\s+indépendants?|indépendance\s+de\s+deux"), "« évènements indépendants »", "1ere", ("L015",)),
    "mot_probabilites_totales": (_mot(r"probabilités\s+totales|partition\s+de\s+l.univers"), "« probabilités totales »", "1ere", ("L044",)),
    "mot_epreuve_bernoulli": (_mot(r"épreuves?\s+de\s+Bernoulli"), "« épreuve de Bernoulli »", "1ere", ("L045",)),
    "mot_loi_bernoulli": (_mot(r"lois?\s+de\s+Bernoulli"), "« loi de Bernoulli »", "1ere", ("L047",)),
    "mot_variable_aleatoire": (_mot(r"variables?\s+aléatoires?"), "« variable aléatoire »", "1ere", ("L017",)),
    "mot_esperance": (_mot(r"espérance"), "« espérance »", "1ere", ("L019",)),
    "mot_variance": (_mot(r"variance|König"), "« variance »", "1ere", ("L020",)),
    "mot_point_moyen": (_mot(r"points?\s+moyens?"), "« point moyen »", "1ere", ("K053",)),
    "mot_ajustement": (_mot(r"ajustements?\s+affines?|droite\s+de\s+Mayer|moindres\s+carrés"), "« ajustement affine »", "1ere", ("K054",)),
    "mot_interpolation": (_mot(r"interpol|extrapol"), "« interpoler », « extrapoler »", "1ere", ("K055",)),
    "mot_comprehension": (_mot(r"en\s+compréhension"), "« en compréhension »", "1ere", ("Q022",)),
}


def _motifs_lycee() -> dict:
    """Notations du lycee et vocabulaire reserve de la 1re, controles ensemble."""
    return {**NOTATIONS_LYCEE, **VOCABULAIRE_PREMIERE}


def _notations_lycee_nommees() -> dict:
    """Les entrees du lycee dont la competence introductrice est nommee, au format de NOTATIONS."""
    return {sources: (motif, libelle)
            for motif, libelle, _, sources in _motifs_lycee().values() if sources}


def _zones_notation(ex: dict) -> list[tuple[str, str]]:
    # L'eleve lit le corrige et l'indice autant que l'enonce : une notation
    # non enseignee y est aussi bloquante qu'ailleurs. Trois relectures ont
    # laisse passer cinq exercices de C026 parce que seules les zones
    # "enonce / reponse / propositions" etaient vues.
    zones = [("enonce", ex["statement"]), ("reponse", str(ex["answer"].get("value", "")))]
    zones += [(f"proposition {c['key']}", c["text"]) for c in ex.get("choices", [])]
    zones += [(f"corrige etape {i}", s) for i, s in enumerate(ex["solution_steps"], 1)]
    if ex.get("hint"):
        zones.append(("indice", ex["hint"]))
    return zones


def check_notations_lycee_classe(dag: dict, exercises: dict | None, mindmaps: dict | None) -> None:
    """Plancher de classe des notations du lycee (exercices, cartes defi, super, cartes)."""
    niveau = {s["id"]: s["school_level"] for s in dag["skills"]}
    for ex in (exercises or {}).get("exercises", []):
        nv = niveau.get(ex["skill_id"], "")
        for motif, libelle, premiere, _ in _motifs_lycee().values():
            if not _avant(nv, premiere):
                continue
            touchees = [nom for nom, z in _zones_notation(ex) if motif.search(z)]
            if touchees:
                err(f"Notation : {ex['id']} ({nv}) emploie {libelle} dans {', '.join(touchees)} ; "
                    f"permise a partir de la {premiere}")
    for mm in (mindmaps or {}).get("mindmaps", []):
        # Une carte est lue par l'eleve de sa plus petite classe.
        classes = [c for c in mm.get("school_levels", []) if c in CURSUS]
        if not classes:
            continue
        nv = min(classes, key=CURSUS.index)
        for motif, libelle, premiere, _ in _motifs_lycee().values():
            if _avant(nv, premiere) and motif.search(mm.get("title", "") + "\n" + mm.get("markdown", "")):
                err(f"Notation : carte {mm['id']} (des la {nv}) emploie {libelle} ; permise a partir de la {premiere}")


# ---------------------------------------------------------------------------
#  Vocabulaire de la proportionnalite, selon la classe
# ---------------------------------------------------------------------------
# Le programme est explicite (etape 3) : au cours moyen, « ni l'utilisation du
# coefficient de proportionnalite, ni le recours au produit en croix ne sont
# enseignes » et « les eleves n'utilisent pas de tableaux de proportionnalite » ;
# en 6e, « la technique du produit en croix n'est pas enseignee ». Le
# coefficient arrive en 5e. Un exercice ou une carte qui emploie ces mots trop
# tot enseigne une procedure que l'eleve n'a pas.
# (motif, libelle, premiere classe ou il est permis ; None = jamais au college)

VOCABULAIRE_PROPORTIONNALITE = [
    (re.compile(r"produits?\s+en\s+croix", re.I), "« produit en croix »", None),
    (re.compile(r"coefficient", re.I), "« coefficient »", "5e"),
    (re.compile(r"tableaux?\s+de\s+proportionnalit", re.I), "« tableau de proportionnalité »", "6e"),
    # Etape 9 : « Des la cinquieme, on emploie l'expression "en fonction de" » ;
    # « Produire un tableau de valeurs » (5e).
    (re.compile(r"en\s+fonction\s+d", re.I), "« en fonction de »", "5e"),
    (re.compile(r"tableaux?\s+de\s+valeurs", re.I), "« tableau de valeurs »", "5e"),
    # Grandeurs et mesures (etape 4a) : « Il n'est pas attendu de memorisation
    # de formules de perimetres ou d'aires de figures planes au CM1 » ; les
    # formules « s'installent progressivement » en 6e. Le tableau de conversion
    # n'est nomme qu'en 6e.
    (re.compile(r"\bformules?\b", re.I), "« formule »", "6e"),
    (re.compile(r"tableaux?\s+de\s+conversion", re.I), "« tableau de conversion »", "6e"),
    # Geometrie (etape 4b) : « L'utilisation d'un instrument de mesure des
    # angles (rapporteur) ne releve pas du CM2 et sera introduite au college. »
    # Au cours moyen, « il ne sera pas demande aux eleves de "tracer [AB]",
    # mais de "tracer le segment [AB]" » : la notation seule arrive en 6e.
    (re.compile(r"rapporteur", re.I), "« rapporteur »", "6e"),
    (re.compile(r"(?<!segment )(?<!segment \$)\[[A-Z]{2}\](?!\))"), "« [AB] » sans le mot segment", "6e"),
    (re.compile(r"(?<!droite )(?<!droite \$)(?<![A-Za-z])\((?!CP|CE|CM)[A-Z]{2}\)"), "« (AB) » sans le mot droite", "6e"),
    # Nombres relatifs (etape 5) : « Les nombres relatifs sont introduits afin
    # de rendre possible toutes les soustractions », en 5e. Avant, un nombre
    # negatif est une notion que l'eleve n'a pas. Le motif veut un signe moins
    # (trait d'union ou U+2212) colle au chiffre et precede d'un debut, d'une
    # espace ou d'une ouverture : « 7 - 3 » (soustraction) et « CE1-CM2 » ne
    # comptent pas.
    (re.compile(r"(?:^|(?<=[\s(=:;$\[{]))[-" + chr(0x2212) + r"]\d"), "un nombre négatif", "5e"),
    # Valeur absolue (decision de Gauthier, 19 octobre 2026) : le programme du
    # college ne demande pas la notation |x| ; on dit « distance a zero ».
    (re.compile(r"\|\s*[-+" + chr(0x2212) + r"]?\s*\d[\d,.]*\s*\||\\[lr]?vert|\\left\|"),
     "la notation |x| de la valeur absolue", None),
    # Statistiques et probabilites (etape 10) : « Comparer des issues
    # d'experiences aleatoires [...] selon leur probabilite » (CM1) ;
    # « L'approche frequentiste des probabilites est egalement introduite » (6e) ;
    # « Calculer et interpreter la moyenne simple » et « tableau d'effectifs »
    # (5e). « Effectif », « issue », « evenement » restent libres : le
    # professeur peut les employer (programme de 6e) et ils ont d'autres sens.
    (re.compile(r"probabilit|aléatoire", re.I), "« probabilité », « aléatoire »", "CM1"),
    (re.compile(r"\bfréquences?\b", re.I), "« fréquence »", "6e"),
    (re.compile(r"\bmoyennes?\b", re.I), "« moyenne »", "5e"),
    (re.compile(r"tableaux?\s+d.effectifs", re.I), "« tableau d'effectifs »", "5e"),
    (re.compile(r"Ω|\\Omega"), "Ω", None),
]

CURSUS = ["CP", "CE1", "CE2", "CM1", "CM2", "6e", "5e", "4e", "3e", "2nde", "1ere", "Terminale"]


def _avant(niveau: str, premier: str | None) -> bool:
    """Vrai si `niveau` precede la classe ou le mot devient permis."""
    if premier is None:
        return niveau in CURSUS[: CURSUS.index("3e") + 1]
    if niveau not in CURSUS:
        return False
    return CURSUS.index(niveau) < CURSUS.index(premier)


def check_vocabulaire_proportionnalite(dag: dict, exercises: dict | None, mindmaps: dict | None) -> None:
    niveau = {s["id"]: s["school_level"] for s in dag["skills"]}
    for ex in (exercises or {}).get("exercises", []):
        nv = niveau.get(ex["skill_id"], "")
        zones = [("enonce", ex["statement"])]
        zones += [(f"proposition {c['key']}", c["text"]) for c in ex.get("choices", [])]
        zones += [(f"corrige etape {i}", t) for i, t in enumerate(ex["solution_steps"], 1)]
        if ex.get("hint"):
            zones.append(("indice", ex["hint"]))
        for motif, libelle, premier in VOCABULAIRE_PROPORTIONNALITE:
            if not _avant(nv, premier):
                continue
            touchees = [nom for nom, z in zones if motif.search(z)]
            if touchees:
                err(f"Vocabulaire : {ex['id']} ({nv}) emploie {libelle} dans {', '.join(touchees)} ; "
                    f"{'jamais enseigne au college' if premier is None else 'permis a partir de la ' + premier}")
    for mm in (mindmaps or {}).get("mindmaps", []):
        # Une carte est lue par l'eleve de sa plus petite classe.
        classes = [c for c in mm.get("school_levels", []) if c in CURSUS]
        if not classes:
            continue
        nv = min(classes, key=CURSUS.index)
        for motif, libelle, premier in VOCABULAIRE_PROPORTIONNALITE:
            if _avant(nv, premier) and motif.search(mm.get("markdown", "")):
                err(f"Vocabulaire : carte {mm['id']} (des la {nv}) emploie {libelle}")


def check_notations(dag: dict, exercises: dict) -> None:
    graph = nx.DiGraph()
    ids = {s["id"] for s in dag["skills"]}
    niveau = {s["id"]: s["school_level"] for s in dag["skills"]}
    for s in dag["skills"]:
        graph.add_node(s["id"])
        for p in s["prerequisites"]:
            if p in ids:
                graph.add_edge(p, s["id"])

    # Les notations du lycee rejoignent ce controle des que leur competence
    # introductrice est nommee dans NOTATIONS_LYCEE.
    for cle, (motif, libelle) in {**NOTATIONS, **_notations_lycee_nommees()}.items():
        sources = [s for s in (cle if isinstance(cle, tuple) else (cle,)) if s in graph]
        if not sources:
            continue
        source = " ou ".join(sources)
        autorisees = set().union(*(nx.descendants(graph, s) | {s} for s in sources))
        rang_source = min(CURSUS.index(niveau[s]) for s in sources)
        for ex in exercises["exercises"]:
            if ex["skill_id"] in autorisees:
                continue
            # Super exercice (etape 11) : une notation d'une classe anterieure
            # est enseignee, comme les competences qu'il peut y puiser.
            if ex.get("classes_anterieures") and rang_source < CURSUS.index(niveau[ex["skill_id"]]):
                continue
            touchees = [nom for nom, z in _zones_notation(ex) if motif.search(z)]
            if touchees:
                err(
                    f"Notation : {ex['id']} ({ex['skill_id']}) emploie {libelle} "
                    f"dans {', '.join(touchees)} ; introduits par {source}, "
                    f"qui n'est pas un prerequis de {ex['skill_id']}"
                )
    # Plancher de classe du lycee : il vaut aussi pour les cartes defi et les
    # super exercices, qui passent par cette fonction.
    check_notations_lycee_classe(dag, exercises, None)


# ---------------------------------------------------------------------------
#  Toute formule compile sous KaTeX (lycee, L0a)
# ---------------------------------------------------------------------------
# L'application rend les formules avec throwOnError: false : une formule
# cassee s'affiche en rouge ou en texte brut, sans aucune alerte. Le decoupage
# en formules et l'appel a KaTeX vivent dans scripts/verif_katex.mjs, en Node,
# avec le KaTeX de l'application et ses propres expressions regulieres : un
# decoupage recopie en Python pourrait deriver du rendu reel.
# Chaque zone est marquee du rendu qu'elle recoit dans l'application :
# « bloc » (<RichText>), « ligne » (<RichText as="inline">), « carte »
# (carte mentale, mindmapTree.ts).

VERIF_KATEX = Path(__file__).resolve().parent / "verif_katex.mjs"


def _zones_katex_question(q: dict, prefixe: str) -> list[dict]:
    zones = [{"lieu": f"{prefixe} enonce", "texte": q["statement"], "rendu": "bloc"}]
    if q.get("hint"):
        zones.append({"lieu": f"{prefixe} indice", "texte": q["hint"], "rendu": "bloc"})
    for i, s in enumerate(q.get("solution_steps", []), 1):
        zones.append({"lieu": f"{prefixe} corrige etape {i}", "texte": s, "rendu": "bloc"})
    for c in q.get("choices", []):
        zones.append({"lieu": f"{prefixe} proposition {c['key']}", "texte": c["text"], "rendu": "ligne"})
        if c.get("misconception"):
            zones.append({"lieu": f"{prefixe} erreur type {c['key']}", "texte": c["misconception"], "rendu": "bloc"})
    # La reponse attendue est affichee apres une erreur (formatExpected).
    if isinstance(q["answer"].get("value"), str):
        zones.append({"lieu": f"{prefixe} reponse", "texte": q["answer"]["value"], "rendu": "ligne"})
    return zones


def zones_katex(exercises: dict | None, mindmaps: dict | None, defis: dict | None, sup: dict | None) -> list[dict]:
    """Chaque texte lu par l'eleve, avec le rendu qu'il recoit dans l'application."""
    zones: list[dict] = []
    for ex in (exercises or {}).get("exercises", []):
        zones += _zones_katex_question(ex, ex["id"])
    for d in (defis or {}).get("flashcards", []):
        zones.append({"lieu": f"{d['id']} recto", "texte": d["recto"], "rendu": "bloc"})
        zones.append({"lieu": f"{d['id']} verso", "texte": d["verso"], "rendu": "bloc"})
    for x in (sup or {}).get("super", []):
        zones.append({"lieu": f"{x['id']} contexte", "texte": x["contexte"], "rendu": "bloc"})
        for q in x["questions"]:
            zones += _zones_katex_question(q, f"{x['id']}#{q['key']}")
    for mm in (mindmaps or {}).get("mindmaps", []):
        # Le titre devient la racine de la carte s'il n'y a pas de titre #.
        zones.append({"lieu": f"carte {mm['id']} titre", "texte": mm["title"], "rendu": "carte"})
        zones.append({"lieu": f"carte {mm['id']}", "texte": mm.get("markdown", ""), "rendu": "carte"})
        # « Voir autrement » (A7) : titre sur une ligne, texte et reponse en bloc.
        for a in mm.get("autrement") or []:
            zones.append({"lieu": f"{a['id']} titre", "texte": a["titre"], "rendu": "ligne"})
            zones.append({"lieu": f"{a['id']} texte", "texte": a["texte"], "rendu": "bloc"})
            if a.get("reponse"):
                zones.append({"lieu": f"{a['id']} reponse", "texte": a["reponse"], "rendu": "bloc"})
    return zones


def _node() -> str | None:
    """Le Node du projet (tools/, toolchain portable) ou, a defaut, celui du PATH."""
    portable = PROJECT_ROOT / "tools" / "node" / ("node.exe" if os.name == "nt" else "bin/node")
    return str(portable) if portable.is_file() else shutil.which("node")


def verifier_formules(zones: list[dict]) -> tuple[int, list[dict]]:
    """(nombre de formules, formules cassees) ; leve RuntimeError si Node echoue."""
    node = _node()
    if node is None:
        raise RuntimeError("node introuvable (ni tools/node ni le PATH)")
    r = subprocess.run([node, str(VERIF_KATEX)], input=json.dumps(zones, ensure_ascii=False),
                       capture_output=True, text=True, encoding="utf-8", timeout=600)
    if r.returncode != 0:
        raise RuntimeError(r.stderr.strip().splitlines()[-1] if r.stderr.strip() else f"code {r.returncode}")
    sortie = json.loads(r.stdout)
    return sortie["formules"], sortie["erreurs"]


def check_formules_katex(exercises: dict | None, mindmaps: dict | None, defis: dict | None, sup: dict | None) -> int:
    """Une erreur par formule qui ne compile pas ; rend le nombre de formules lues."""
    try:
        total, cassees = verifier_formules(zones_katex(exercises, mindmaps, defis, sup))
    except (RuntimeError, OSError, subprocess.TimeoutExpired, json.JSONDecodeError) as exc:
        # Jamais d'echec silencieux : sans KaTeX, le controle n'a pas eu lieu.
        err(f"Formules KaTeX : controle impossible ({exc}) ; installer les dependances de "
            f"Math_Edu_Application (npm install) et Node")
        return 0
    for c in cassees:
        err(f"Formule KaTeX cassee : {c['lieu']} : ${c['formule']}$ - {c['message']}")
    return total


# ---------------------------------------------------------------------------
#  Aucun caractere de controle dans les champs lus par l'eleve
# ---------------------------------------------------------------------------
# Un antislash simple dans le JSON ("$rac{3}{8}$" au lieu de "$\frac{3}{8}$")
# reste du JSON valide et passe le schema, mais le parseur produit un caractere
# de controle : l'eleve lit "$rac{3}{8}$". Douze zones de texte etaient
# touchees sur quatre exercices, tous introduits par une correction manuelle.

# La tabulation (9) en fait partie : « \times » mal echappe devient une
# tabulation suivie de « imes », arrive trois fois a l'etape 2 et laisse passer
# jusque-la. Seul le saut de ligne (10) est legitime dans un texte.
_CTRL = re.compile("[" + chr(0) + "-" + chr(9) + chr(11) + "-" + chr(31) + chr(127) + "]")

# Filet pour les cas qu'aucun caractere de controle ne trahit : « \neq » mal
# echappe devient un saut de ligne suivi de « eq ». Dans une formule, une
# commande LaTeX privee de son antislash ne s'ecrit jamais en clair.
_FORMULE = re.compile(r"\$[^$]+\$")
_COMMANDE_ORPHELINE = re.compile(
    r"(?<![\\a-zA-Z])(?:times|frac|div|cdot|ldots|dots|leq|geq|neq|approx|imes|rac\{)"
)


def check_caracteres_controle(exercises: dict) -> None:
    for ex in exercises["exercises"]:
        zones = [("enonce", ex["statement"])]
        zones += [(f"proposition {c['key']}", c["text"]) for c in ex.get("choices", [])]
        zones += [(f"corrige etape {i}", s) for i, s in enumerate(ex["solution_steps"], 1)]
        if ex.get("hint"):
            zones.append(("indice", ex["hint"]))
        for nom, z in zones:
            trouves = _CTRL.findall(z)
            if trouves:
                err(
                    f"Caractere de controle : {ex['id']} ({nom}) contient "
                    f"{', '.join(sorted({hex(ord(c)) for c in trouves}))} "
                    f"— probable antislash non double dans le JSON"
                )
            for formule in _FORMULE.findall(z):
                orphelines = _COMMANDE_ORPHELINE.findall(formule)
                if orphelines:
                    err(
                        f"Commande LaTeX sans antislash : {ex['id']} ({nom}) contient "
                        f"« {', '.join(sorted(set(orphelines)))} » dans {formule!r}"
                    )


# ---------------------------------------------------------------------------
#  L'exemple de format ne doit jamais donner la reponse
# ---------------------------------------------------------------------------
# Defaut systematique releve a la seconde relecture : le generateur illustre le
# format attendu ("Ecris ta reponse sous la forme X") en choisissant pour X la
# reponse elle-meme. L'exercice devient vide : l'eleve recopie au lieu de
# chercher, et il ne distingue plus celui qui sait de celui qui ne sait pas.
# 11 exercices sur les 12 concernes etaient touches. Voir QUALITY.md.

_EXEMPLE_FORMAT = re.compile(
    r"sous la forme\s+(?:d'une\s+|d'un\s+)?([^\s.]+(?:\s*[<+]\s*[^\s.]+)*)",
    re.IGNORECASE,
)


def _norm_reponse(t: str) -> str:
    return re.sub(r"\s+", "", str(t)).replace("\\", "").lower()


def check_exemple_format(exercises: dict) -> None:
    for ex in exercises["exercises"]:
        valeur = _norm_reponse(ex["answer"].get("value", ""))
        if not valeur:
            continue
        elements = [_norm_reponse(p) for p in str(ex["answer"]["value"]).split(",")]

        # Un enonce peut contenir plusieurs "sous la forme" : les examiner TOUS.
        # Ne regarder que le premier laissait passer les enonces du type
        # "... sous la forme d'une seule fraction. Ecris ta reponse sous la forme 7/3."
        for m in _EXEMPLE_FORMAT.finditer(ex["statement"]):
            exemple = _norm_reponse(m.group(1).strip(".,;"))
            if not exemple or not any(c.isdigit() for c in exemple):
                continue  # "sous la forme numerateur/denominateur" : pas de fuite
            if exemple == valeur:
                err(f"Exemple de format : {ex['id']} donne la reponse ('{m.group(1)}')")
            elif exemple in elements and len(elements) > 1:
                err(
                    f"Exemple de format : {ex['id']} donne un element de la reponse "
                    f"('{m.group(1)}'), en l'occurrence le plus difficile a trouver"
                )
            elif valeur.startswith(exemple) and len(exemple) >= 3:
                err(f"Exemple de format : {ex['id']} donne le debut de la reponse ('{m.group(1)}')")


# ---------------------------------------------------------------------------
#  Coherence entre le niveau cite en reference et le niveau de la competence
# ---------------------------------------------------------------------------
# Signal de detection quasi gratuit : lors de la relecture du lot 001, cinq
# exercices citaient dans leur programme_ref un niveau SUPERIEUR a celui de
# leur competence, dont un exercice de CE2 justifie par un attendu de 5e.
# Le generateur s'auto-denoncait. Avertissement et non erreur : citer un
# programme de niveau superieur qui decrit un niveau inferieur est legitime.

_NIVEAU_CITE = re.compile(
    r"\b(CP|CE1|CE2|CM1|CM2|6e|5e|4e|3e|2nde|1ere|Terminale"
    r"|Cinquieme|Cinquième|Quatrieme|Quatrième|Troisieme|Troisième)\b"
)
_ALIAS = {"Cinquieme": "5e", "Cinquième": "5e", "Quatrieme": "4e",
          "Quatrième": "4e", "Troisieme": "3e", "Troisième": "3e"}


def check_programme_ref(dag: dict, exercises: dict) -> None:
    niveaux = {s["id"]: s["school_level"] for s in dag["skills"]}

    for ex in exercises["exercises"]:
        ref = ex.get("programme_ref")
        niveau = niveaux.get(ex["skill_id"])
        if not ref or niveau is None:
            continue
        rang = LEVEL_RANK.get(niveau)
        if rang is None:
            continue

        cites = {_ALIAS.get(m, m) for m in _NIVEAU_CITE.findall(ref)}
        trop_hauts = sorted(
            (c for c in cites if LEVEL_RANK.get(c, -1) > rang),
            key=lambda c: LEVEL_RANK[c],
        )
        if trop_hauts:
            warn(
                f"Reference : {ex['id']} porte sur une competence de {niveau} mais cite "
                f"{', '.join(trop_hauts)} dans programme_ref"
            )


# ---------------------------------------------------------------------------
#  Schemas ASCII : format rejete par le lead contenu
# ---------------------------------------------------------------------------
# Une figure dessinee en caracteres ("0 |----|----| 1") a ete essayee comme
# substitut a l'illustration manquante d'une bande-unite graduee. Marius ne
# l'a pas comprise a la relecture. Quand une figure est necessaire, c'est une
# image qu'il faut produire, pas un dessin en texte.

_ASCII = re.compile(r"-{3,}\|| \|-{2,}|\|-{2,}\|")


def check_schema_ascii(exercises: dict) -> None:
    for ex in exercises["exercises"]:
        for nom, texte, _ in _textes_exercice(ex):
            if _ASCII.search(texte):
                err(
                    f"Schema ASCII : {ex['id']} ({nom}) dessine une figure en caracteres. "
                    f"Produire une image, ou reformuler en toutes lettres"
                )


# ---------------------------------------------------------------------------
#  Le test de positionnement ne doit pas etre rejoue par la competence
# ---------------------------------------------------------------------------
# Le validation_test sert a decider si l'eleve doit travailler la competence.
# Quand l'exercice de decouverte reprend les memes nombres, l'eleve envoye la
# parce qu'il a rate le test y retrouve le meme item : le test cesse de
# mesurer quoi que ce soit de distinct. Constate sur 19 competences sur 35.


def _nombres(texte: str) -> set[str]:
    return set(re.findall(r"\d+", _normalise(texte)))


def check_test_recopie(dag: dict, exercises: dict) -> None:
    par_comp: dict[str, list[dict]] = {}
    for ex in exercises["exercises"]:
        par_comp.setdefault(ex["skill_id"], []).append(ex)
    for skill in dag["skills"]:
        attendus = _nombres(skill.get("validation_test") or "")
        if not attendus:
            continue
        for ex in par_comp.get(skill["id"], []):
            if ex["level"] != "decouverte":
                continue
            if attendus <= _nombres(ex["statement"]):
                warn(
                    f"Test de positionnement : {ex['id']} reprend les nombres de "
                    f"« {skill['validation_test']} », le test de {skill['id']}"
                )


# ---------------------------------------------------------------------------
#  Deux exercices d'une competence ne doivent pas attendre la meme reponse
# ---------------------------------------------------------------------------
# Sinon l'eleve qui se souvient de la premiere reussit la seconde sans refaire
# le travail, et l'exercice ne discrimine plus. Les QCM sont exclus : la cle de
# la bonne proposition se repete legitimement.


def check_ordre(e: dict, nom: str) -> None:
    """Un exercice « remettre les etapes dans l'ordre » (lycee, 9 novembre 2026).

    Les etapes sont les `choices`, la reponse la suite de leurs cles (« c,a,d,b »).
    L'ordre du fichier est public (l'eleve recoit les etapes, pas la reponse) :
    ranger les etapes dans l'ordre juste, ou nommer leurs cles dans l'ordre
    alphabetique de la solution, donnerait la reponse a qui lit les donnees.
    """
    cles = [c["key"] for c in e.get("choices", [])]
    if not 3 <= len(cles) <= 8:
        err(f"{nom} : {len(cles)} etapes ; 3 a 8 attendues")
        return
    if len(set(cles)) != len(cles):
        err(f"{nom} : deux etapes ont la meme cle")
        return
    for suite in [e["answer"]["value"], *e["answer"].get("accepted", [])]:
        ordre = str(suite).replace(" ", "").split(",")
        if sorted(ordre) != sorted(cles):
            err(f"{nom} : l'ordre « {suite} » ne place pas chaque etape une fois")
    juste = str(e["answer"]["value"]).replace(" ", "").split(",")
    if juste == cles or juste == sorted(cles):
        err(f"{nom} : les etapes sont rangees dans l'ordre juste ; les melanger dans le fichier")
    if any(c.get("misconception") for c in e.get("choices", [])):
        warn(f"{nom} : une misconception sur une etape n'est jamais montree (type ordre)")


def check_reponses_dupliquees(exercises: dict) -> None:
    par_comp: dict[str, dict[str, list[str]]] = {}
    for ex in exercises["exercises"]:
        # QCM et vrai/faux exclus : la cle de la bonne proposition et les deux
        # valeurs booleennes se repetent legitimement.
        if ex["type"] in ("qcm", "vrai_faux"):
            continue
        valeur = str(ex["answer"].get("value"))
        par_comp.setdefault(ex["skill_id"], {}).setdefault(valeur, []).append(ex["id"])
    for skill, valeurs in sorted(par_comp.items()):
        for valeur, ids in valeurs.items():
            if len(ids) > 1:
                warn(
                    f"Reponses : {skill} attend {valeur!r} dans {len(ids)} exercices "
                    f"({', '.join(ids)})"
                )


# ---------------------------------------------------------------------------
#  Un enonce doit se suffire a lui-meme
# ---------------------------------------------------------------------------
# « les memes 36 cartes », « sur la meme demi-droite », « Marc cherche
# maintenant » : l'exercice suppose que le precedent vient d'etre servi. Rien
# ne le garantit tant que le champ 'serie' n'existe pas dans le schema.

_ANAPHORE = re.compile(
    r"\b(toujours avec|les m[eê]mes|sur la m[eê]me|maintenant|[aà] nouveau|"
    r"pr[eé]c[eé]dent|comme ci-dessus|reprends)\b",
    re.IGNORECASE,
)


def check_enonce_orphelin(exercises: dict) -> None:
    for ex in exercises["exercises"]:
        trouve = _ANAPHORE.search(ex["statement"])
        if trouve:
            warn(
                f"Enonce : {ex['id']} renvoie a un exercice precedent "
                f"(« {trouve.group(0)} ») alors que le champ 'serie' n'existe pas"
            )


_NIVEAU_SOURCE = [
    ("Cours préparatoire", "CP"),
    ("Cours élémentaire première année", "CE1"),
    ("Cours élémentaire deuxième année", "CE2"),
    ("Cours moyen première année", "CM1"),
    ("Cours moyen deuxième année", "CM2"),
    ("classe de 6e", "6e"),
    ("classe de 5e", "5e"),
    ("classe de 4e", "4e"),
    ("classe de 3e", "3e"),
]


def check_niveau_citations_dag(dag: dict) -> None:
    """Une competence doit etre justifiee par un attendu de SON niveau ou d'avant.

    Releve a l'etape 1 (domaine B) : B015 etait au CE1 en ne justifiant sa partie
    « dizaines » que par un attendu du CE2, et B012 au CM1 avec un attendu du CM2.
    Les exercices ecrits contre ces noeuds sortaient du niveau.

    Une citation d'une classe posterieure n'est pas fausse en soi : le programme
    de 6e decrit retrospectivement ce qui a ete fait des le CE1 (C001). D'ou deux
    seuils : erreur si AUCUNE citation n'est au niveau ou avant, avertissement
    pour chaque citation posterieure, a relire.
    """
    for s in dag["skills"]:
        rang = LEVEL_RANK.get(s["school_level"])
        if rang is None:
            continue
        niveaux = []
        for ref in s.get("programme_ref") or []:
            source = ref.get("source", "")
            niveau = next((n for motif, n in _NIVEAU_SOURCE if motif in source), None)
            niveaux.append(niveau)
            if niveau and LEVEL_RANK[niveau] > rang:
                warn(f"DAG : {s['id']} ({s['school_level']}) cite aussi un attendu de {niveau} : « {source} »")
        # Une citation sans classe (« Cycle 2, Principes ») peut justifier le
        # niveau : seule une competence dont TOUTES les citations sont datees et
        # posterieures est en erreur.
        connus = [n for n in niveaux if n]
        if connus and len(connus) == len(niveaux) and all(LEVEL_RANK[n] > rang for n in connus):
            err(f"DAG : {s['id']} ({s['school_level']}) n'est justifie que par des attendus posterieurs ({', '.join(connus)})")


def check_position_qcm(exercises: dict) -> None:
    """La bonne reponse d'un QCM ne doit pas etre toujours a la meme place.

    Releve sur le lot B (3 octobre 2026) : les 44 QCM de la banque avaient tous
    leur bonne reponse en « a », et l'application affiche les propositions dans
    l'ordre du fichier. Un eleve pouvait repondre juste sans lire.
    """
    par_comp: dict[str, list[str]] = {}
    for ex in exercises["exercises"]:
        if ex["type"] == "qcm":
            par_comp.setdefault(ex["skill_id"], []).append(str(ex["answer"]["value"]))
    for sid, cles in sorted(par_comp.items()):
        if len(cles) >= 2 and len(set(cles)) == 1:
            warn(f"QCM : les {len(cles)} QCM de {sid} ont tous leur bonne reponse en « {cles[0]} »")


# Une lettre seule dans une proposition (« Le point B ») que l'application
# affiche derriere la pastille d'une AUTRE cle (« C ») : l'eleve qui veut le
# point B clique sur « B »... qui est une autre proposition, et il est compte
# faux. L'application affiche la cle en majuscule (AnswerInput.tsx). Releve
# sur quatre lots de l'etape 4b (geometrie).
# Le C de « °C » (temperature, etape 5) n'est pas une lettre citee : le
# symbole du degre, colle ou suivi d'une espace, l'exclut.
_LETTRE_SEULE = re.compile(r"(?<![A-Za-zÀ-ÿ$\\{" + chr(176) + r"])(?<!" + chr(176) + r" )([A-Z])(?![A-Za-zÀ-ÿ'’}-])")


def check_cles_et_lettres(exercises: dict) -> None:
    for ex in exercises["exercises"]:
        if ex["type"] != "qcm" or not ex.get("choices"):
            continue
        cles = {c["key"].upper() for c in ex["choices"]}
        for c in ex["choices"]:
            lettres = set(_LETTRE_SEULE.findall(re.sub(r"\$[^$]*\$", " ", c["text"])))
            autres = (lettres & cles) - {c["key"].upper()}
            if autres:
                err(f"QCM : {ex['id']}, la proposition « {c['key']} » ({c['text']}) cite "
                    f"{', '.join(sorted(autres))}, qui est aussi la pastille d'une autre proposition")


# Plafond de mots par enonce, en moyenne par competence. Un enonce de CP ou de
# CE1 tient en une ou deux phrases courtes (PRINCIPES_PEDAGOGIQUES.md, section 5).
# Meme mesure que build_review_sheet.py : les formules comptent pour un mot, les
# collections dessinees (● ○) ne comptent pas.
PLAFOND_MOTS = {"CP": 15, "CE1": 20, "CE2": 25, "CM1": 30, "CM2": 30}


def _mots(texte: str) -> int:
    # Un bloc $$...$$ (tableau) est une formule : sans cette alternative, chaque
    # case du tableau comptait pour un mot.
    t = re.sub(r"[●○]", " ", re.sub(r"\$\$.*?\$\$|\$[^$]*\$", " X ", texte, flags=re.S))
    return len(re.findall(r"\S+", t))


def check_longueur_enonces(dag: dict, exercises: dict) -> None:
    niveau = {s["id"]: s["school_level"] for s in dag["skills"]}
    par_comp: dict[str, list[int]] = {}
    for ex in exercises["exercises"]:
        par_comp.setdefault(ex["skill_id"], []).append(_mots(ex["statement"]))
    for sid, longueurs in sorted(par_comp.items()):
        plafond = PLAFOND_MOTS.get(niveau.get(sid, ""))
        moyenne = sum(longueurs) / len(longueurs)
        if plafond and moyenne > plafond:
            warn(f"Enonce : {sid} ({niveau[sid]}) fait {moyenne:.0f} mots en moyenne, plafond {plafond}")


# ---------------------------------------------------------------------------
#  Cartes defi (sprint 2, point 4)
# ---------------------------------------------------------------------------
# Une carte defi se lit comme un exercice : le recto est l'enonce, le verso le
# corrige. Les memes regles s'appliquent (notations enseignees, caracteres de
# controle), en les faisant passer pour des exercices le temps du controle.

def _defis_comme_exercices(defis: dict) -> dict:
    return {"exercises": [
        {"id": d["id"], "skill_id": d["skill_id"], "statement": d["recto"],
         "answer": {"value": ""}, "solution_steps": [d["verso"]]}
        for d in defis["flashcards"]
    ]}


def check_defis(dag: dict, defis: dict) -> None:
    ids = {s["id"] for s in dag["skills"]}
    vus: set[str] = set()
    par_comp: dict[str, int] = {}
    for d in defis["flashcards"]:
        if d["id"] in vus:
            err(f"Carte defi en double : {d['id']}")
        vus.add(d["id"])
        if d["skill_id"] not in ids:
            err(f"Carte defi : {d['id']} vise {d['skill_id']}, absente du DAG")
        if not d["id"].startswith(f"FC-{d['skill_id']}-"):
            err(f"Carte defi : {d['id']} ne porte pas l'identifiant de sa competence {d['skill_id']}")
        if d["recto"].strip() == d["verso"].strip():
            err(f"Carte defi : {d['id']} a le meme texte au recto et au verso")
        par_comp[d["skill_id"]] = par_comp.get(d["skill_id"], 0) + 1
    for sid, n in sorted(par_comp.items()):
        if n < 4 or n > 6:
            warn(f"Cartes defi : {sid} en a {n}, la cible est de 4 a 6")
    if defis["metadata"]["total_flashcards"] != len(defis["flashcards"]):
        err(f"Cartes defi : metadata.total_flashcards = {defis['metadata']['total_flashcards']} "
            f"mais {len(defis['flashcards'])} cartes presentes")
    comme_exos = _defis_comme_exercices(defis)
    check_notations(dag, comme_exos)
    check_caracteres_controle(comme_exos)
    # Champ numerique par classe et vocabulaire (negatifs avant la 5e) : trou
    # releve par le relecteur du lot pilote des cartes defi.
    check_champ_numerique(dag, comme_exos)
    check_vocabulaire_proportionnalite(dag, comme_exos, None)


# ---------------------------------------------------------------------------
#  Super exercices (sprint 2, point 7)
# ---------------------------------------------------------------------------
# Un super exercice est l'epreuve finale d'une competence porteuse : chaque
# competence mobilisee est dans sa chaine de prerequis ou d'une classe
# strictement anterieure (sinon on evalue ce qui n'a pas ete appris), et chaque
# question se controle comme un exercice (notations enseignees, caracteres de
# controle). L'ouverture aux classes anterieures (etape 11) permet de meler 3 a
# 4 domaines la ou la chaine n'en touche qu'un ou deux ; en contrepartie, la
# porteuse garde alors la moitie des points, pour qu'une lacune ailleurs ne
# bloque pas seule son passage au niveau 4.

def _super_comme_exercices(sup: dict) -> dict:
    exos = []
    for x in sup["super"]:
        for q in x["questions"]:
            exos.append({
                "id": f"{x['id']}#{q['key']}", "skill_id": x["skill_id"],
                "statement": x["contexte"] + "\n\n" + q["statement"],
                "answer": q["answer"], "choices": q.get("choices", []),
                "solution_steps": q["solution_steps"], "hint": q.get("hint"),
                "classes_anterieures": True,
            })
    return {"exercises": exos}


def check_super(dag: dict, sup: dict) -> None:
    skills = {s["id"]: s for s in dag["skills"]}
    graph = nx.DiGraph()
    for s in dag["skills"]:
        graph.add_node(s["id"])
        for p in s["prerequisites"]:
            if p in skills:
                graph.add_edge(p, s["id"])
    vus: set[str] = set()
    for x in sup["super"]:
        if x["id"] in vus:
            err(f"Super exercice en double : {x['id']}")
        vus.add(x["id"])
        porteuse = x["skill_id"]
        if porteuse not in skills:
            err(f"Super exercice : {x['id']} vise {porteuse}, absente du DAG")
            continue
        if not x["id"].startswith(f"SX-{porteuse}-"):
            err(f"Super exercice : {x['id']} ne porte pas l'identifiant de sa competence {porteuse}")
        if x["school_level"] != skills[porteuse]["school_level"]:
            err(f"Super exercice : {x['id']} est en {x['school_level']}, sa competence en {skills[porteuse]['school_level']}")
        chaine = nx.ancestors(graph, porteuse) | {porteuse}
        if porteuse not in x["skill_ids"]:
            err(f"Super exercice : {x['id']} ne liste pas sa competence porteuse dans skill_ids")
        rang = CURSUS.index(skills[porteuse]["school_level"])
        hors_chaine = [sid for sid in x["skill_ids"] if sid not in chaine]
        hors = [sid for sid in hors_chaine
                if sid not in skills or CURSUS.index(skills[sid]["school_level"]) >= rang]
        if hors:
            err(f"Super exercice : {x['id']} mobilise {', '.join(hors)}, ni dans la chaine de {porteuse} "
                f"ni d'une classe anterieure")
        if hors_chaine:
            total = sum(q["points"] for q in x["questions"])
            siens = sum(q["points"] for q in x["questions"] if q["skill_id"] == porteuse)
            if 2 * siens < total:
                err(f"Super exercice : {x['id']} mobilise des competences hors chaine, "
                    f"et sa porteuse n'a que {siens} points sur {total} (la moitie au moins)")
        domaines = {sid[0] for sid in x["skill_ids"] if sid in skills}
        if len(domaines) < 2:
            warn(f"Super exercice : {x['id']} ne mobilise qu'un domaine ({''.join(domaines)}) ; viser au moins deux")
        if len(domaines) > 4:
            err(f"Super exercice : {x['id']} mele {len(domaines)} domaines ; 4 au plus")
        cles = [q["key"] for q in x["questions"]]
        if cles != [f"q{i}" for i in range(1, len(cles) + 1)]:
            err(f"Super exercice : {x['id']} a des questions mal numerotees ({', '.join(cles)})")
        for q in x["questions"]:
            if q["skill_id"] not in x["skill_ids"]:
                err(f"Super exercice : {x['id']}#{q['key']} evalue {q['skill_id']}, absente de skill_ids")
            if q["type"] == "qcm":
                lettres = [c["key"] for c in q.get("choices", [])]
                if str(q["answer"]["value"]) not in lettres:
                    err(f"Super exercice : {x['id']}#{q['key']} a une reponse hors des propositions")
            elif q["type"] == "ordre":
                check_ordre(q, f"Super exercice : {x['id']}#{q['key']}")
            elif q.get("choices"):
                err(f"Super exercice : {x['id']}#{q['key']} a des propositions sans etre un QCM")
    if sup["metadata"]["total_super"] != len(sup["super"]):
        err(f"Super exercices : metadata.total_super = {sup['metadata']['total_super']} "
            f"mais {len(sup['super'])} presents")
    comme_exos = _super_comme_exercices(sup)
    # La figure d'un super exercice se controle comme celle d'un exercice
    # (trou releve par le redacteur du lot P2).
    check_images({"exercises": [{"id": x["id"], "image": x.get("image")} for x in sup["super"]]})
    check_notations(dag, comme_exos)
    check_caracteres_controle(comme_exos)
    check_champ_numerique(dag, comme_exos)
    check_vocabulaire_proportionnalite(dag, comme_exos, None)


# ---------------------------------------------------------------------------
#  « Voir autrement » et etiquette methode (etape A7)
# ---------------------------------------------------------------------------
# Format : _travail/A7_pedagogies/format.md (§2 a §4) ; regles d'ecriture :
# charte.md. Une explication s'ancre sur le debut exact d'une ligne ### de la
# carte (## pour probleme_ouvert) : une idee reecrite casse l'ancre, et le
# validateur le dit au lieu d'afficher l'explication sous la mauvaise regle.
# Chaque explication est lue par l'eleve de la classe de SA partie : champ
# numerique, notations et vocabulaire se jugent sur le titre ## qui la porte.

METHODES = ("mots", "concret", "image", "barres", "exemple_resolu", "variation",
            "plusieurs_methodes", "probleme_ouvert", "autocontrole")
METHODES_AVEC_FIGURE = {"image", "barres"}
FIGURES_BARRES = {"bandes", "partage", "quadrillage", "modele_barres"}
# Pas de figure sur un defi, et un defi entraine la memoire, pas la recherche.
METHODES_DEFI = {"mots", "concret", "exemple_resolu", "variation", "autocontrole"}
PLAFONDS_AFFICHES = {"texte": 420, "reponse": 300}
TIRET_LONG = chr(0x2014)

_CLASSE_PARTIE = re.compile(r"(?<![\w])(CP|CE1|CE2|CM1|CM2|6e|5e|4e|3e|2nde|1ere|Terminale)(?![\w])")
_FRAC_CMD = re.compile(r"\\[dt]?frac\{([^{}]*)\}\{([^{}]*)\}")
_RELATION = re.compile(r"\\neq(?![a-zA-Z])|\\[lg]e(?:q(?:slant)?)?(?![a-zA-Z])|[=<>≤≥⩽⩾]")


def affiche(texte: str) -> str:
    """Le texte a peu pres tel qu'il s'affiche : formules reduites a ce
    qu'elles montrent (\\frac{1}{7} compte 3 caracteres), sans gras."""
    t = texte.replace("{,}", ",")
    t = _FRAC_CMD.sub(r"\1/\2", t)
    t = re.sub(r"\\(?:times|cdot)", "×", t)
    t = re.sub(r"\\div", "÷", t)
    t = re.sub(r"\\[a-zA-Z]+", "", t)
    return t.replace("$", "").replace("**", "").replace("\\", "").replace("{", "").replace("}", "")


def classe_partie(titre: str) -> str | None:
    """Plus petite classe ecrite entre parentheses dans un titre ##."""
    dans = " ".join(re.findall(r"\(([^)]*)\)", titre))
    vues = [c for c in _CLASSE_PARTIE.findall(dans) if c in CURSUS]
    return min(vues, key=CURSUS.index) if vues else None


def parties_carte(markdown: str) -> list[dict]:
    """Parties ## d'une carte : {"titre": ligne ##, "idees": lignes ###}."""
    parties: list[dict] = []
    for ln in markdown.splitlines():
        if ln.startswith("## "):
            parties.append({"titre": ln, "idees": []})
        elif ln.startswith("### ") and parties:
            parties[-1]["idees"].append(ln)
    return parties


def _vers_calcul(membre: str) -> str | None:
    """Un membre de formule en expression Python exacte, ou None s'il n'est
    pas un calcul simple (lettre, unite, points de suspension...)."""
    f = _normalise(membre).replace("{,}", ".").replace(chr(0x2212), "-")
    f = f.replace("\\left", "").replace("\\right", "")
    f = re.sub(r"\\(?:times|cdot)|×", "*", f)
    f = re.sub(r"\\div|÷", "/", f)
    while True:
        g = _FRAC_CMD.sub(r"((\1)/(\2))", f)
        if g == f:
            break
        f = g
    f = re.sub(r"\^\{(\d{1,2})\}|\^(\d)", lambda m: "**" + (m.group(1) or m.group(2)), f)
    f = f.replace("{", "(").replace("}", ")")
    if not re.fullmatch(r"[\d.\s+\-*/()]+", f) or not re.search(r"\d", f) or "***" in f:
        return None
    return re.sub(r"\d+(?:\.\d+)?", lambda m: f'F("{m.group()}")', f)


def egalites(texte: str) -> tuple[list[str], list[str]]:
    """(formules fausses, formules non recalculees) d'un texte.

    Chaque formule $...$ qui porte une relation (=, <, >) est coupee en
    membres ; deux membres voisins qui sont des calculs simples sont
    recalcules en fractions exactes et compares.
    """
    from fractions import Fraction
    fausses, illisibles = [], []
    for formule in re.findall(r"\$([^$]+)\$", texte):
        if "\\approx" in formule:
            continue
        morceaux = _RELATION.split(formule)
        relations = _RELATION.findall(formule)
        if not relations:
            continue
        valeurs = []
        for m in morceaux:
            calcul = _vers_calcul(m)
            try:
                valeurs.append(Fraction(eval(calcul, {"__builtins__": {}, "F": Fraction})) if calcul else None)  # noqa: S307
            except (ZeroDivisionError, SyntaxError, TypeError, ValueError, OverflowError):
                valeurs.append(None)
        if any(v is None for v in valeurs):
            illisibles.append(formule)
            continue
        for rel, a, b in zip(relations, valeurs, valeurs[1:]):
            juste = {"=": a == b, "<": a < b, ">": a > b, "\\neq": a != b,
                     "\\le": a <= b, "\\leq": a <= b, "\\leqslant": a <= b, "≤": a <= b, "⩽": a <= b,
                     "\\ge": a >= b, "\\geq": a >= b, "\\geqslant": a >= b, "≥": a >= b, "⩾": a >= b}[rel]
            if not juste:
                fausses.append(formule)
                break
    return fausses, illisibles


def valeurs_donnees(texte: str) -> set:
    """Valeurs d'un texte, pour les donnees reprises : fractions (en valeur,
    2/4 vaut 1/2) et entiers de plus de 10 ; les petits entiers isoles sont
    exemptes (regle de l'etape 10)."""
    from fractions import Fraction
    t = _normalise(texte)
    vals = {Fraction(int(a), int(b)) for a, b in _FRAC_LATEX.findall(t) + _FRAC_PLATE.findall(t) if int(b)}
    reste = _FRAC_PLATE.sub(" ", _FRAC_LATEX.sub(" ", t))
    # Un nombre se lit d'un bloc, decimales comprises (« 15,5 », « 15{,}5 ») :
    # seuls les entiers comptent. Une virgule suivie d'une espace (« 15, 18 »)
    # est une ponctuation, et 15 reste un entier.
    for n in re.findall(r"\d+(?:(?:,|\{,\})\d+)?", reste):
        if n.isdigit() and int(n) > 10:
            vals.add(Fraction(int(n)))
    return vals


def _champ_classe(classe: str, texte: str, ou: str) -> None:
    """Champ numerique d'une classe (memes regles que check_champ_numerique)."""
    plafond = MAX_ENTIER.get(classe)
    if plafond is not None:
        hors = sorted({n for n in _entiers(texte) if n > plafond})
        if hors:
            err(f"Champ numerique : {ou} ({classe}, plafond {plafond}) utilise {', '.join(str(n) for n in hors)}")
    autorises = DENOMINATEURS_AUTORISES.get(classe)
    max_den = MAX_DENOMINATEUR.get(classe)
    for num, den in _fractions(texte):
        if autorises is not None and den not in autorises:
            err(f"Champ numerique : {ou} ({classe}) utilise le denominateur {den} ; autorises : {sorted(autorises)}")
        elif _denominateur_hors_plafond(classe, den, max_den):
            err(f"Champ numerique : {ou} ({classe}) utilise le denominateur {den} ; maximum {max_den}")
        if classe in FRACTIONS_INFERIEURES_A_UN and num > den:
            err(f"Champ numerique : {ou} ({classe}) utilise la fraction {num}/{den}, superieure a 1")


def _sources_donnees(mm: dict, skills: dict, exercises: dict | None, defis: dict | None) -> list[tuple[str, set]]:
    """(nom, valeurs) des exercices, tests et cartes defi des competences d'une carte."""
    import figures
    dossiers = figures.dossiers_figures(CONTENT_DIR)
    sources = []
    for e in (exercises or {}).get("exercises", []):
        if e["skill_id"] not in mm["skill_ids"]:
            continue
        morceaux = [e.get("statement", ""), str(e.get("answer", {}).get("value", "")), e.get("hint") or ""]
        morceaux += e.get("solution_steps", []) + [c.get("text", "") for c in e.get("choices") or []]
        if e.get("image"):
            try:
                morceaux.append(json.dumps(json.loads(figures.trouver(e["image"], dossiers).read_text(encoding="utf-8")).get("params", {})))
            except Exception:
                pass  # une reference cassee est signalee par check_images
        sources.append((e["id"], valeurs_donnees(" ".join(morceaux))))
    for sid in mm["skill_ids"]:
        if sid in skills:
            sources.append((f"test {sid}", valeurs_donnees(skills[sid].get("validation_test") or "")))
    for d in (defis or {}).get("flashcards", []):
        if d["skill_id"] in mm["skill_ids"]:
            sources.append((d["id"], valeurs_donnees(d["recto"] + " " + d["verso"])))
    return sources


def check_autrement(dag: dict, exercises: dict | None, mindmaps: dict | None, defis: dict | None) -> None:
    """Controles 1 a 10 de format.md §4 sur le champ `autrement` des cartes."""
    import figures
    dossiers = figures.dossiers_figures(CONTENT_DIR)
    skills = {s["id"]: s for s in dag["skills"]}
    a_relire = 0
    for mm in (mindmaps or {}).get("mindmaps", []):
        autrement = mm.get("autrement") or []
        if not autrement:
            continue
        parties = parties_carte(mm.get("markdown", ""))
        classes_carte = [c for c in mm.get("school_levels", []) if c in CURSUS]
        classe_carte = min(classes_carte, key=CURSUS.index) if classes_carte else None
        donnees_lecon = valeurs_donnees(mm.get("markdown", ""))
        sources = _sources_donnees(mm, skills, exercises, defis)
        lignes_vues: set[str] = set()
        parties_vues: set[int] = set()
        methodes: list[str] = []
        for rang, a in enumerate(autrement, start=1):
            ou = f"Voir autrement : {a['id']}"
            m = a.get("methode")
            methodes.append(m)
            if a.get("review_status") != "valide":
                a_relire += 1
            # 1. Identifiant : la carte, puis A01, A02... dans l'ordre de l'ecran.
            attendu = f"{mm['id']}-A{rang:02d}"
            if a["id"] != attendu:
                err(f"{ou} : identifiant attendu {attendu} (rang {rang} de la carte)")
            # 2. Ancre : exactement une ligne ### (## pour probleme_ouvert).
            idee = a.get("idee", "")
            touchees = []
            for i, p in enumerate(parties):
                if p["titre"][3:].startswith(idee):
                    touchees.append((i, p["titre"]))
                touchees += [(i, ln) for ln in p["idees"] if ln[4:].startswith(idee)]
            partie = None
            if len(touchees) != 1:
                err(f"{ou} : l'ancre « {idee} » touche {len(touchees)} ligne(s) ## ou ### de la carte (1 attendue)")
            else:
                partie, ligne = touchees[0]
                niveau = ligne.split(" ", 1)[0]
                if m == "probleme_ouvert" and niveau != "##":
                    err(f"{ou} : probleme_ouvert s'ancre sur un titre de partie (##)")
                elif m != "probleme_ouvert" and niveau != "###":
                    err(f"{ou} : seule une explication probleme_ouvert s'ancre sur un titre de partie (##)")
                if ligne in lignes_vues:
                    err(f"{ou} : deuxieme explication pour la meme ligne « {ligne} »")
                lignes_vues.add(ligne)
                parties_vues.add(partie)
            classe = (classe_partie(parties[partie]["titre"]) if partie is not None else None) or classe_carte
            # 4. Figure : exigee pour image et barres, et qui se dessine.
            ref = a.get("image")
            if m in METHODES_AVEC_FIGURE and not ref:
                err(f"{ou} : la methode {m} demande une figure (image)")
            if ref:
                try:
                    spec = json.loads(figures.trouver(ref, dossiers).read_text(encoding="utf-8"))
                    figures.rendre(spec)
                    if m == "barres" and spec.get("type") not in FIGURES_BARRES:
                        err(f"{ou} : figure de type {spec.get('type')} pour la methode barres "
                            f"({', '.join(sorted(FIGURES_BARRES))} attendus)")
                except (figures.FigureInvalide, json.JSONDecodeError) as exc:
                    err(f"{ou} : figure : {exc}")
            # 5. Reponse si et seulement si probleme_ouvert, et pas avant la 6e.
            if m == "probleme_ouvert":
                if not a.get("reponse"):
                    err(f"{ou} : probleme_ouvert sans reponse")
                if classe is None or CURSUS.index(classe) < CURSUS.index("6e"):
                    err(f"{ou} : probleme_ouvert seulement en 6e et apres (partie : {classe or 'sans classe'})")
            elif a.get("reponse"):
                err(f"{ou} : `reponse` reservee a probleme_ouvert")
            # 6. Longueurs affichees, typographie, caracteres de controle.
            for champ, plafond in PLAFONDS_AFFICHES.items():
                n = len(affiche(a.get(champ) or ""))
                if n > plafond:
                    err(f"{ou} : {champ} de {n} caracteres affiches (plafond {plafond})")
            for champ in ("titre", "texte", "reponse"):
                v = a.get(champ) or ""
                if TIRET_LONG in v:
                    err(f"{ou} : tiret long dans {champ}")
                if v.count("$") % 2 or v.count("**") % 2:
                    err(f"{ou} : $ ou ** non apparies dans {champ}")
            texte_eleve = "\n".join(x for x in (a.get("titre"), a.get("texte"), a.get("reponse")) if x)
            check_caracteres_controle({"exercises": [{
                "id": a["id"], "statement": a.get("titre", "") + "\n" + a.get("texte", ""),
                "solution_steps": [a["reponse"]] if a.get("reponse") else [], "choices": []}]})
            # 7. Champ numerique, notations et vocabulaire de la classe de la partie.
            if classe is not None:
                _champ_classe(classe, texte_eleve, a["id"])
                for motif, libelle, premier in VOCABULAIRE_PROPORTIONNALITE:
                    if _avant(classe, premier) and motif.search(texte_eleve):
                        err(f"Vocabulaire : {a['id']} (partie de {classe}) emploie {libelle}")
                for motif, libelle, premiere, _ in _motifs_lycee().values():
                    if _avant(classe, premiere) and motif.search(texte_eleve):
                        err(f"Notation : {a['id']} (partie de {classe}) emploie {libelle} ; "
                            f"permise a partir de la {premiere}")
            # 8. Egalites recalculees.
            fausses, illisibles = egalites((a.get("texte") or "") + " " + (a.get("reponse") or ""))
            for f in fausses:
                err(f"{ou} : egalite ou comparaison fausse « {f} »")
            for f in illisibles:
                warn(f"{ou} : formule non recalculee « {f} » (a verifier a la main)")
            # 9. Donnees reprises : a juger a la main (« permet-il de répondre ? »).
            mes = valeurs_donnees(texte_eleve)
            for nom, vals in sources:
                communs = mes & vals
                if len(communs) >= 2 and not communs <= donnees_lecon:
                    warn(f"{ou} : couple {sorted(str(x) for x in communs)} aussi dans {nom} (donnees reprises, a juger)")
        # 3. Couverture et variete des methodes.
        for i, p in enumerate(parties):
            if i not in parties_vues:
                err(f"Voir autrement : carte {mm['id']}, aucune explication pour la partie « {p['titre'][3:]} »")
        if len(autrement) >= 3 and len(set(methodes)) < 2:
            err(f"Voir autrement : carte {mm['id']}, {len(autrement)} explications d'une seule methode (2 au moins)")
        if len(autrement) >= 4:
            for meth in sorted(set(methodes), key=str):
                if 2 * methodes.count(meth) > len(autrement):
                    warn(f"Voir autrement : carte {mm['id']}, la methode {meth} prend "
                         f"{methodes.count(meth)} explications sur {len(autrement)} (la moitie au plus)")
    # 10. Etat de relecture, comme les exercices.
    if a_relire:
        warn(f"Voir autrement : {a_relire} explication(s) pas encore en etat 'valide'. "
             "Aucune ne doit partir en production sans relecture humaine de Marius.")


def check_methodes(dag: dict, exercises: dict | None, defis: dict | None) -> None:
    """Controles 11 et 12 de format.md §4 : l'etiquette methode des exercices et des defis."""
    niveau = {s["id"]: s["school_level"] for s in dag["skills"]}
    for e in (exercises or {}).get("exercises", []):
        m = e.get("methode")
        if m is None:
            continue
        if m in METHODES_AVEC_FIGURE and not e.get("image"):
            err(f"Methode : {e['id']} est etiquete {m} sans figure (image)")
        if m == "probleme_ouvert":
            nv = niveau.get(e["skill_id"])
            if e["level"] != "decouverte":
                err(f"Methode : {e['id']} est etiquete probleme_ouvert hors du niveau decouverte")
            if nv not in CURSUS or CURSUS.index(nv) < CURSUS.index("6e"):
                err(f"Methode : {e['id']} est etiquete probleme_ouvert pour une competence de {nv} (6e et apres)")
    for d in (defis or {}).get("flashcards", []):
        m = d.get("methode")
        if m is not None and m not in METHODES_DEFI:
            err(f"Methode : carte defi {d['id']} etiquetee {m} ; permises sur un defi : {', '.join(sorted(METHODES_DEFI))}")


def compteur_methodes(exercises: dict | None, mindmaps: dict | None, defis: dict | None) -> list[str]:
    """Controle 13 : ce qu'A8 a deja pose, pour suivre l'avancement."""
    def resume(compte: dict) -> str:
        return ", ".join(f"{k} {v}" for k, v in sorted(compte.items())) or "aucune"

    par_carte = {mm["id"]: len(mm.get("autrement") or []) for mm in (mindmaps or {}).get("mindmaps", [])}
    par_carte = {k: v for k, v in par_carte.items() if v}
    meth_cartes: dict[str, int] = {}
    for mm in (mindmaps or {}).get("mindmaps", []):
        for a in mm.get("autrement") or []:
            meth_cartes[a["methode"]] = meth_cartes.get(a["methode"], 0) + 1
    meth_exos: dict[str, int] = {}
    for e in (exercises or {}).get("exercises", []):
        if e.get("methode"):
            meth_exos[e["methode"]] = meth_exos.get(e["methode"], 0) + 1
    meth_defis: dict[str, int] = {}
    for d in (defis or {}).get("flashcards", []):
        if d.get("methode"):
            meth_defis[d["methode"]] = meth_defis.get(d["methode"], 0) + 1
    return [
        f"  explications : {sum(par_carte.values())} sur {len(par_carte)} carte(s)"
        + (f" ({', '.join(f'{k} {v}' for k, v in sorted(par_carte.items()))})" if par_carte else ""),
        f"  methodes des explications : {resume(meth_cartes)}",
        f"  exercices etiquetes : {sum(meth_exos.values())} ({resume(meth_exos)})",
        f"  cartes defi etiquetees : {sum(meth_defis.values())} ({resume(meth_defis)})",
    ]


def main() -> int:
    print("Validation du contenu MATH EDUCATION\n")

    # Le contenu est decoupe en petits fichiers (scripts/contenu.py) ; il est
    # reassemble ici dans la forme que les controles connaissent.
    try:
        dag, exercises, mindmaps = contenu.charger(CONTENT_DIR)
        defis = contenu.charger_defis(CONTENT_DIR)
        sup = contenu.charger_super(CONTENT_DIR)
        sujets = contenu.charger_sujets(CONTENT_DIR)
    except contenu.ContenuInvalide as exc:
        print(f"Contenu illisible : {exc}", file=sys.stderr)
        return 1

    print("Schemas JSON")
    validate_schema(dag, SCHEMA_DIR / "skills_dag.schema.json", "DAG")
    print("  skills_dag            controle")
    validate_schema(exercises, SCHEMA_DIR / "exercises.schema.json", "Exercices")
    print("  exercises             controle")
    validate_schema(mindmaps, SCHEMA_DIR / "mindmaps.schema.json", "Cartes")
    print("  mindmaps              controle")
    validate_schema(defis, SCHEMA_DIR / "flashcards.schema.json", "Cartes defi")
    print("  flashcards            controle")
    validate_schema(sup, SCHEMA_DIR / "super.schema.json", "Super exercices")
    print("  super                 controle")

    print("\nGraphe")
    check_dag(dag, exercises, mindmaps)

    err_avant = len(errors)
    check_defis(dag, defis)
    print(f"  cartes defi ({len(defis['flashcards'])})   {'OK' if len(errors) == err_avant else 'ANOMALIES'}")

    err_avant = len(errors)
    check_super(dag, sup)
    print(f"  super exercices ({len(sup['super'])})   {'OK' if len(errors) == err_avant else 'ANOMALIES'}")

    # Sujets d'examen (etape A12).
    import controle_sujets
    err_avant = len(errors)
    controle_sujets.check_sujets(dag, sujets, err, warn)
    print(f"  sujets d'examen ({len(sujets)})   {'OK' if len(errors) == err_avant else 'ANOMALIES'}")

    # « Voir autrement » et etiquette methode (etape A7).
    err_avant = len(errors)
    check_autrement(dag, exercises, mindmaps, defis)
    check_methodes(dag, exercises, defis)
    nb_autrement = sum(len(m.get("autrement") or []) for m in mindmaps["mindmaps"])
    print(f"  voir autrement ({nb_autrement})   {'OK' if len(errors) == err_avant else 'ANOMALIES'}")

    print("\nConformite au programme")
    err_avant = len(errors)
    check_validation_tests(dag)
    print(f"  tests de positionnement {'OK' if len(errors) == err_avant else 'ANOMALIES'}")

    err_avant = len(errors)
    check_niveau_citations_dag(dag)
    print(f"  niveau des citations du DAG {'OK' if len(errors) == err_avant else 'ANOMALIES'}")

    if exercises is not None:
        # Chaque compteur est releve juste avant SON controle : sinon le second
        # herite des avertissements produits par le premier et parait toujours
        # en anomalie.
        err_avant = len(errors)
        check_champ_numerique(dag, exercises)
        check_champ_cartes(mindmaps)
        check_images(exercises)
        print(f"  champ numerique       {'OK' if len(errors) == err_avant else 'ANOMALIES'}")

        err_avant = len(errors)
        check_angle_mesurable(dag, exercises)
        print(f"  angles non mesurables {'OK' if len(errors) == err_avant else 'ANOMALIES'}")

        warn_avant = len(warnings)
        check_programme_ref(dag, exercises)
        print(f"  niveau des references {'OK' if len(warnings) == warn_avant else 'A VERIFIER'}")

        err_avant = len(errors)
        check_exemple_format(exercises)
        print(f"  exemple de format     {'OK' if len(errors) == err_avant else 'ANOMALIES'}")

        err_avant = len(errors)
        check_notations(dag, exercises)
        check_notations_lycee_classe(dag, None, mindmaps)
        check_vocabulaire_proportionnalite(dag, exercises, mindmaps)
        print(f"  notations enseignees  {'OK' if len(errors) == err_avant else 'ANOMALIES'}")

        err_avant = len(errors)
        check_caracteres_controle(exercises)
        print(f"  caracteres de controle {'OK' if len(errors) == err_avant else 'ANOMALIES'}")

        err_avant = len(errors)
        nb_formules = check_formules_katex(exercises, mindmaps, defis, sup)
        print(f"  formules KaTeX ({nb_formules}) {'OK' if len(errors) == err_avant else 'ANOMALIES'}")

        err_avant = len(errors)
        check_schema_ascii(exercises)
        print(f"  schemas ASCII         {'OK' if len(errors) == err_avant else 'ANOMALIES'}")

        print("\nDiagnostic et progression")
        warn_avant = len(warnings)
        check_test_recopie(dag, exercises)
        print(f"  test de positionnement {'OK' if len(warnings) == warn_avant else 'A VERIFIER'}")

        warn_avant = len(warnings)
        check_reponses_dupliquees(exercises)
        print(f"  reponses distinctes   {'OK' if len(warnings) == warn_avant else 'A VERIFIER'}")

        warn_avant = len(warnings)
        check_enonce_orphelin(exercises)
        print(f"  enonces autonomes     {'OK' if len(warnings) == warn_avant else 'A VERIFIER'}")

        warn_avant = len(warnings)
        check_position_qcm(exercises)
        print(f"  position bonne reponse {'OK' if len(warnings) == warn_avant else 'A VERIFIER'}")

        warn_avant = len(warnings)
        check_longueur_enonces(dag, exercises)
        check_cles_et_lettres(exercises)
        print(f"  longueur des enonces  {'OK' if len(warnings) == warn_avant else 'A VERIFIER'}")

    print("\nVoir autrement et methodes (A7, A8)")
    for ligne in compteur_methodes(exercises, mindmaps, defis):
        print(ligne)

    print()
    if warnings:
        print(f"{len(warnings)} avertissement(s) :")
        for w in warnings:
            print(f"  ! {w}")
        print()
    if errors:
        print(f"{len(errors)} ERREUR(S) :")
        for e in errors:
            print(f"  x {e}")
        print("\nValidation ECHOUEE.")
        return 1

    print("Validation REUSSIE.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
