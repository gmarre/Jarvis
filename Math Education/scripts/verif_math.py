r"""
Calcul symbolique partage des scripts de verification des lots (lycee, L0a).

Pourquoi ce module. « Chaque reponse recalculee par script » est non
negociable (.claude/rules/contenu.md). Au college, un calcul se refaisait en
Python nu ; au lycee (derivees, limites, primitives, inequations, lois), il
faut un calcul symbolique, donc sympy. Un seul module, importe par tous les
scripts de verification des lots, pour que chacun ne reecrive pas son propre
analyseur avec ses propres trous.

Regle tiree du plan du lycee (PLAN_LYCEE.md §7) : une derivee ou une primitive
se controle aussi numeriquement, en plusieurs points. `est_derivee` et
`est_primitive` font les deux controles, et les deux doivent passer : sympy
peut se tromper de forme, une difference finie ne se trompe pas de valeur.

Ecriture des expressions. Toutes les fonctions acceptent une expression sympy,
un nombre, ou un texte, ecrit au choix :
  - a la main : "x^2 e^x", "3x - 1", "ln(x)/x", "√(x+1)", "n!", "2,5" refuse
    (la virgule separe des arguments : ecrire 2.5, ou passer par `nombre`) ;
  - comme dans un exercice (KaTeX) : r"\frac{1}{x}", r"\mathrm{e}^{2x}",
    r"\sqrt{x}", r"\ln(x)", r"3{,}5" (la virgule KaTeX {,} est acceptee).
« e » est le nombre d'Euler, « ln » le logarithme neperien. Les lettres
seules sont des reels ; n, k, i, j des entiers (indices de suites et de
sommes).

Usage dans un script de lot :
    import verif_math as vm
    assert vm.est_derivee("(x^2 + 2x) e^x", "x^2 e^x")
    assert vm.resoudre_inequation("x^2 - 4 > 0") == vm.intervalle("]-∞ ; -2[ ∪ ]2 ; +∞[")
    assert vm.binomiale(10, "1/2", 3) == vm.nombre("15/128")

Tests : scripts/test_verif_math.py
    .venv\Scripts\python.exe -m unittest discover -s scripts -p "test_*.py"
"""

from __future__ import annotations

import re
from decimal import ROUND_HALF_UP, Decimal
from fractions import Fraction

import mpmath
import sympy as sp
from sympy.parsing.sympy_parser import (
    convert_xor,
    implicit_multiplication_application,
    parse_expr,
    rationalize,
    standard_transformations,
)

# ---------------------------------------------------------------------------
#  Symboles et lecture des expressions
# ---------------------------------------------------------------------------
# Toutes les lettres sont des reels : sans cette hypothese, sympy garde
# sqrt(x**2) au lieu de |x| et refuse de simplifier ln(e^x). Les indices sont
# des entiers, sinon (-1)**(2n) ne se simplifie pas.
_ENTIERS = {"n", "k", "i", "j"}
SYMBOLES: dict[str, sp.Symbol] = {
    c: sp.Symbol(c, integer=True) if c in _ENTIERS else sp.Symbol(c, real=True)
    for c in "abcdfghijklmnpqrstuvwxyz"
}
# « e » n'est jamais une inconnue (consigne des redacteurs du lycee) ; « o »
# est exclu pour ne pas se confondre avec l'infini « oo » de sympy.
_LOCAL = {
    **SYMBOLES,
    "e": sp.E,
    "ln": sp.log,
    "exp": sp.exp,
    "sqrt": sp.sqrt,
    "pi": sp.pi,
    "oo": sp.oo,
    "binomial": sp.binomial,
    "factorial": sp.factorial,
    "Abs": sp.Abs,
    "abs": sp.Abs,
    "sin": sp.sin,
    "cos": sp.cos,
    "tan": sp.tan,
}
# rationalize : 3.5 ecrit dans un texte vaut 7/2 exactement, jamais un flottant.
_TRANSFORMATIONS = standard_transformations + (implicit_multiplication_application, convert_xor, rationalize)

# Points d'essai des controles numeriques : jamais entiers ni nuls, car les
# valeurs interdites des exercices (0, 1, -1, 2) le sont presque toujours.
POINTS_ESSAI = (-2.7, -1.3, -0.45, 0.35, 0.8, 1.7, 2.9, 4.1, 6.3)


def symbole(nom: str) -> sp.Symbol:
    """Le symbole que ce module emploie pour `nom` (memes hypotheses)."""
    return SYMBOLES[nom] if nom in SYMBOLES else sp.Symbol(nom, real=True)


def _accolade(texte: str, debut: int) -> int:
    """Indice de l'accolade fermante qui repond a celle ouverte en `debut`."""
    profondeur = 0
    for i in range(debut, len(texte)):
        if texte[i] == "{":
            profondeur += 1
        elif texte[i] == "}":
            profondeur -= 1
            if profondeur == 0:
                return i
    raise ValueError(f"accolade non fermee dans {texte!r}")


def _commande(texte: str, nom: str, nb_args: int, gabarit: str) -> str:
    r"""Remplace \nom{A}{B} par le gabarit ("({0})/({1})"), du dedans vers le dehors."""
    motif = "\\" + nom
    while True:
        pos = texte.rfind(motif + "{")
        if pos < 0:
            return texte
        args, i = [], pos + len(motif)
        for _ in range(nb_args):
            if i >= len(texte) or texte[i] != "{":
                raise ValueError(f"\\{nom} attend {nb_args} argument(s) entre accolades : {texte!r}")
            fin = _accolade(texte, i)
            args.append(texte[i + 1:fin])
            i = fin + 1
        texte = texte[:pos] + gabarit.format(*args) + texte[i:]


def _depuis_katex(t: str) -> str:
    """Traduit l'ecriture KaTeX des exercices en ecriture lisible par sympy."""
    t = t.replace("$", "")
    t = t.replace("{,}", ".")
    t = re.sub(r"\\(?:left|right|displaystyle)(?![a-zA-Z])", "", t)
    t = re.sub(r"\\[,;:! ]", " ", t)
    t = re.sub(r"\\[dt]frac", r"\\frac", t)
    t = re.sub(r"\\mathrm\{e\}|\\text\{e\}|\\operatorname\{e\}", "e", t)
    t = re.sub(r"\\[dt]?binom", r"\\binom", t)
    t = _commande(t, "frac", 2, "(({0})/({1}))")
    t = _commande(t, "binom", 2, "binomial({0},{1})")
    # Racine n-ieme \sqrt[3]{x} avant la racine carree.
    while (m := re.search(r"\\sqrt\[([^\]]+)\]\{", t)):
        fin = _accolade(t, m.end() - 1)
        t = t[:m.start()] + f"(({t[m.end():fin]})**(1/({m.group(1)})))" + t[fin + 1:]
    t = _commande(t, "sqrt", 1, "sqrt({0})")
    remplacements = {
        r"\times": "*", r"\cdot": "*", r"\div": "/", r"\ln": "ln", r"\exp": "exp",
        r"\pi": "pi", r"\infty": "oo", r"\sin": "sin", r"\cos": "cos", r"\tan": "tan",
    }
    for latex, texte in remplacements.items():
        t = re.sub(re.escape(latex) + r"(?![a-zA-Z])", f" {texte} ", t)
    if re.search(r"\\[a-zA-Z]+", t):
        raise ValueError(f"commande KaTeX non traduite dans {t!r} : l'ajouter a _depuis_katex")
    return t.replace("{", "(").replace("}", ")")


def _normaliser(texte: str) -> str:
    """Ecriture de l'eleve ou du redacteur vers l'ecriture de sympy."""
    t = texte.strip()
    if "\\" in t or "$" in t or "{,}" in t:
        t = _depuis_katex(t)
    t = (t.replace("−", "-").replace("–", "-").replace("×", "*").replace("·", "*")
         .replace("÷", "/").replace("π", "pi").replace("∞", "oo").replace("²", "^2").replace("³", "^3"))
    # √2, √x, √(x+1) : la racine porte sur le nombre, la lettre ou la parenthese.
    t = re.sub(r"√\s*(\d+(?:\.\d+)?|[a-z])", r"sqrt(\1)", t)
    return t.replace("√", "sqrt")


def expr(valeur) -> sp.Expr:
    """L'expression sympy d'un texte, d'un nombre ou d'une expression.

    >>> expr("2x e^x")
    2*x*exp(x)
    """
    if isinstance(valeur, sp.Basic):
        return valeur
    if isinstance(valeur, (int, Fraction)):
        return sp.Rational(valeur)
    if isinstance(valeur, float):
        # Par son ecriture decimale : 0.1 vaut 1/10, pas 0.1000000000000000055.
        return sp.Rational(repr(valeur))
    if not isinstance(valeur, str):
        raise TypeError(f"expression illisible : {valeur!r}")
    e = parse_expr(_normaliser(valeur), local_dict=dict(_LOCAL), transformations=_TRANSFORMATIONS)
    if isinstance(e, (tuple, sp.Tuple)):
        # « 2,5 » est lu comme le couple (2, 5) : on refuse plutot que de
        # comparer un couple a un nombre.
        raise ValueError(f"virgule dans {valeur!r} : ecrire 2.5, 2{{,}}5, ou passer par nombre()")
    # La multiplication implicite (« xe^x ») coupe les noms en lettres et cree
    # des symboles sans hypothese, et un « e » qui n'est pas le nombre d'Euler :
    # on les remplace par ceux du module.
    return e.xreplace({s: _LOCAL[s.name] for s in e.free_symbols
                       if s.name in _LOCAL and _LOCAL[s.name] is not s})


def nombre(valeur) -> sp.Expr:
    """Un nombre exact : "0,25" -> 1/4, "1/3" -> 1/3, 0.1 -> 1/10, "3{,}5" -> 7/2."""
    if isinstance(valeur, str):
        valeur = valeur.strip().replace("{,}", ".").replace("\u202f", "").replace("\u00a0", "")
        valeur = re.sub(r"(?<=\d),(?=\d)", ".", valeur)
    e = expr(valeur)
    if e.free_symbols:
        raise ValueError(f"{valeur!r} n'est pas un nombre (lettres : {sorted(map(str, e.free_symbols))})")
    return e


def _var(var) -> sp.Symbol:
    return var if isinstance(var, sp.Symbol) else symbole(var)


# ---------------------------------------------------------------------------
#  Simplification et egalite de deux expressions
# ---------------------------------------------------------------------------

def simplifier(valeur) -> sp.Expr:
    """La forme simplifiee de sympy (utile pour afficher, jamais pour comparer)."""
    return sp.simplify(expr(valeur))


def _valeur_reelle(e: sp.Expr, substitution: dict) -> float | None:
    """Valeur numerique en un point, ou None si l'expression n'y est pas definie."""
    try:
        v = complex(sp.N(e.subs(substitution), 30))
    except (TypeError, ValueError, ZeroDivisionError):
        return None
    if abs(v.imag) > 1e-12 or v.real != v.real or abs(v.real) == float("inf"):
        return None
    return v.real


def egales_numeriquement(a, b, points=POINTS_ESSAI, tolerance: float = 1e-9) -> bool:
    """Vrai si a et b prennent la meme valeur en chaque point ou les deux existent.

    Plusieurs lettres : chacune recoit un point decale, pour ne pas tester
    seulement la diagonale x = y. Leve ValueError si moins de trois points
    sont utilisables : un controle qui ne teste rien ne doit pas passer.
    """
    ea, eb = expr(a), expr(b)
    lettres = sorted(ea.free_symbols | eb.free_symbols, key=str)
    utiles = 0
    for i, p in enumerate(points):
        sub = {s: points[(i + 3 * j) % len(points)] if j else p for j, s in enumerate(lettres)}
        va, vb = _valeur_reelle(ea, sub), _valeur_reelle(eb, sub)
        if va is None or vb is None:
            continue
        utiles += 1
        if abs(va - vb) > tolerance * max(1.0, abs(va), abs(vb)):
            return False
    if utiles < 3:
        raise ValueError(f"comparaison impossible : {ea} et {eb} ne sont definies ensemble qu'en {utiles} point(s)")
    return True


def egales(a, b) -> bool:
    """Vrai si les deux expressions sont egales (forme equivalente d'une reponse).

    D'abord sympy (a - b se simplifie en 0) ; s'il ne conclut pas, le controle
    numerique tranche : simplify ne sait pas toujours prouver une identite
    vraie, mais une difference en un point prouve toujours qu'elle est fausse.

    Les ensembles de definition ne sont pas compares : ln(x^2) et 2 ln(x) sont
    « egales » (elles coincident la ou les deux existent). Quand le domaine
    compte, comparer aussi `ensemble_de_definition`.
    """
    ea, eb = expr(a), expr(b)
    difference = sp.simplify(ea - eb)
    if difference == 0:
        return True
    if not difference.free_symbols:
        return bool(abs(sp.N(difference, 30)) < 1e-20)
    return egales_numeriquement(ea, eb)


def ensemble_de_definition(f, var="x") -> sp.Set:
    """L'ensemble des reels ou f est definie : ln(x) -> ]0 ; +oo[, 1/x -> ℝ prive de 0.

    Calcule par sympy comme le domaine de continuite : c'est le meme pour
    toutes les fonctions du lycee (aucune fonction definie par morceaux n'y est
    discontinue au programme).
    """
    from sympy.calculus.util import continuous_domain
    return continuous_domain(expr(f), _var(var), sp.S.Reals)


# ---------------------------------------------------------------------------
#  Derivees, primitives, integrales
# ---------------------------------------------------------------------------

def derivee(f, var="x", ordre: int = 1) -> sp.Expr:
    """La derivee de f par rapport a var (ordre 2 : derivee seconde, convexite)."""
    return sp.simplify(sp.diff(expr(f), _var(var), ordre))


def _difference_finie(f: sp.Expr, x: sp.Symbol, point: float, pas: float = 1e-6) -> float | None:
    """Derivee numerique centree, calculee par mpmath pour ne pas dependre de sp.diff."""
    g = sp.lambdify(x, f, modules="mpmath")
    mpmath.mp.dps = 30
    try:
        v = mpmath.diff(g, mpmath.mpf(point), h=mpmath.mpf(pas))
    except (ValueError, ZeroDivisionError, TypeError):
        return None
    if isinstance(v, mpmath.mpc) or not mpmath.isfinite(v):
        return None
    return float(v)


def est_derivee(fp, f, var="x") -> bool:
    """Vrai si fp est la derivee de f, prouve par sympy ET verifie en plusieurs points.

    Le second controle (difference finie, PLAN_LYCEE.md §7) ne passe pas par
    sp.diff : une erreur de sympy ou de lecture de l'ecriture ne se reporte
    pas sur les deux controles a la fois.
    """
    x = _var(var)
    ef, efp = expr(f), expr(fp)
    if not egales(sp.diff(ef, x), efp):
        return False
    utiles = 0
    for p in POINTS_ESSAI:
        attendu = _valeur_reelle(efp, {x: p})
        approche = _difference_finie(ef, x, p)
        if attendu is None or approche is None:
            continue
        utiles += 1
        if abs(attendu - approche) > 1e-6 * max(1.0, abs(attendu)):
            return False
    if utiles < 3:
        raise ValueError(f"controle numerique impossible : {ef} n'est derivable qu'en {utiles} point(s) d'essai")
    return True


def primitive(f, var="x") -> sp.Expr:
    """Une primitive de f (sans constante). Leve ValueError si sympy n'en trouve pas."""
    F = sp.integrate(expr(f), _var(var))
    if F.has(sp.Integral):
        raise ValueError(f"pas de primitive explicite pour {f!r}")
    return sp.simplify(F)


def est_primitive(F, f, var="x") -> bool:
    """Vrai si F est une primitive de f, c'est-a-dire si f est la derivee de F."""
    return est_derivee(f, F, var)


def integrale(f, a, b, var="x") -> sp.Expr:
    """La valeur exacte de l'integrale de a a b, controlee par un calcul numerique.

    Si la valeur exacte et la quadrature de mpmath different, on leve une
    erreur plutot que de rendre une valeur douteuse.
    """
    x = _var(var)
    ef, ea, eb = expr(f), expr(a), expr(b)
    exacte = sp.simplify(sp.integrate(ef, (x, ea, eb)))
    if exacte.has(sp.Integral):
        raise ValueError(f"integrale non calculable exactement : {f!r} de {a!r} a {b!r}")
    if exacte.is_finite and ea.is_finite and eb.is_finite:
        mpmath.mp.dps = 30
        g = sp.lambdify(x, ef, modules="mpmath")
        approchee = mpmath.quad(g, [mpmath.mpf(sp.N(ea, 30)), mpmath.mpf(sp.N(eb, 30))])
        if abs(float(sp.N(exacte, 30)) - float(approchee)) > 1e-8 * max(1.0, abs(float(approchee))):
            raise ArithmeticError(f"integrale exacte {exacte} et numerique {approchee} different")
    return exacte


# ---------------------------------------------------------------------------
#  Limites
# ---------------------------------------------------------------------------

def _point(valeur) -> sp.Expr:
    if isinstance(valeur, str):
        t = valeur.strip().replace("−", "-").replace(" ", "")
        if t in {"+oo", "oo", "+∞", "∞", r"+\infty", r"\infty"}:
            return sp.oo
        if t in {"-oo", "-∞", r"-\infty"}:
            return -sp.oo
    return expr(valeur)


def limite(f, point, var="x", cote: str | None = None):
    """La limite de f quand var tend vers point ("+oo", "-∞", 0, "1/2"...).

    cote : None (limite tout court), "+" (a droite, x > a) ou "-" (a gauche).
    Rend None si la limite n'existe pas (gauche et droite differentes,
    oscillation comme sin en +oo). Attention : sympy seul prend la limite a
    droite par defaut ; ici, sans cote, les deux cotes doivent coincider.
    """
    x, ef, a = _var(var), expr(f), _point(point)
    if a in (sp.oo, -sp.oo):
        direction = "-" if a == sp.oo else "+"
    else:
        direction = {"+": "+", "-": "-", None: "+-"}[cote]
    try:
        resultat = sp.limit(ef, x, a, dir=direction)
    except ValueError:
        return None
    # zoo : sympy le rend quand la limite a gauche (-oo) et a droite (+oo)
    # different, comme 1/x en 0 ; c'est une absence de limite.
    if isinstance(resultat, sp.AccumBounds) or resultat.has(sp.AccumBounds) or resultat in (sp.nan, sp.zoo):
        return None
    return resultat


# ---------------------------------------------------------------------------
#  Equations, inequations et intervalles
# ---------------------------------------------------------------------------

_RELATIONS = [("<=", sp.Le), (">=", sp.Ge), ("⩽", sp.Le), ("⩾", sp.Ge), ("≤", sp.Le), ("≥", sp.Ge),
              (r"\leqslant", sp.Le), (r"\geqslant", sp.Ge), (r"\leq", sp.Le), (r"\geq", sp.Ge),
              (r"\le", sp.Le), (r"\ge", sp.Ge), ("<", sp.Lt), (">", sp.Gt)]


def _equation(valeur) -> sp.Expr:
    """« A = B » devient A - B ; une expression seule est lue « = 0 »."""
    if isinstance(valeur, sp.Equality):
        return valeur.lhs - valeur.rhs
    if isinstance(valeur, str) and "=" in valeur:
        gauche, droite = valeur.split("=", 1)
        return expr(gauche) - expr(droite)
    return expr(valeur)


def resoudre(equation, var="x") -> sp.Set:
    """L'ensemble des solutions reelles : resoudre("x^2 = 4") == {-2, 2}."""
    return sp.solveset(_equation(equation), _var(var), domain=sp.S.Reals)


def resoudre_inequation(inequation, var="x") -> sp.Set:
    """L'ensemble des solutions reelles, en intervalles : "x^2 - 4 > 0" -> ]-oo ; -2[ U ]2 ; +oo[."""
    x = _var(var)
    if isinstance(inequation, sp.core.relational.Relational):
        relation = inequation
    else:
        # \left contient « \le » : on l'ote avant de chercher le signe.
        inequation = re.sub(r"\\(?:left|right)(?![a-zA-Z])|\$", "", inequation)
        for signe, classe in _RELATIONS:
            if signe in inequation:
                gauche, droite = inequation.split(signe, 1)
                relation = classe(expr(gauche), expr(droite))
                break
        else:
            raise ValueError(f"aucun signe d'inegalite dans {inequation!r}")
    return sp.solveset(relation, x, domain=sp.S.Reals)


def _borne(texte: str) -> sp.Expr:
    t = texte.strip().replace("−", "-").replace(" ", "")
    if t in {"+∞", "∞", "+oo", "oo", r"+\infty", r"\infty"}:
        return sp.oo
    if t in {"-∞", "-oo", r"-\infty"}:
        return -sp.oo
    return nombre(t) if re.fullmatch(r"-?\d+(?:[.,]\d+)?", t) else expr(t)


def _morceau(texte: str) -> sp.Set:
    t = texte.strip()
    if t in {"∅", r"\emptyset", r"\varnothing", "{}", r"\{\}"}:
        return sp.S.EmptySet
    if t in {"ℝ", r"\mathbb{R}", "R"}:
        return sp.S.Reals
    # ℝ privé de valeurs : « ℝ \ {1 ; 2} ».
    m = re.fullmatch(r"(?:ℝ|\\mathbb\{R\})\s*(?:\\setminus|\\backslash|\\)\s*(\\?\{.*\\?\})", t)
    if m:
        return sp.Complement(sp.S.Reals, _morceau(m.group(1)))
    m = re.fullmatch(r"\\?\{(.*?)\\?\}", t)
    if m:
        return sp.FiniteSet(*[_borne(v) for v in re.split(r"\s*;\s*", m.group(1)) if v.strip()])
    m = re.fullmatch(r"([\[\]])(.*)([\[\]])", t)
    if not m:
        raise ValueError(f"intervalle illisible : {texte!r}")
    ouvre, dedans, ferme = m.groups()
    if ";" in dedans:
        a, b = dedans.split(";", 1)
    elif dedans.count(",") == 1:
        a, b = dedans.split(",")
    else:
        raise ValueError(f"separer les bornes par « ; » : {texte!r}")
    return sp.Interval(_borne(a), _borne(b), left_open=(ouvre == "]"), right_open=(ferme == "["))


def intervalle(texte: str) -> sp.Set:
    r"""L'ensemble ecrit a la francaise : "]-∞ ; 2] ∪ [3 ; +∞[", "{-1 ; 4}", "ℝ \ {0}", "∅".

    Accepte aussi l'ecriture KaTeX (\cup, \infty, \left, \mathbb{R}).
    """
    t = re.sub(r"\\(?:left|right)(?![a-zA-Z])|\$", "", texte).replace("{,}", ",")
    morceaux = re.split(r"\s*(?:∪|\\cup)\s*|\s+U\s+", t.strip())
    return sp.Union(*[_morceau(m) for m in morceaux])


def _ecrire_nombre(v: sp.Expr) -> str:
    if v == sp.oo:
        return "+∞"
    if v == -sp.oo:
        return "−∞"
    texte = str(v).replace("sqrt", "√").replace("pi", "π").replace("**", "^").replace("*", "")
    return texte.replace("-", "−").replace(".", ",")


def intervalle_en_texte(ensemble: sp.Set) -> str:
    """L'ensemble en notation francaise, comme dans un corrige : "]−∞ ; −2[ ∪ ]2 ; +∞[."""
    if ensemble is sp.S.EmptySet:
        return "∅"
    if ensemble == sp.S.Reals:
        return "ℝ"
    if isinstance(ensemble, sp.Union):
        return " ∪ ".join(intervalle_en_texte(m) for m in ensemble.args)
    if isinstance(ensemble, sp.FiniteSet):
        return "{" + " ; ".join(_ecrire_nombre(v) for v in sorted(ensemble, key=lambda v: float(v))) + "}"
    if isinstance(ensemble, sp.Interval):
        gauche = "]" if ensemble.left_open else "["
        droite = "[" if ensemble.right_open else "]"
        return f"{gauche}{_ecrire_nombre(ensemble.start)} ; {_ecrire_nombre(ensemble.end)}{droite}"
    if isinstance(ensemble, sp.Complement) and ensemble.args[0] == sp.S.Reals:
        return "ℝ \\ " + intervalle_en_texte(ensemble.args[1])
    raise ValueError(f"ensemble sans ecriture scolaire : {ensemble}")


# ---------------------------------------------------------------------------
#  Suites
# ---------------------------------------------------------------------------

def terme(formule, rang, var="n") -> sp.Expr:
    """u(rang) pour une suite explicite : terme("3n + 2", 4) == 14."""
    return sp.simplify(expr(formule).subs(_var(var), expr(rang)))


def termes(formule, debut: int, fin: int, var="n") -> list[sp.Expr]:
    """Les termes de rang debut a fin inclus d'une suite explicite."""
    return [terme(formule, r, var) for r in range(debut, fin + 1)]


def termes_recurrence(premier, relation, nombre_de_termes: int, depart: int = 0,
                      var_u="u", var_n="n") -> list[sp.Expr]:
    """Les premiers termes d'une suite definie par recurrence.

    relation : u_{n+1} en fonction de u (le terme u_n) et de n.
    termes_recurrence(2, "3u - 1", 4) == [2, 5, 14, 41] (u_0 = 2, u_{n+1} = 3u_n - 1).
    """
    u, n = _var(var_u), _var(var_n)
    regle = expr(relation)
    valeurs = [expr(premier)]
    for r in range(depart, depart + nombre_de_termes - 1):
        valeurs.append(sp.simplify(regle.subs({u: valeurs[-1], n: r})))
    return valeurs


def somme(formule, debut, fin, var="k") -> sp.Expr:
    """La somme des termes de debut a fin inclus (fin peut etre une lettre).

    somme("k", 1, 100) == 5050 ; somme("q^k", 0, "n", var="k") donne la formule.
    """
    return sp.simplify(sp.summation(expr(formule), (_var(var), expr(debut), expr(fin))))


# ---------------------------------------------------------------------------
#  Probabilites : conditionnement, variables aleatoires, loi binomiale
# ---------------------------------------------------------------------------

def _proba(valeur) -> sp.Expr:
    p = nombre(valeur)
    if p < 0 or p > 1:
        raise ValueError(f"{valeur!r} n'est pas une probabilite")
    return p


def proba_conditionnelle(p_a_et_b, p_a) -> sp.Expr:
    """P_A(B) = P(A ∩ B) / P(A)."""
    pa = _proba(p_a)
    if pa == 0:
        raise ValueError("P(A) = 0 : P_A(B) n'est pas definie")
    return _proba(_proba(p_a_et_b) / pa)


def probabilites_totales(p_a, p_b_sachant_a, p_b_sachant_non_a) -> sp.Expr:
    """P(B) = P(A) P_A(B) + P(non A) P_{non A}(B) (arbre a deux branches)."""
    pa = _proba(p_a)
    return _proba(pa * _proba(p_b_sachant_a) + (1 - pa) * _proba(p_b_sachant_non_a))


def bayes(p_a, p_b_sachant_a, p_b_sachant_non_a) -> sp.Expr:
    """P_B(A), le conditionnement inverse, depuis le meme arbre."""
    pa = _proba(p_a)
    return proba_conditionnelle(pa * _proba(p_b_sachant_a), probabilites_totales(p_a, p_b_sachant_a, p_b_sachant_non_a))


def independants(p_a, p_b, p_a_et_b) -> bool:
    """Vrai si P(A ∩ B) = P(A) × P(B)."""
    return _proba(p_a_et_b) == _proba(p_a) * _proba(p_b)


def _loi(valeurs, probas) -> list[tuple[sp.Expr, sp.Expr]]:
    if len(valeurs) != len(probas):
        raise ValueError("autant de valeurs que de probabilites")
    loi = [(nombre(v), _proba(p)) for v, p in zip(valeurs, probas)]
    total = sum(p for _, p in loi)
    if total != 1:
        raise ValueError(f"les probabilites de la loi font {total}, pas 1")
    return loi


def esperance(valeurs, probas) -> sp.Expr:
    """E(X) = somme des x_i p_i ; leve une erreur si les p_i ne font pas 1."""
    return sp.simplify(sum(v * p for v, p in _loi(valeurs, probas)))


def variance(valeurs, probas) -> sp.Expr:
    """V(X) = E((X - E(X))²)."""
    loi = _loi(valeurs, probas)
    m = sum(v * p for v, p in loi)
    return sp.simplify(sum(p * (v - m) ** 2 for v, p in loi))


def ecart_type(valeurs, probas) -> sp.Expr:
    return sp.sqrt(variance(valeurs, probas))


def factorielle(n: int) -> int:
    return int(sp.factorial(n))


def coefficient_binomial(n: int, k: int) -> int:
    """Le nombre de combinaisons de k elements parmi n."""
    return int(sp.binomial(n, k))


def binomiale(n: int, p, k: int) -> sp.Expr:
    """P(X = k) pour X qui suit la loi binomiale B(n, p), valeur exacte."""
    p = _proba(p)
    if not 0 <= k <= n:
        return sp.Integer(0)
    return sp.binomial(n, k) * p ** k * (1 - p) ** (n - k)


def binomiale_cumulee(n: int, p, k: int) -> sp.Expr:
    """P(X ⩽ k) pour X qui suit B(n, p)."""
    return sp.Add(*[binomiale(n, p, i) for i in range(0, min(k, n) + 1)])


def binomiale_entre(n: int, p, a: int, b: int) -> sp.Expr:
    """P(a ⩽ X ⩽ b) pour X qui suit B(n, p)."""
    return sp.Add(*[binomiale(n, p, i) for i in range(max(a, 0), min(b, n) + 1)])


def esperance_binomiale(n: int, p) -> sp.Expr:
    return n * _proba(p)


def variance_binomiale(n: int, p) -> sp.Expr:
    p = _proba(p)
    return n * p * (1 - p)


# ---------------------------------------------------------------------------
#  Arrondis
# ---------------------------------------------------------------------------

def arrondi(valeur, decimales: int) -> Decimal:
    """L'arrondi scolaire (au plus proche, 5 vers le haut) d'une valeur exacte.

    Calcule sur 40 chiffres avant d'arrondir : round() de Python arrondit au
    pair et travaille sur un flottant, deux sources d'un dernier chiffre faux.
    arrondi(binomiale(10, "0.3", 2), 3) == Decimal("0.233").
    """
    exacte = Decimal(str(sp.N(expr(valeur), 40)))
    return exacte.quantize(Decimal(1).scaleb(-decimales), rounding=ROUND_HALF_UP)
