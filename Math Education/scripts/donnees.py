r"""Données reprises : l'outil commun des rédacteurs et des relecteurs (A12, étape T0).

Pourquoi. Chaque lot D5 a réécrit son propre filet (`_travail/A12_variantes/pilote/filet_variantes.py`,
puis les `filet_*.py` des lots m04 à m10) pour savoir si une donnée choisie était déjà prise ailleurs.
Ce module en garde le cœur, une fois pour toutes, et le rend utilisable AVANT d'écrire (choisir des
données libres) autant qu'après (vérifier une copie).

Aucun registre n'est stocké : l'index est recalculé depuis `scripts/contenu.py` à chaque appel, il ne
peut donc pas vieillir. Option `--lots` (ou `lots=` en Python) : les brouillons en cours (JSON de sujets
ou d'exercices) comptent aussi, pour que deux lots écrits en parallèle ne prennent pas les mêmes données.

Un bloc est une unité où des données vont ensemble : un exercice, une carte défi, un super exercice, un
test de compétence, une carte mentale, une explication « Voir autrement », un exercice de sujet (et
chaque question des automatismes, indépendantes entre elles).

Règles reprises des filets :
  - nombres lus dans tout le texte visible (énoncé, réponses, propositions, indice, corrigé, erreurs
    types, textes des figures), signes ignorés, milliers recollés (« 1 200 »), virgule ou point ;
  - une fraction compte pour sa valeur (« 2/5 » vaut 0,4) et pour ses deux termes ;
  - les entiers de 0 à 12 et les constantes de structure (60, 90, 100, 180, 360, 1 000) ne sont pas
    indexés (« petits entiers isolés exemptés », étape 10) ;
  - une valeur est rare si au plus RARE blocs la contiennent (règle du pilote).

Verdict de `libre` (prudent : un « pris » se juge ensuite, un « libre » doit être sûr) :
  - un couple (ou plus) est pris dès qu'un bloc contient toutes ses valeurs ;
  - une valeur seule est prise si elle est rare et présente, ou présente dans un bloc de la compétence
    demandée (« même compétence, même réponse », filets m04 à m10).

Exemples :
    PYTHONIOENCODING=utf-8 .venv/Scripts/python.exe scripts/donnees.py libre 3,464 2
    PYTHONIOENCODING=utf-8 .venv/Scripts/python.exe scripts/donnees.py libre 3,464 --competence G064
    PYTHONIOENCODING=utf-8 .venv/Scripts/python.exe scripts/donnees.py triangles --nombre 5
    PYTHONIOENCODING=utf-8 .venv/Scripts/python.exe scripts/donnees.py triangles --non-entiers --arrondi 1
    PYTHONIOENCODING=utf-8 .venv/Scripts/python.exe scripts/donnees.py identites --nombre 5
    PYTHONIOENCODING=utf-8 .venv/Scripts/python.exe scripts/donnees.py pgcd 24 --nombre 5
    PYTHONIOENCODING=utf-8 .venv/Scripts/python.exe scripts/donnees.py bloc "TB-DNB-2027-03 ex1"
    ... --lots _travail/A12_banque/lot1 _travail/A12_banque/lot2
"""
from __future__ import annotations

import argparse
import json
import math
import random
import re
import sys
from collections import defaultdict
from dataclasses import dataclass, field
from fractions import Fraction
from itertools import combinations
from pathlib import Path
from typing import Iterable, Iterator

sys.path.insert(0, str(Path(__file__).resolve().parent))
import contenu  # noqa: E402
import figures  # noqa: E402

RARE = 12
STRUCTURE = {Fraction(n) for n in (60, 90, 100, 180, 360, 1000)}

FRAC_TEX = re.compile(r"\\[dt]?frac\{(\d+)\}\{(\d+)\}")
FRAC_TEXTE = re.compile(r"(?<![\d,.])(\d+)\s*/\s*(\d+)(?![\d,])")
SEP_MILLIERS = r"(?:\\,|\\ |\u202f|\u00a0| )"
MILLIERS = re.compile(r"(?<![\d,.])(\d{1,3})(?:" + SEP_MILLIERS + r"\d{3})+(?![\d])")
NOMBRE = re.compile(r"(?<![\d,.])(\d+)(?:[,.](\d+))?(?![\d])")

# Clés qui ne portent pas de donnée vue par l'élève (identifiants, barème, métadonnées).
CLES_MUETTES = {"id", "key", "skill_id", "skill_ids", "points", "tolerance", "hors_dag", "review_status", "level",
                "type", "estimated_duration_s", "duree_estimee_min", "programme_ref", "image", "images", "methode",
                "domain", "domain_name", "school_level", "school_levels", "prerequisites", "difficulty",
                "mastery_threshold", "exercise_ids", "mindmap_id", "figures", "partie", "idee", "forme"}
# Clés des paramètres de figure qui s'affichent (repris du pilote), le reste est de la géométrie de dessin.
CLES_VISIBLES = {"texte", "textes", "nom", "noms", "legende", "lettres", "hauteurs", "dimensions", "cotes",
                 "accolades", "barres", "longueur", "parts", "valeur", "a", "b", "min", "q1", "mediane", "q3", "max",
                 "proba", "titres"}


# --- Lecture des nombres --------------------------------------------------------

def _recoller_milliers(t: str) -> str:
    return MILLIERS.sub(lambda m: re.sub(SEP_MILLIERS, "", m.group(0)), t)


def valeur(x) -> Fraction:
    """Une valeur donnée par l'appelant : 3, 3.46, "3,46", "2/5", Fraction. Signe ignoré."""
    if isinstance(x, Fraction):
        return abs(x)
    if isinstance(x, bool):
        raise ValueError(f"valeur « {x} » : pas un nombre")
    if isinstance(x, int):
        return Fraction(abs(x))
    if isinstance(x, float):
        return abs(Fraction(str(x)))  # str() : 3.46 reste 346/100, pas son approximation binaire
    t = _recoller_milliers(str(x).strip().replace("{,}", ",").replace("−", "-")).replace(",", ".")
    m = re.fullmatch(r"-?\s*(\d+)\s*/\s*(\d+)", t)
    if m:
        if int(m.group(2)) == 0:
            raise ValueError(f"valeur « {x} » : division par zéro")
        return Fraction(int(m.group(1)), int(m.group(2)))
    try:
        return abs(Fraction(t))
    except ValueError as exc:
        raise ValueError(f"valeur « {x} » : pas un nombre") from exc


def utile(v: Fraction) -> bool:
    """Une valeur qui peut signer une reprise : ni petit entier, ni constante de structure."""
    return not (v.denominator == 1 and v <= 12) and v not in STRUCTURE


def nombres(texte: str) -> set[Fraction]:
    """Toutes les valeurs utiles d'un texte."""
    t = _recoller_milliers(texte.replace("{,}", ",").replace("−", "-"))
    vals: set[Fraction] = set()
    for motif in (FRAC_TEX, FRAC_TEXTE):
        for a, b in motif.findall(t):
            if int(b):
                vals.add(Fraction(int(a), int(b)))
    for m in NOMBRE.finditer(t):
        ent, dec = m.group(1), m.group(2)
        vals.add(Fraction(f"{ent}.{dec}") if dec else Fraction(int(ent)))
    return {v for v in vals if utile(v)}


def norme(t: str) -> str:
    """Texte normalisé pour chercher une expression à petits nombres (leçon 3 du pilote) :
    sans espaces ni $, « − » en « - », \\times en ×, \\frac{a}{b} en a/b, ^2 en ²."""
    t = t.replace("\\times", "×").replace("\\cdot", "×").replace("−", "-").replace("{,}", ",")
    t = t.replace("\\left", "").replace("\\right", "")
    t = re.sub(r"\\[dt]?frac\{([^{}]+)\}\{([^{}]+)\}", r"(\1)/(\2)", t)
    t = re.sub(r"\((\d+)\)/\((\d+)\)", r"\1/\2", t)
    t = re.sub(r"\^\{?2\}?", "²", t)
    t = re.sub(r"\^\{?3\}?", "³", t)
    t = t.replace("\\,", "").replace("\\ ", "").replace("\u202f", "").replace("\u00a0", "")
    t = re.sub(r"[\s$]", "", t)
    return t.lower()


def texte_de(o) -> str:
    """Tout le texte d'un objet de contenu, sauf les clés muettes."""
    if isinstance(o, dict):
        return " ".join(texte_de(v) for k, v in o.items() if k not in CLES_MUETTES and not str(k).startswith("_"))
    if isinstance(o, list):
        return " ".join(texte_de(v) for v in o)
    if o is None or isinstance(o, bool):
        return ""
    return str(o)


def competences(o) -> set[str]:
    out: set[str] = set()
    if isinstance(o, dict):
        for k, v in o.items():
            if k == "skill_id" and isinstance(v, str):
                out.add(v)
            elif k == "skill_ids" and isinstance(v, list):
                out |= {x for x in v if isinstance(x, str)}
            else:
                out |= competences(v)
    elif isinstance(o, list):
        for v in o:
            out |= competences(v)
    return out


def _visible(x, garder=False) -> list[str]:
    out: list[str] = []
    if isinstance(x, dict):
        for k, v in x.items():
            out += _visible(v, garder or k in CLES_VISIBLES)
    elif isinstance(x, list):
        for v in x:
            out += _visible(v, garder)
    elif garder and x is not None and not isinstance(x, bool):
        out.append(str(x))
    return out


def texte_figure(spec: dict | None) -> str:
    return " ; ".join(_visible((spec or {}).get("params", {})))


# --- Blocs et index ---------------------------------------------------------------

@dataclass(frozen=True)
class Bloc:
    lieu: str
    sorte: str
    competences: frozenset
    valeurs: frozenset
    texte: str  # normalisé (norme)


def _bloc(lieu: str, sorte: str, objet, extra: str = "", comps: Iterable[str] | None = None) -> Bloc:
    brut = texte_de(objet) + " " + extra
    return Bloc(lieu, sorte, frozenset(comps if comps is not None else competences(objet)),
                frozenset(nombres(brut)), norme(brut))


class _Figures:
    """Textes des figures référencées par `figures/<nom>`, lus une seule fois."""

    def __init__(self, dossiers: list[Path]):
        self.dossiers = dossiers
        self.cache: dict[str, str] = {}

    def __call__(self, ref) -> str:
        if not isinstance(ref, str) or not ref.startswith("figures/"):
            return ""
        if ref not in self.cache:
            try:
                spec = json.loads(figures.trouver(ref, self.dossiers).read_text(encoding="utf-8"))
                self.cache[ref] = texte_figure(spec)
            except (figures.FigureInvalide, OSError, json.JSONDecodeError):
                self.cache[ref] = ""
        return self.cache[ref]


def blocs_du_sujet(s: dict, suffixe: str = "") -> list[Bloc]:
    """Un bloc par exercice ; un par question pour les automatismes (indépendants entre eux)."""
    figs = s.get("figures") or {}
    out = []
    for ex in s.get("exercices") or []:
        fig = " ; ".join(texte_figure(figs.get(r[len("figures/"):]) if isinstance(r, str) else None)
                         for r in ex.get("images") or [])
        lieu = f"{s.get('id')} {ex.get('key')}"
        if ex.get("key") == "auto" or ex.get("partie") == "automatismes":
            for q in ex.get("questions") or []:
                out.append(_bloc(f"{lieu} q{q.get('key')}{suffixe}", "sujet", q, fig))
        else:
            out.append(_bloc(lieu + suffixe, "sujet", ex, fig))
    return out


def blocs_du_contenu() -> list[Bloc]:
    dag, exos, cartes = contenu.charger()
    defis = contenu.charger_defis()
    sup = contenu.charger_super()
    fig = _Figures(figures.dossiers_figures(contenu.CONTENT))
    out: list[Bloc] = []
    for e in exos["exercises"]:
        out.append(_bloc(e["id"], "exercice", e, fig(e.get("image"))))
    for d in defis["flashcards"]:
        out.append(_bloc(d["id"], "carte défi", d))
    for sx in sup["super"]:
        out.append(_bloc(sx["id"], "super exercice", sx, fig(sx.get("image"))))
    for s in dag["skills"]:
        out.append(_bloc(f"test {s['id']}", "test de compétence",
                         {"validation_test": s.get("validation_test"), "description": s.get("description")},
                         comps=[s["id"]]))
    for mm in cartes["mindmaps"]:
        comps = mm.get("skill_ids") or []
        out.append(_bloc(f"{mm['id']} leçon", "carte mentale", {"markdown": mm.get("markdown")}, comps=comps))
        for a in mm.get("autrement") or []:
            out.append(_bloc(a["id"], "voir autrement", a, fig(a.get("image")), comps=comps))
    for s in contenu.charger_sujets():
        out += blocs_du_sujet(s)
    return out


def blocs_des_lots(dossiers: Iterable[Path | str]) -> tuple[list[Bloc], list[Path]]:
    """Brouillons en cours : sujets (`exercices`) et exercices (un objet, une liste, ou `exercises`).
    Rend aussi les fichiers JSON qui ne sont ni l'un ni l'autre, pour les dire à l'appelant."""
    out: list[Bloc] = []
    ignores: list[Path] = []
    for d in dossiers:
        d = Path(d)
        fichiers = [d] if d.is_file() else sorted(d.rglob("*.json"))
        fig = _Figures([p for p in (d / "figures", d.parent / "figures") if p.is_dir()]
                       + figures.dossiers_figures(contenu.CONTENT))
        for f in fichiers:
            try:
                data = json.loads(f.read_text(encoding="utf-8"))
            except (OSError, json.JSONDecodeError):
                ignores.append(f)
                continue
            suffixe = f" (lot {f.parent.as_posix()})"
            if isinstance(data, dict) and isinstance(data.get("exercices"), list):
                out += blocs_du_sujet(data, suffixe)
                continue
            liste = data.get("exercises") if isinstance(data, dict) and isinstance(data.get("exercises"), list) else data
            liste = liste if isinstance(liste, list) else [liste]
            exos = [e for e in liste if isinstance(e, dict) and "statement" in e and "skill_id" in e]
            if not exos:
                ignores.append(f)
            for e in exos:
                out.append(_bloc(f"{e.get('id', f.stem)}{suffixe}", "exercice", e, fig(e.get("image"))))
    return out, ignores


@dataclass
class Verdict:
    libre: bool
    lieux: list[str] = field(default_factory=list)
    raison: str = ""
    frequences: dict = field(default_factory=dict)

    def __str__(self) -> str:
        tete = "LIBRE" if self.libre else "PRIS"
        freq = ", ".join(f"{fmt(v)} dans {n} bloc(s)" for v, n in self.frequences.items())
        lignes = [f"{tete} : {self.raison}" + (f" ({freq})" if freq else "")]
        lignes += [f"  {lieu}" for lieu in self.lieux[:30]]
        if len(self.lieux) > 30:
            lignes.append(f"  ... et {len(self.lieux) - 30} autre(s)")
        return "\n".join(lignes)


def fmt(v: Fraction) -> str:
    if v.denominator == 1:
        return str(v.numerator)
    d, chiffres = v.denominator, 0
    while d % 10 == 0 or d % 2 == 0 or d % 5 == 0:
        # Un décimal s'écrit en entier : 1,73205 et non 34641/20000.
        d //= 2 if d % 2 == 0 else 5
        chiffres += 1
    if d == 1:
        return f"{float(v):.{chiffres}f}".rstrip("0").replace(".", ",")
    return f"{v.numerator}/{v.denominator}"


class Index:
    def __init__(self, blocs: list[Bloc], ignores: list[Path] | None = None):
        self.blocs = blocs
        self.ignores = ignores or []
        self.par_valeur: dict[Fraction, set[int]] = defaultdict(set)
        self.par_competence: dict[str, set[int]] = defaultdict(set)
        for i, b in enumerate(blocs):
            for v in b.valeurs:
                self.par_valeur[v].add(i)
            for c in b.competences:
                self.par_competence[c].add(i)
        # Tous les textes en un : une expression absente partout s'écarte d'un seul `in`.
        self._tout = "\n".join(b.texte for b in blocs)

    def frequence(self, v) -> int:
        return len(self.par_valeur.get(valeur(v), ()))

    def rare(self, v) -> bool:
        return self.frequence(v) <= RARE

    def rares(self, lieu: str) -> set[Fraction]:
        """Les valeurs rares d'un bloc (l'index des valeurs rares, bloc par bloc)."""
        return {v for b in self.blocs if b.lieu == lieu for v in b.valeurs if self.rare(v)}

    def _candidats(self, vals: set[Fraction], competence: str | None, exclure: tuple[str, ...]) -> list[int]:
        ids: set[int] | None = None
        for v in sorted(vals, key=lambda x: len(self.par_valeur.get(x, ()))):
            s = self.par_valeur.get(v, set())
            ids = set(s) if ids is None else ids & s
            if not ids:
                return []
        if competence:
            ids &= self.par_competence.get(competence, set())
        return sorted(i for i in ids or () if not self.blocs[i].lieu.startswith(exclure))

    def libre(self, valeurs: Iterable, competence: str | None = None, exclure: Iterable[str] = ()) -> Verdict:
        """Dit si ces valeurs (un couple, ou une valeur rare) sont déjà prises, et où.
        `exclure` : préfixes de lieux ignorés (le brouillon que l'on vérifie, par exemple)."""
        vals = {valeur(v) for v in valeurs}
        vals = {v for v in vals if utile(v)}
        freq = {v: len(self.par_valeur.get(v, ())) for v in sorted(vals)}
        if not vals:
            return Verdict(True, [], "rien à chercher : petits entiers ou constantes de structure", freq)
        lieux = [self.blocs[i].lieu for i in self._candidats(vals, competence, tuple(exclure))]
        if not lieux:
            dans = f" (compétence {competence})" if competence else ""
            return Verdict(True, [], f"aucun bloc ne contient {' ; '.join(fmt(v) for v in vals)}{dans}", freq)
        if competence:
            return Verdict(False, lieux, f"déjà dans un bloc de {competence}", freq)
        if len(vals) == 1:
            v = next(iter(vals))
            if freq[v] > RARE:
                return Verdict(True, lieux, f"{fmt(v)} est courante (plus de {RARE} blocs) : seule, elle ne signe rien", freq)
            return Verdict(False, lieux, f"valeur rare déjà prise", freq)
        return Verdict(False, lieux, "couple déjà pris ensemble", freq)

    def expression_libre(self, motifs: Iterable[str], competence: str | None = None,
                         exclure: Iterable[str] = ()) -> Verdict:
        """Une expression à petits nombres (« (3x+5)² », « 9x²+30x+25 ») cherchée en texte normalisé."""
        exclure = tuple(exclure)
        comp = self.par_competence.get(competence, set()) if competence else None
        lieux: list[str] = []
        for m in motifs:
            n = norme(m)
            if n not in self._tout:
                continue
            motif = re.compile(r"(?<![\d,.])" + re.escape(n) + r"(?![\d,]\d|\d)")
            for i, b in enumerate(self.blocs):
                if (comp is None or i in comp) and not b.lieu.startswith(exclure) and motif.search(b.texte):
                    lieux.append(b.lieu)
        lieux = sorted(set(lieux))
        if lieux:
            return Verdict(False, lieux, f"expression déjà écrite ({' ou '.join(motifs)})")
        return Verdict(True, [], f"expression absente ({' ou '.join(motifs)})")


def construire_index(lots: Iterable[Path | str] | None = None) -> Index:
    """L'index, recalculé depuis le contenu (et les brouillons des lots) à chaque appel."""
    blocs = blocs_du_contenu()
    ignores: list[Path] = []
    if lots:
        en_plus, ignores = blocs_des_lots(lots)
        blocs += en_plus
    return Index(blocs, ignores)


def libre(valeurs: Iterable, competence: str | None = None, lots: Iterable[Path | str] | None = None,
          exclure: Iterable[str] = (), index: Index | None = None) -> Verdict:
    """Raccourci : `libre([3.464, 2])`. Sans `index`, l'index est recalculé."""
    return (index or construire_index(lots)).libre(valeurs, competence, exclure)


# --- Générateurs de données libres ----------------------------------------------------

def triplets_primitifs(hyp_max: int = 100) -> list[tuple[int, int, int]]:
    """(a, b, c) premiers entre eux, a < b, a² + b² = c², c <= hyp_max (formule d'Euclide)."""
    out = []
    for m in range(2, int(math.isqrt(hyp_max)) + 2):
        for n in range(1, m):
            if (m - n) % 2 == 0 or math.gcd(m, n) != 1:
                continue
            a, b, c = m * m - n * n, 2 * m * n, m * m + n * n
            if c <= hyp_max:
                out.append((min(a, b), max(a, b), c))
    return sorted(out, key=lambda t: (t[2], t[0]))


def _triangle_libre(index: Index, cotes: tuple[Fraction, ...], competence, exclure) -> bool:
    vals = [v for v in cotes if utile(v)]
    # Deux côtés au moins doivent pouvoir se chercher, sinon le verdict « libre » ne voudrait rien dire.
    if len(vals) < 2:
        return False
    return all(index.libre(p, competence, exclure).libre for p in combinations(vals, 2))


def triangles_rectangles(index: Index, nombre: int = 10, entiers: bool = True, hyp_max: int = 100,
                         cote_min: float = 2, cote_max: float = 20, pas: float = 0.5, arrondi: int = 1,
                         competence: str | None = None, exclure: Iterable[str] = (),
                         graine: int | None = None) -> list[dict]:
    """Triangles rectangles dont aucun couple de côtés n'est déjà pris.

    entiers=True : un triplet primitif (hypoténuse <= hyp_max) multiplié par k = 0,1 ; 0,2 ; ... ; 10.
    entiers=False : deux côtés de l'angle droit multiples de `pas` entre cote_min et cote_max,
    hypoténuse non décimale arrondie à `arrondi` chiffres après la virgule.
    """
    exclure = tuple(exclure)
    hasard = random.Random(graine)
    candidats: list[dict] = []
    if entiers:
        for a, b, c in triplets_primitifs(hyp_max):
            for j in range(1, 101):
                k = Fraction(j, 10)
                candidats.append({"a": a * k, "b": b * k, "c": c * k, "exact": True, "triplet": (a, b, c), "k": k})
    else:
        p = Fraction(str(pas))
        lo, hi = Fraction(str(cote_min)), Fraction(str(cote_max))
        cotes = [lo + i * p for i in range(int((hi - lo) / p) + 1)]
        for a, b in combinations(cotes, 2):
            carre = a * a + b * b
            h = Fraction(round(math.sqrt(carre), arrondi)).limit_denominator(10 ** arrondi)
            if h * h == carre:
                continue  # hypoténuse exacte : ce n'est pas ce qu'on demande ici
            candidats.append({"a": a, "b": b, "c": h, "exact": False, "arrondi": arrondi})
    hasard.shuffle(candidats)
    out = []
    for t in candidats:
        if _triangle_libre(index, (t["a"], t["b"], t["c"]), competence, exclure):
            out.append(t)
            if len(out) >= nombre:
                break
    return out


def _signe(n: int) -> str:
    return f"+{n}" if n >= 0 else f"-{-n}"


def _monome(coef: int, puissance: str) -> str:
    return (puissance if coef == 1 else f"{coef}{puissance}")


def identites(index: Index, nombre: int = 10, a_max: int = 9, b_max: int = 12, formes=("carre+", "carre-", "produit"),
              competence: str | None = None, exclure: Iterable[str] = (), graine: int | None = None) -> list[dict]:
    """Identités remarquables jamais écrites ailleurs, ni factorisées ni développées :
    (ax + b)², (ax − b)², et (x + b)(x − b)."""
    exclure = tuple(exclure)
    hasard = random.Random(graine)
    candidats = []
    for b in range(1, b_max + 1):
        if "produit" in formes:
            candidats.append({"forme": "produit", "a": 1, "b": b, "factorisee": f"(x+{b})(x-{b})",
                              "developpee": f"x²-{b * b}", "motifs": [f"(x+{b})(x-{b})", f"(x-{b})(x+{b})", f"x²-{b * b}"]})
        for a in range(1, a_max + 1):
            if math.gcd(a, b) != 1:
                continue  # (6x − 6)² = 36(x − 1)² : un facteur commun change l'exercice
            ax = _monome(a, "x")
            for s, nom in ((1, "carre+"), (-1, "carre-")):
                if nom not in formes:
                    continue
                fac = f"({ax}{_signe(s * b)})²"
                dev = f"{_monome(a * a, 'x²')}{_signe(s * 2 * a * b)}x{_signe(b * b)}"
                candidats.append({"forme": nom, "a": a, "b": b, "factorisee": fac, "developpee": dev,
                                  "motifs": [fac, dev]})
    hasard.shuffle(candidats)
    out = []
    for c in candidats:
        if index.expression_libre(c["motifs"], competence, exclure).libre:
            out.append(c)
            if len(out) >= nombre:
                break
    return out


def couples_pgcd(index: Index, pgcd: int, nombre: int = 10, mini: int = 100, maxi: int = 2000,
                 competence: str | None = None, exclure: Iterable[str] = (), graine: int | None = None) -> list[dict]:
    """Couples (m, n), mini <= m < n <= maxi, de PGCD `pgcd`, jamais écrits ensemble ailleurs.
    m n'est jamais le PGCD lui-même (m = pgcd ferait de « n multiple de m » toute la question)."""
    if pgcd < 1:
        raise ValueError("le PGCD est un entier positif")
    exclure = tuple(exclure)
    hasard = random.Random(graine)
    candidats = []
    for p in range(2, maxi // pgcd + 1):
        for q in range(p + 1, maxi // pgcd + 1):
            m, n = pgcd * p, pgcd * q
            if m >= mini and math.gcd(p, q) == 1 and utile(Fraction(m)) and utile(Fraction(n)):
                candidats.append((m, n))
    hasard.shuffle(candidats)
    out = []
    for m, n in candidats:
        if index.libre((m, n), competence, exclure).libre:
            out.append({"m": m, "n": n, "pgcd": pgcd, "quotients": (m // pgcd, n // pgcd)})
            if len(out) >= nombre:
                break
    return out


# --- Ligne de commande ---------------------------------------------------------------

def _texte(d: dict) -> str:
    return ", ".join(f"{k} = {fmt(v) if isinstance(v, Fraction) else v}" for k, v in d.items() if k != "motifs")


def main(argv: list[str] | None = None) -> int:
    commun = argparse.ArgumentParser(add_help=False)
    commun.add_argument("--lots", nargs="+", default=[], help="dossiers (ou fichiers) de brouillons JSON à compter aussi")
    commun.add_argument("--competence", help="ne regarder que les blocs de cette compétence")
    commun.add_argument("--exclure", nargs="+", default=[], help="préfixes de lieux ignorés (le brouillon vérifié)")
    gen = argparse.ArgumentParser(add_help=False)
    gen.add_argument("--nombre", type=int, default=10)
    gen.add_argument("--graine", type=int)

    p = argparse.ArgumentParser(description="Données reprises : index, verdicts, générateurs de données libres.")
    sous = p.add_subparsers(dest="commande", required=True)
    s = sous.add_parser("libre", parents=[commun], help="une valeur rare ou un couple est-il déjà pris ?")
    s.add_argument("valeurs", nargs="+")
    s = sous.add_parser("bloc", parents=[commun], help="les valeurs rares d'un bloc")
    s.add_argument("lieu")
    s = sous.add_parser("triangles", parents=[commun, gen], help="triangles rectangles libres")
    s.add_argument("--non-entiers", action="store_true", help="côtés non entiers, hypoténuse arrondie")
    s.add_argument("--hyp-max", type=int, default=100)
    s.add_argument("--cote-min", type=float, default=2)
    s.add_argument("--cote-max", type=float, default=20)
    s.add_argument("--pas", type=float, default=0.5)
    s.add_argument("--arrondi", type=int, default=1)
    s = sous.add_parser("identites", parents=[commun, gen], help="identités remarquables libres")
    s.add_argument("--a-max", type=int, default=9)
    s.add_argument("--b-max", type=int, default=12)
    s = sous.add_parser("pgcd", parents=[commun, gen], help="couples de 100 à 2 000 d'un PGCD choisi")
    s.add_argument("pgcd", type=int)
    s.add_argument("--mini", type=int, default=100)
    s.add_argument("--maxi", type=int, default=2000)
    a = p.parse_args(argv)

    index = construire_index(a.lots)
    print(f"Index : {len(index.blocs)} blocs" + (f", dont les lots {' '.join(a.lots)}" if a.lots else ""))
    for f in index.ignores:
        print(f"  lot ignoré (ni sujet ni exercice) : {f}")
    if a.commande == "libre":
        v = index.libre(a.valeurs, a.competence, a.exclure)
        print(v)
        return 0 if v.libre else 1
    if a.commande == "bloc":
        trouves = [b for b in index.blocs if b.lieu == a.lieu]
        if not trouves:
            print(f"Aucun bloc « {a.lieu} »")
            return 1
        for b in trouves:
            rares = sorted(v for v in b.valeurs if index.rare(v))
            print(f"{b.lieu} ({b.sorte}, {', '.join(sorted(b.competences)) or 'sans compétence'})")
            print(f"  valeurs rares : {' ; '.join(fmt(v) for v in rares) or 'aucune'}")
            print(f"  autres valeurs : {' ; '.join(fmt(v) for v in sorted(set(b.valeurs) - set(rares))) or 'aucune'}")
        return 0
    if a.commande == "triangles":
        res = triangles_rectangles(index, a.nombre, not a.non_entiers, a.hyp_max, a.cote_min, a.cote_max, a.pas,
                                   a.arrondi, a.competence, a.exclure, a.graine)
    elif a.commande == "identites":
        res = identites(index, a.nombre, a.a_max, a.b_max, competence=a.competence, exclure=a.exclure, graine=a.graine)
    else:
        res = couples_pgcd(index, a.pgcd, a.nombre, a.mini, a.maxi, a.competence, a.exclure, a.graine)
    for r in res:
        print(_texte(r))
    print(f"{len(res)} donnée(s) libre(s)")
    return 0 if res else 1


if __name__ == "__main__":
    raise SystemExit(main())
