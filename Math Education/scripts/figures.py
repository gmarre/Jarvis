r"""
Figures des exercices : une description JSON en entree, un SVG en sortie.

Pourquoi des descriptions et pas des dessins. Une figure dessinee a la main (ou
par un agent, ligne par ligne) peut contredire l'enonce sans que personne ne le
voie : graduation decalee, aiguille mal placee. Ici, l'auteur decrit la figure
(« demi-droite de 0 a 10, pas de 1, point A en 7 ») et ce script la dessine. Le
rendu est donc toujours exact et homogene, et le validateur peut confronter la
description a la reponse.

Ou vivent les figures :
  - en Git : `Specifications DAG, Exos, Mindcards/content/figures/<nom>.json`,
    une description par fichier ; un exercice y renvoie par
    `"image": "figures/<nom>"` ;
  - a la publication et dans l'application : le SVG est calcule et place dans
    le champ `image` de l'exercice (contenu.exporter_app, publier.py).
    L'application l'affiche comme une image (<img>), ce qui empeche tout script
    de s'executer.

Format d'une description :
    {"type": "demi_droite", "params": {...}, "alt": "texte alternatif"}

Types disponibles et parametres : voir GENERATEURS plus bas, et la docstring de
chaque fonction `_<type>`.

Usage :
    python scripts/figures.py rendre <description.json> [-o sortie.svg]
    python scripts/figures.py apercu <dossier de descriptions> <dossier de sortie>
        (rend toutes les descriptions d'un dossier en SVG, pour les relire)
"""

from __future__ import annotations

import ast
import json
import math
import re
import sys
import unicodedata
from fractions import Fraction
from pathlib import Path

# ---------------------------------------------------------------------------
#  Charte graphique (alignee sur l'application, theme clair)
# ---------------------------------------------------------------------------

TRAIT = "#334155"
DOUX = "#94a3b8"
ACCENT = "#2563eb"
REMPLI = "#bfdbfe"
REMPLI_FORT = "#93c5fd"
POLICE = "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"

NOM_FIGURE = re.compile(r"^[A-Za-z0-9_-]+$")


class FigureInvalide(ValueError):
    """Une description qui ne peut pas etre dessinee : le message dit pourquoi."""


# ---------------------------------------------------------------------------
#  Outils
# ---------------------------------------------------------------------------

def _nombre(v, champ: str) -> Fraction:
    """Lit un nombre exact : entier, decimal ou fraction ecrite "3/4" ou "2,5"."""
    if isinstance(v, bool):
        raise FigureInvalide(f"{champ} : nombre attendu, pas un booleen")
    if isinstance(v, int):
        return Fraction(v)
    if isinstance(v, float):
        return Fraction(str(v))
    if isinstance(v, str):
        t = v.strip().replace(",", ".")
        try:
            return Fraction(t)
        except ValueError as exc:
            raise FigureInvalide(f"{champ} : « {v} » n'est pas un nombre") from exc
    raise FigureInvalide(f"{champ} : nombre attendu")


# Espace fine insecable (U+202F) entre les tranches de trois chiffres : « 4 000 »,
# comme dans les enonces. Ecrite par son code, invisible a la relecture.
ESPACE_MILLIERS = chr(0x202F)


def _milliers(entier: int) -> str:
    """12345 -> « 12 345 » (a partir de 10 000 ; 1 000 a 9 999 aussi, comme au primaire)."""
    signe = "-" if entier < 0 else ""
    chiffres = str(abs(entier))
    if len(chiffres) <= 3:
        return signe + chiffres
    tranches = []
    while chiffres:
        tranches.insert(0, chiffres[-3:])
        chiffres = chiffres[:-3]
    return signe + ESPACE_MILLIERS.join(tranches)


def _texte_nombre(x: Fraction, style: str = "auto") -> str:
    """Ecriture francaise : 4 000 ; 2,5 ; 3/4 si demande ou si non decimal."""
    if x.denominator == 1:
        return _milliers(x.numerator)
    if style == "fraction":
        return f"{x.numerator}/{x.denominator}"
    d = x.denominator
    while d % 2 == 0:
        d //= 2
    while d % 5 == 0:
        d //= 5
    if d != 1:
        return f"{x.numerator}/{x.denominator}"
    s = f"{float(x):.6f}".rstrip("0").rstrip(".")
    entiere, _, decimale = s.partition(".")
    return _milliers(int(entiere)) + ("," + decimale if decimale else "")


def _echapper(t: str) -> str:
    return t.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")


def _svg(largeur: float, hauteur: float, corps: list[str], titre: str) -> str:
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {largeur:g} {hauteur:g}" '
        f'width="{largeur:g}" height="{hauteur:g}" font-family="{POLICE}" role="img">'
        f"<title>{_echapper(titre)}</title>"
        f'<rect width="100%" height="100%" fill="#ffffff"/>'
        + "".join(corps)
        + "</svg>"
    )


BARRES_COMBINANTES = (chr(0x304), chr(0x305))


def _texte(x: float, y: float, t: str, taille: int = 14, ancre: str = "middle",
           couleur: str = TRAIT, gras: bool = False) -> str:
    poids = ' font-weight="600"' if gras else ""
    if not any(b in t for b in BARRES_COMBINANTES):
        return (f'<text x="{x:.1f}" y="{y:.1f}" font-size="{taille}" text-anchor="{ancre}" '
                f'fill="{couleur}"{poids}>{_echapper(t)}</text>')
    # Contraire d'un evenement (S̄, J̄ : lettre + barre combinante, etape 14) :
    # la barre de la police est trop fine sur un ecran peu dense, et S̄ se lisait
    # S. On ecrit les lettres seules et on trace la barre, a l'epaisseur d'un trait.
    lettres, barrees = "", []
    for c in t:
        if c in BARRES_COMBINANTES:
            if lettres:
                barrees.append(len(lettres) - 1)
        else:
            lettres += c
    w = _largeur_texte(lettres, taille)
    debut = x - (w / 2 if ancre == "middle" else w if ancre == "end" else 0)
    pas = w / max(len(lettres), 1)
    morceaux = [f'<text x="{x:.1f}" y="{y:.1f}" font-size="{taille}" text-anchor="{ancre}" '
                f'fill="{couleur}"{poids}>{_echapper(lettres)}</text>']
    # Au-dessus de la hauteur des capitales (environ 0,72 de la taille) avec un
    # blanc visible : a 0,86, la barre touchait le haut plat de T et R (T̄, R̄,
    # relecture de MM-L-04, 2 decembre 2026).
    yb = y - 0.98 * taille
    for i in barrees:
        x1, x2 = debut + pas * i + 0.12 * pas, debut + pas * (i + 1) - 0.12 * pas
        morceaux.append(f'<line x1="{x1:.1f}" y1="{yb:.1f}" x2="{x2:.1f}" y2="{yb:.1f}" '
                        f'stroke="{couleur}" stroke-width="{max(1.4, taille / 10):.1f}"/>')
    return "".join(morceaux)


def _ligne(x1, y1, x2, y2, couleur=TRAIT, epaisseur=1.5) -> str:
    return (f'<line x1="{x1:.1f}" y1="{y1:.1f}" x2="{x2:.1f}" y2="{y2:.1f}" '
            f'stroke="{couleur}" stroke-width="{epaisseur}" stroke-linecap="round"/>')


def _entier(p: dict, champ: str, mini: int, maxi: int, defaut=None) -> int:
    v = p.get(champ, defaut)
    if not isinstance(v, int) or isinstance(v, bool) or not (mini <= v <= maxi):
        raise FigureInvalide(f"{champ} : entier entre {mini} et {maxi} attendu (recu {v!r})")
    return v


# ---------------------------------------------------------------------------
#  Generateurs
# ---------------------------------------------------------------------------

def _demi_droite(p: dict) -> tuple[str, str]:
    """Demi-droite graduee.

    params :
      debut          nombre a l'origine de la graduation (defaut 0) ; s'il n'est pas
                     nul, un trait pointille a gauche montre qu'on ne voit qu'une
                     portion de la demi-droite
      pas            ecart entre deux graduations principales (defaut 1)
      graduations    nombre d'intervalles principaux affiches (2 a 20)
      sous_graduations  intervalles entre deux graduations principales (1 = aucun, max 10)
      etiquettes     "toutes", "aucune", "extremites", ou liste de valeurs a ecrire
      format         "auto" (defaut) ou "fraction" pour l'ecriture des etiquettes
      points         [{"valeur": x, "nom": "A"}] : points marques au-dessus de la droite ;
                     chaque valeur doit tomber sur une graduation (principale ou secondaire)
    """
    debut = _nombre(p.get("debut", 0), "debut")
    pas = _nombre(p.get("pas", 1), "pas")
    if pas <= 0:
        raise FigureInvalide("pas : doit etre strictement positif")
    n = _entier(p, "graduations", 2, 20)
    sous = _entier(p, "sous_graduations", 1, 10, 1)
    fmt = p.get("format", "auto")
    fin = debut + pas * n

    L, m, h = 380, 28, 96
    # Portion de demi-droite (debut non nul) : l'origine n'est pas dessinee, un
    # trait pointille le signale au lieu de laisser croire que debut est l'origine
    # (relecture du lot figures F1).
    portion = 22 if debut != 0 else 0
    utile = L - 2 * m - 14 - portion
    y = 54

    def x(v: Fraction) -> float:
        return m + portion + float((v - debut) / (fin - debut)) * utile

    corps = [_ligne(m + portion, y, L - m, y, epaisseur=2),
             f'<path d="M{L - m:.1f},{y:.1f} l-9,-5 v10 z" fill="{TRAIT}"/>']
    if portion:
        corps.append(f'<line x1="{m - 8}" y1="{y}" x2="{m + portion}" y2="{y}" stroke="{TRAIT}" '
                     f'stroke-width="2" stroke-dasharray="4 4"/>')
    for i in range(n * sous + 1):
        v = debut + pas * Fraction(i, sous)
        principal = i % sous == 0
        t = 9 if principal else 5
        corps.append(_ligne(x(v), y - t, x(v), y + t, epaisseur=1.8 if principal else 1.2))

    etiq = p.get("etiquettes", "toutes")
    if etiq == "toutes":
        valeurs = [debut + pas * k for k in range(n + 1)]
    elif etiq == "aucune":
        valeurs = []
    elif etiq == "extremites":
        valeurs = [debut, fin]
    elif isinstance(etiq, list):
        valeurs = [_nombre(v, "etiquettes") for v in etiq]
    else:
        raise FigureInvalide("etiquettes : \"toutes\", \"aucune\", \"extremites\" ou liste de valeurs")
    for v in valeurs:
        if not (debut <= v <= fin):
            raise FigureInvalide(f"etiquettes : {v} hors de la demi-droite")
        corps.append(_texte(x(v), y + 28, _texte_nombre(v, fmt), 13))

    grain = pas / sous
    noms = []
    for pt in p.get("points", []):
        v = _nombre(pt.get("valeur"), "points.valeur")
        nom = str(pt.get("nom", ""))[:3]
        if not (debut <= v <= fin):
            raise FigureInvalide(f"point {nom} : {v} hors de la demi-droite")
        if (v - debut) % grain != 0:
            raise FigureInvalide(f"point {nom} : {v} ne tombe pas sur une graduation (grain {grain})")
        corps.append(f'<circle cx="{x(v):.1f}" cy="{y:.1f}" r="4.5" fill="{ACCENT}"/>')
        corps.append(_texte(x(v), y - 16, nom, 15, couleur=ACCENT, gras=True))
        noms.append(nom)
    alt = f"Demi-droite graduée de {_texte_nombre(debut, fmt)} à {_texte_nombre(fin, fmt)}"
    if noms:
        alt += ", avec les points " + ", ".join(noms)
    return _svg(L, h, corps, alt), alt


def _regle(p: dict) -> tuple[str, str]:
    """Segment pose sur une regle graduee en centimetres (et millimetres).

    params :
      longueur_cm   longueur de la regle (5 a 15)
      segment       [debut, fin] en cm, au millimetre pres (ex. [0, 7.5])
      nom           nom du segment (ex. "AB") ; les extremites portent ses lettres
      mm            true pour les graduations en millimetres (defaut true)
    """
    L_cm = _entier(p, "longueur_cm", 5, 15)
    seg = p.get("segment")
    if not (isinstance(seg, list) and len(seg) == 2):
        raise FigureInvalide("segment : [debut, fin] en cm attendu")
    a, b = (_nombre(seg[0], "segment"), _nombre(seg[1], "segment"))
    if not (0 <= a < b <= L_cm):
        raise FigureInvalide(f"segment : doit tenir sur la regle, entre 0 et {L_cm} cm")
    if (a * 10).denominator != 1 or (b * 10).denominator != 1:
        raise FigureInvalide("segment : extremites au millimetre pres")
    mm = p.get("mm", True)
    nom = str(p.get("nom", "AB"))[:2]

    m, cm = 20, 30
    L = 2 * m + L_cm * cm
    y_seg, y_regle = 34, 54
    corps = [f'<rect x="{m - 14}" y="{y_regle}" width="{L_cm * cm + 28}" height="46" rx="4" '
             f'fill="#fef9c3" stroke="{TRAIT}" stroke-width="1.2"/>']
    for k in range(L_cm * 10 + 1):
        xk = m + k * cm / 10
        if k % 10 == 0:
            corps.append(_ligne(xk, y_regle, xk, y_regle + 16, epaisseur=1.4))
            corps.append(_texte(xk, y_regle + 31, str(k // 10), 12))
        elif mm:
            t = 10 if k % 5 == 0 else 6
            corps.append(_ligne(xk, y_regle, xk, y_regle + t, couleur=TRAIT, epaisseur=0.8))
    xa, xb = m + float(a) * cm, m + float(b) * cm
    corps.append(_ligne(xa, y_seg, xb, y_seg, couleur=ACCENT, epaisseur=3))
    for xx, lettre in ((xa, nom[0]), (xb, nom[-1])):
        corps.append(_ligne(xx, y_seg - 7, xx, y_seg + 7, couleur=ACCENT, epaisseur=2))
        corps.append(_texte(xx, y_seg - 12, lettre, 14, couleur=ACCENT, gras=True))
    alt = f"Segment {nom} posé sur une règle graduée de 0 à {L_cm} cm"
    return _svg(L, 112, corps, alt), alt


def _horloge(p: dict) -> tuple[str, str]:
    """Horloge a aiguilles.

    params :
      heures       0 a 23 (affichee modulo 12)
      minutes      0 a 59
      chiffres     "tous" (defaut), "quarts" (12, 3, 6, 9) ou "aucun"
      minutes_graduees  true pour les 60 petites graduations (defaut true)
    """
    hh = _entier(p, "heures", 0, 23)
    mn = _entier(p, "minutes", 0, 59)
    chiffres = p.get("chiffres", "tous")
    if chiffres not in ("tous", "quarts", "aucun"):
        raise FigureInvalide("chiffres : \"tous\", \"quarts\" ou \"aucun\"")
    c, r = 100, 84
    corps = [f'<circle cx="{c}" cy="{c}" r="{r}" fill="#ffffff" stroke="{TRAIT}" stroke-width="3"/>']
    for k in range(60):
        ang = math.radians(k * 6)
        grand = k % 5 == 0
        if not grand and not p.get("minutes_graduees", True):
            continue
        r1 = r - (10 if grand else 5)
        corps.append(_ligne(c + r1 * math.sin(ang), c - r1 * math.cos(ang),
                            c + (r - 2) * math.sin(ang), c - (r - 2) * math.cos(ang),
                            epaisseur=2 if grand else 1))
    # Les aiguilles d'abord, les chiffres ensuite, par-dessus et cernes de
    # blanc : la grande aiguille peut aller jusqu'aux petits traits (lecture a
    # la minute) sans jamais cacher un chiffre. Version precedente : aiguille
    # raccourcie pour epargner les chiffres, illisible a la minute (relecture
    # du lot figures F4).
    a_h = math.radians(((hh % 12) + mn / 60) * 30)
    a_m = math.radians(mn * 6)
    corps.append(_ligne(c, c, c + 40 * math.sin(a_h), c - 40 * math.cos(a_h), epaisseur=6))
    corps.append(_ligne(c, c, c + (r - 4) * math.sin(a_m), c - (r - 4) * math.cos(a_m),
                        couleur=ACCENT, epaisseur=2.5))
    for h in range(1, 13):
        if chiffres == "aucun" or (chiffres == "quarts" and h % 3):
            continue
        ang = math.radians(h * 30)
        x, y = c + (r - 20) * math.sin(ang), c - (r - 20) * math.cos(ang) + 5
        corps.append(f'<text x="{x:.1f}" y="{y:.1f}" font-size="15" text-anchor="middle" fill="{TRAIT}" '
                     f'stroke="#ffffff" stroke-width="4" stroke-linejoin="round" paint-order="stroke">{h}</text>')
    corps.append(f'<circle cx="{c}" cy="{c}" r="5" fill="{TRAIT}"/>')
    alt = "Horloge à aiguilles"
    return _svg(200, 200, corps, alt), alt


# Pictogrammes du plan de la classe (G001, CP) : un enfant qui commence a
# lire reconnait la porte avant de dechiffrer « porte » (A5, 25 octobre 2026).
# Chacun tient dans un carre de 18 px centre en (x, y).
def _picto(nom: str, x: float, y: float) -> str:
    bois, contour = "#c08a5a", f'stroke="{TRAIT}" stroke-width="1.2"'
    formes = {
        "porte": [f'<rect x="{x - 6}" y="{y - 9}" width="12" height="18" rx="1" fill="#d6a46b" {contour}/>',
                  f'<circle cx="{x + 3}" cy="{y + 1}" r="1.4" fill="{TRAIT}"/>'],
        "armoire": [f'<rect x="{x - 8}" y="{y - 9}" width="16" height="18" rx="1" fill="{bois}" {contour}/>',
                    f'<line x1="{x}" y1="{y - 9}" x2="{x}" y2="{y + 9}" {contour}/>',
                    f'<circle cx="{x - 2}" cy="{y}" r="1.2" fill="{TRAIT}"/>',
                    f'<circle cx="{x + 2}" cy="{y}" r="1.2" fill="{TRAIT}"/>'],
        "tableau": [f'<rect x="{x - 9}" y="{y - 7}" width="18" height="13" fill="#166534" {contour}/>',
                    f'<path d="M{x - 6},{y - 2} q2,-3 4,0 t4,0" fill="none" stroke="#ffffff" stroke-width="1.2"/>',
                    f'<line x1="{x - 6}" y1="{y + 8}" x2="{x + 6}" y2="{y + 8}" {contour}/>'],
        "tapis": [f'<rect x="{x - 7}" y="{y - 5}" width="14" height="10" fill="#f472b6" {contour}/>',
                  f'<rect x="{x - 4}" y="{y - 2}" width="8" height="4" fill="#fbcfe8"/>']
                 + [f'<line x1="{x + sx * 7}" y1="{y - 4 + 2 * k}" x2="{x + sx * 9}" y2="{y - 4 + 2 * k}" '
                    f'stroke="{TRAIT}" stroke-width="1"/>' for sx in (-1, 1) for k in range(5)],
        "evier": [f'<path d="M{x - 8},{y} h16 v4 q0,4 -4,4 h-8 q-4,0 -4,-4 z" fill="#cbd5e1" {contour}/>',
                  f'<path d="M{x - 1},{y} v-7 h5 v2" fill="none" stroke="{TRAIT}" stroke-width="1.8"/>'],
        "aquarium": [f'<rect x="{x - 9}" y="{y - 7}" width="18" height="14" fill="#7dd3fc" {contour}/>',
                     f'<ellipse cx="{x - 1}" cy="{y + 1}" rx="4" ry="2.5" fill="#f97316"/>',
                     f'<path d="M{x + 3},{y + 1} l4,-3 v6 z" fill="#f97316"/>'],
        "eleve": [f'<path d="M{x - 6},{y + 9} v-4 q0,-5 6,-5 q6,0 6,5 v4 z" fill="#60a5fa" {contour}/>',
                  f'<circle cx="{x}" cy="{y - 5}" r="4" fill="#fcd34d" {contour}/>'],
        "arbre": [f'<rect x="{x - 1.5}" y="{y + 1}" width="3" height="8" fill="#92400e"/>',
                  f'<circle cx="{x}" cy="{y - 3}" r="6.5" fill="#22c55e" {contour}/>'],
        "banc": [f'<rect x="{x - 9}" y="{y - 6}" width="18" height="3" fill="{bois}" {contour}/>',
                 f'<rect x="{x - 9}" y="{y}" width="18" height="3" fill="{bois}" {contour}/>',
                 f'<line x1="{x - 7}" y1="{y + 3}" x2="{x - 7}" y2="{y + 8}" stroke="{TRAIT}" stroke-width="1.6"/>',
                 f'<line x1="{x + 7}" y1="{y + 3}" x2="{x + 7}" y2="{y + 8}" stroke="{TRAIT}" stroke-width="1.6"/>'],
        "fleurs": [f'<line x1="{x + dx}" y1="{y - 2}" x2="{x + dx / 2}" y2="{y + 9}" stroke="#15803d" stroke-width="1.5"/>'
                   for dx in (-5, 0, 5)]
                  + [f'<circle cx="{x + dx}" cy="{y - 4}" r="3.2" fill="{c}" {contour}/>'
                     for dx, c in ((-5, "#f43f5e"), (0, "#facc15"), (5, "#a855f7"))],
        "bureau": [f'<rect x="{x - 9}" y="{y - 4}" width="18" height="4" fill="{bois}" {contour}/>',
                   f'<rect x="{x + 2}" y="{y}" width="6" height="8" fill="{bois}" {contour}/>',
                   f'<line x1="{x - 7}" y1="{y}" x2="{x - 7}" y2="{y + 8}" stroke="{TRAIT}" stroke-width="1.6"/>'],
        "piano": [f'<rect x="{x - 9}" y="{y - 6}" width="18" height="12" fill="#ffffff" {contour}/>']
                 + [f'<line x1="{x - 9 + 3 * k}" y1="{y - 6}" x2="{x - 9 + 3 * k}" y2="{y + 6}" stroke="{TRAIT}" '
                    f'stroke-width="0.8"/>' for k in range(1, 6)]
                 + [f'<rect x="{x - 7 + 3 * k}" y="{y - 6}" width="2" height="7" fill="{TRAIT}"/>' for k in (0, 1, 3, 4)],
    }
    if nom not in formes:
        raise FigureInvalide(f"picto « {nom} » inconnu ; connus : {', '.join(sorted(formes))}")
    return "".join(formes[nom])


def _quadrillage(p: dict) -> tuple[str, str]:
    """Quadrillage avec des surfaces coloriees.

    params :
      colonnes, lignes   taille du quadrillage (2 a 16, 2 a 12)
      formes   [{"rectangle": [colonne, ligne, largeur, hauteur], "nom": "A"}
                ou {"cases": [[colonne, ligne], ...], "nom": "B"}]
               (colonne et ligne partent de 0, en haut a gauche)
      legende  texte court sous le quadrillage (ex. "1 carreau = 1 cm²")
      axe      [[x1, y1], [x2, y2]] : axe de symetrie en tirets, d'un noeud a un
               autre (x, y comptes en carreaux depuis le coin haut gauche) ;
               vertical, horizontal ou en diagonale
      points   {"A": [x, y]} : points marques aux noeuds du quadrillage
      lettres  [{"case": [colonne, ligne], "texte": "B"}] : texte court dans une case
      robot    {"case": [colonne, ligne], "direction": "haut" | "bas" | "gauche" | "droite"}
      chemin   [[colonne, ligne], ...] : cases voisines parcourues, de la premiere
               a la derniere (fleche a l'arrivee)
      Le nom d'une forme peut aller jusqu'a 10 caracteres (plan d'une classe).
      Plan du CP : "picto" dans une forme (porte, armoire, tableau, tapis, evier,
      aquarium, eleve, arbre, banc, fleurs, bureau, piano) dessine l'objet dans
      la forme et ecrit son nom dans la rangee du dessous ("nom_place":
      "dessus" pour celle du dessus) ; refus si le nom tombe sur une autre forme
      ou sur une lettre.
    """
    nc = _entier(p, "colonnes", 2, 16)
    nl = _entier(p, "lignes", 2, 12)
    s, m = 22, 14
    L, H = 2 * m + nc * s, 2 * m + nl * s
    legende = str(p.get("legende", ""))[:60]
    H_tot = H + (24 if legende else 0)
    corps = []
    couleurs = [REMPLI_FORT, "#fde68a", "#bbf7d0", "#fecaca"]
    occupees: set[tuple[int, int]] = set()
    noms_formes: list[str] = []
    noms_sous_picto: list[tuple[int, str, float, int]] = []
    for i, f in enumerate(p.get("formes", [])):
        cases: list[tuple[int, int]] = []
        if "rectangle" in f:
            cx, cy, w, h = f["rectangle"]
            cases = [(cx + a, cy + b) for a in range(w) for b in range(h)]
        else:
            cases = [tuple(cc) for cc in f.get("cases", [])]
        if not cases:
            raise FigureInvalide(f"forme {i + 1} : aucune case")
        for cx, cy in cases:
            if not (0 <= cx < nc and 0 <= cy < nl):
                raise FigureInvalide(f"forme {i + 1} : case ({cx}, {cy}) hors du quadrillage")
            if (cx, cy) in occupees:
                raise FigureInvalide(f"forme {i + 1} : case ({cx}, {cy}) deja coloriee")
            occupees.add((cx, cy))
            corps.append(f'<rect x="{m + cx * s}" y="{m + cy * s}" width="{s}" height="{s}" '
                         f'fill="{couleurs[i % len(couleurs)]}"/>')
        if f.get("picto"):
            mx = sum(c[0] for c in cases) / len(cases)
            my = sum(c[1] for c in cases) / len(cases)
            noms_formes.append(_picto(str(f["picto"]), m + (mx + 0.5) * s, m + (my + 0.5) * s))
            if f.get("nom"):
                place = f.get("nom_place", "dessous")
                if place not in ("dessous", "dessus"):
                    raise FigureInvalide(f"forme {i + 1} : nom_place \"dessous\" ou \"dessus\"")
                rangee = max(c[1] for c in cases) + 1 if place == "dessous" else min(c[1] for c in cases) - 1
                noms_sous_picto.append((i, str(f["nom"])[:10], mx, rangee))
        elif f.get("nom"):
            mx = sum(c[0] for c in cases) / len(cases)
            my = sum(c[1] for c in cases) / len(cases)
            # Nom ecrit apres les lignes, avec un liseré blanc : un trait au
            # milieu d'un mot gene l'eleve de CP qui dechiffre lettre a lettre
            # (relecture 4b L1). 14 px s'il tient dans la forme, 12 sinon.
            nom_forme = str(f["nom"])[:10]
            largeur_forme = (max(c[0] for c in cases) - min(c[0] for c in cases) + 1) * s
            taille = 14 if len(nom_forme) * 8.5 <= largeur_forme else 12
            noms_formes.append(_texte(m + (mx + 0.5) * s, m + (my + 0.5) * s + 5, nom_forme, taille, gras=True)
                               .replace("<text ", '<text stroke="#ffffff" stroke-width="3" paint-order="stroke" ', 1))
    cases_lettres = {tuple(item.get("case", [])) for item in p.get("lettres", [])}
    for i, nom_forme, mx, rangee in noms_sous_picto:
        if not 0 <= rangee < nl:
            raise FigureInvalide(f"forme {i + 1} : pas de rangee pour ecrire « {nom_forme} » (nom_place)")
        # 7 px par caractere en 12 px : les cases que le nom recouvre.
        x_centre = (mx + 0.5) * s
        debut, fin = x_centre - 3.5 * len(nom_forme), x_centre + 3.5 * len(nom_forme)
        if debut < -m or fin > nc * s + m:
            raise FigureInvalide(f"forme {i + 1} : « {nom_forme} » deborde du quadrillage")
        for col in range(max(0, int(debut // s)), min(nc, int(fin // s) + 1)):
            if (col, rangee) in occupees or (col, rangee) in cases_lettres:
                raise FigureInvalide(f"forme {i + 1} : « {nom_forme} » tombe sur la case ({col}, {rangee}), deja prise")
        noms_formes.append(_texte(m + x_centre, m + (rangee + 0.5) * s + 4, nom_forme, 12, gras=True)
                           .replace("<text ", '<text stroke="#ffffff" stroke-width="3" paint-order="stroke" ', 1))
    for k in range(nc + 1):
        corps.append(_ligne(m + k * s, m, m + k * s, m + nl * s, couleur=DOUX, epaisseur=1))
    for k in range(nl + 1):
        corps.append(_ligne(m, m + k * s, m + nc * s, m + k * s, couleur=DOUX, epaisseur=1))
    corps += noms_formes

    def noeud(xy, champ):
        if not (isinstance(xy, list) and len(xy) == 2 and all(isinstance(v, int) for v in xy)):
            raise FigureInvalide(f"{champ} : [x, y] entiers attendus")
        if not (0 <= xy[0] <= nc and 0 <= xy[1] <= nl):
            raise FigureInvalide(f"{champ} : {xy} hors du quadrillage")
        return m + xy[0] * s, m + xy[1] * s

    def case(cl, champ):
        if not (isinstance(cl, list) and len(cl) == 2 and all(isinstance(v, int) for v in cl)):
            raise FigureInvalide(f"{champ} : [colonne, ligne] entiers attendus")
        if not (0 <= cl[0] < nc and 0 <= cl[1] < nl):
            raise FigureInvalide(f"{champ} : case {cl} hors du quadrillage")
        return m + (cl[0] + 0.5) * s, m + (cl[1] + 0.5) * s

    if "axe" in p:
        de, a = p["axe"]
        (x1, y1), (x2, y2) = noeud(de, "axe"), noeud(a, "axe")
        dx, dy = abs(de[0] - a[0]), abs(de[1] - a[1])
        if not (dx == 0 or dy == 0 or dx == dy) or (dx, dy) == (0, 0):
            raise FigureInvalide("axe : vertical, horizontal ou en diagonale")
        corps.append(f'<line x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}" stroke="{ACCENT}" stroke-width="2.2"  stroke-dasharray="6 4"/>')
    chemin = p.get("chemin", [])
    if chemin:
        centres = [case(c, "chemin") for c in chemin]
        for c1, c2 in zip(chemin, chemin[1:]):
            if abs(c1[0] - c2[0]) + abs(c1[1] - c2[1]) != 1:
                raise FigureInvalide(f"chemin : {c1} et {c2} ne sont pas voisines")
        trace = " ".join(f"{x:.1f},{y:.1f}" for x, y in centres)
        corps.append(f'<polyline points="{trace}" fill="none" stroke="{ACCENT}" stroke-width="2.5"  stroke-linejoin="round" stroke-linecap="round"/>')
        if len(centres) > 1:
            (xa, ya), (xb, yb) = centres[-2], centres[-1]
            ux, uy = (xb - xa) / s, (yb - ya) / s
            corps.append(f'<path d="M{xb:.1f},{yb:.1f} l{-ux * 8 - uy * 5:.1f},{-uy * 8 + ux * 5:.1f}  l{uy * 10:.1f},{-ux * 10:.1f} z" fill="{ACCENT}"/>')
    for item in p.get("lettres", []):
        x, y = case(item.get("case"), "lettres")
        corps.append(_texte(x, y + 5, str(item.get("texte", ""))[:3], 13, gras=True))
    if "robot" in p:
        rb = p["robot"]
        x, y = case(rb.get("case"), "robot")
        sens = {"haut": (0, -1), "bas": (0, 1), "gauche": (-1, 0), "droite": (1, 0)}
        if rb.get("direction") not in sens:
            raise FigureInvalide("robot.direction : haut, bas, gauche ou droite")
        ux, uy = sens[rb["direction"]]
        k = s * 0.42
        pointe = (x + ux * k, y + uy * k)
        g = (x - ux * k * 0.7 - uy * k * 0.8, y - uy * k * 0.7 + ux * k * 0.8)
        d = (x - ux * k * 0.7 + uy * k * 0.8, y - uy * k * 0.7 - ux * k * 0.8)
        corps.append(f'<polygon points="{pointe[0]:.1f},{pointe[1]:.1f} {g[0]:.1f},{g[1]:.1f} {d[0]:.1f},{d[1]:.1f}"  fill="#f59e0b" stroke="{TRAIT}" stroke-width="1.2"/>')
    for nom, xy in p.get("points", {}).items():
        x, y = noeud(xy, f"points.{nom}")
        corps.append(_ligne(x - 4, y - 4, x + 4, y + 4, epaisseur=1.6))
        corps.append(_ligne(x - 4, y + 4, x + 4, y - 4, epaisseur=1.6))
        corps.append(_texte(min(x + 9, L - 6), max(y - 6, 12), str(nom)[:3], 13, gras=True))
    if legende:
        corps.append(_texte(L / 2, H + 14, legende, 13))
    alt = f"Quadrillage de {nc} carreaux sur {nl}, avec des surfaces coloriées"
    return _svg(L, H_tot, corps, alt), alt


def _partage(p: dict) -> tuple[str, str]:
    """Une unite partagee en parts egales, dont certaines sont coloriees.

    params :
      forme      "rectangle" (defaut), "disque" ou "bande" (rectangle allonge)
      parts      nombre de parts egales (2 a 12)
      coloriees  nombre de parts coloriees (0 a parts), ou liste de leurs rangs (0 = premiere)
    """
    forme = p.get("forme", "rectangle")
    n = _entier(p, "parts", 2, 12)
    col = p.get("coloriees", 0)
    if isinstance(col, int) and not isinstance(col, bool):
        if not 0 <= col <= n:
            raise FigureInvalide("coloriees : entre 0 et le nombre de parts")
        rangs = set(range(col))
    elif isinstance(col, list) and all(isinstance(k, int) and 0 <= k < n for k in col):
        rangs = set(col)
    else:
        raise FigureInvalide("coloriees : nombre de parts, ou liste de rangs")
    corps = []
    if forme in ("rectangle", "bande"):
        W, H = (320, 60) if forme == "bande" else (240, 120)
        m = 16
        for k in range(n):
            corps.append(f'<rect x="{m + k * W / n:.1f}" y="{m}" width="{W / n:.1f}" height="{H}" '
                         f'fill="{REMPLI_FORT if k in rangs else "#ffffff"}" stroke="{TRAIT}" stroke-width="1.6"/>')
        L, Ht = W + 2 * m, H + 2 * m
    elif forme == "disque":
        c, r = 90, 74
        if n == 1:
            raise FigureInvalide("parts : au moins 2")
        for k in range(n):
            a1, a2 = 2 * math.pi * k / n, 2 * math.pi * (k + 1) / n
            x1, y1 = c + r * math.sin(a1), c - r * math.cos(a1)
            x2, y2 = c + r * math.sin(a2), c - r * math.cos(a2)
            grand = 1 if (a2 - a1) > math.pi else 0
            corps.append(f'<path d="M{c},{c} L{x1:.2f},{y1:.2f} A{r},{r} 0 {grand} 1 {x2:.2f},{y2:.2f} Z" '
                         f'fill="{REMPLI_FORT if k in rangs else "#ffffff"}" stroke="{TRAIT}" stroke-width="1.6"/>')
        L = Ht = 180
    else:
        raise FigureInvalide("forme : \"rectangle\", \"bande\" ou \"disque\"")
    alt = f"{'Disque' if forme == 'disque' else 'Rectangle'} partagé en {n} parts égales, {len(rangs)} coloriée(s)"
    return _svg(L, Ht, corps, alt), alt


def _bandes(p: dict) -> tuple[str, str]:
    """Plusieurs partages d'une meme unite : des bandes de meme longueur, superposees.

    Sert a comparer des fractions d'un meme tout (programme de CE1 : « deux
    partages distincts d'un meme tout »).

    params :
      bandes   liste de 2 a 4 bandes : {"parts": n (2 a 12),
               "coloriees": nombre ou liste de rangs, "nom": "A" (facultatif)}
    """
    bandes = p.get("bandes")
    if not isinstance(bandes, list) or not 2 <= len(bandes) <= 4:
        raise FigureInvalide("bandes : liste de 2 a 4 bandes")
    W, H, m, ecart, marge_nom = 300, 40, 14, 14, 26
    corps = []
    for i, b in enumerate(bandes):
        if not isinstance(b, dict):
            raise FigureInvalide(f"bande {i + 1} : objet attendu")
        n = _entier(b, "parts", 2, 12)
        col = b.get("coloriees", 0)
        if isinstance(col, int) and not isinstance(col, bool):
            if not 0 <= col <= n:
                raise FigureInvalide(f"bande {i + 1} : coloriees entre 0 et le nombre de parts")
            rangs = set(range(col))
        elif isinstance(col, list) and all(isinstance(k, int) and 0 <= k < n for k in col):
            rangs = set(col)
        else:
            raise FigureInvalide(f"bande {i + 1} : coloriees, nombre de parts ou liste de rangs")
        y = m + i * (H + ecart)
        x0 = m + marge_nom
        for k in range(n):
            corps.append(f'<rect x="{x0 + k * W / n:.1f}" y="{y}" width="{W / n:.1f}" height="{H}" '
                         f'fill="{REMPLI_FORT if k in rangs else "#ffffff"}" stroke="{TRAIT}" stroke-width="1.6"/>')
        if b.get("nom"):
            corps.append(_texte(m + 8, y + H / 2 + 5, str(b["nom"])[:2], 15, gras=True))
    L = 2 * m + marge_nom + W
    Ht = 2 * m + len(bandes) * H + (len(bandes) - 1) * ecart
    alt = f"{len(bandes)} bandes de même longueur, partagées en parts égales"
    return _svg(L, Ht, corps, alt), alt


def _accolade(x1: float, x2: float, y: float, h: float) -> str:
    """Accolade horizontale de x1 a x2 ; y est le pied, la pointe est a y - h
    (h > 0 : pointe vers le haut ; h < 0 : vers le bas)."""
    r = min(8.0, (x2 - x1) / 4)
    xm, ym = (x1 + x2) / 2, y - h / 2
    d = (f"M{x1:.1f},{y:.1f} Q{x1:.1f},{ym:.1f} {x1 + r:.1f},{ym:.1f} L{xm - r:.1f},{ym:.1f} "
         f"Q{xm:.1f},{ym:.1f} {xm:.1f},{y - h:.1f} Q{xm:.1f},{ym:.1f} {xm + r:.1f},{ym:.1f} "
         f"L{x2 - r:.1f},{ym:.1f} Q{x2:.1f},{ym:.1f} {x2:.1f},{y:.1f}")
    return (f'<path d="{d}" fill="none" stroke="{ACCENT}" stroke-width="1.6" '
            f'stroke-linecap="round" stroke-linejoin="round"/>')


def _modele_barres(p: dict) -> tuple[str, str]:
    """Modele en barres (methode de Singapour, etape A7) : chaque quantite est
    un rectangle de longueur donnee, partage ou non en morceaux egaux ; une
    accolade porte une valeur (« 35 billes ») ou l'inconnue (« ? »).

    Les longueurs sont proportionnelles aux valeurs donnees, alignees a gauche :
    deux barres de meme longueur sont dessinees egales, une barre de longueur 3
    et une de longueur 5 montrent l'ecart reel (la figure ne trompe pas l'oeil).

    params :
      barres     liste de 1 a 4 barres : {
                   "longueur": nombre > 0 (defaut 1 ; relatif, la plus longue
                               occupe toute la largeur),
                   "parts": morceaux egaux (1 a 20, defaut 1),
                   "morceaux": a la place de "parts", la longueur relative de
                               chaque morceau, pour des morceaux inegaux mis bout a
                               bout (x + 14 = 39 : [25, 14]) ; 1 a 20 morceaux ; la
                               longueur de la barre vaut alors leur somme par defaut
                               (R8, 24 novembre 2026),
                   "coloriees": nombre de morceaux colories ou liste de rangs,
                   "nom": nom a gauche (8 caracteres au plus : « A », « Léa »),
                   "textes": liste d'un texte par morceau (null pour rien ;
                             6 caracteres au plus : « 7 », « ? »)}
      accolades  liste de 0 a 6 accolades : {
                   "barre": rang de la barre (0 = premiere, defaut 0),
                   "de", "a": premier morceau couvert et morceau de fin exclu
                              (defaut : toute la barre),
                   "texte": valeur ecrite (16 caracteres au plus : « 35 billes », « ? »),
                   "cote": "haut" (defaut) ou "bas"}
    """
    barres = p.get("barres")
    if not isinstance(barres, list) or not 1 <= len(barres) <= 4:
        raise FigureInvalide("barres : liste de 1 a 4 barres")
    accolades = p.get("accolades", [])
    if not isinstance(accolades, list) or len(accolades) > 6:
        raise FigureInvalide("accolades : liste de 0 a 6 accolades")

    lues = []
    for i, b in enumerate(barres):
        if not isinstance(b, dict):
            raise FigureInvalide(f"barre {i + 1} : objet attendu")
        morceaux = b.get("morceaux")
        if morceaux is not None:
            if "parts" in b:
                raise FigureInvalide(f"barre {i + 1} : parts ou morceaux, pas les deux")
            if not isinstance(morceaux, list) or not 1 <= len(morceaux) <= 20:
                raise FigureInvalide(f"barre {i + 1} : morceaux, liste de 1 a 20 longueurs")
            morceaux = [_nombre(x, f"barre {i + 1} : morceau") for x in morceaux]
            if any(x <= 0 for x in morceaux):
                raise FigureInvalide(f"barre {i + 1} : longueur de morceau strictement positive attendue")
        if "longueur" in b or not morceaux:
            longueur = _nombre(b.get("longueur", 1), f"barre {i + 1} : longueur")
        else:
            longueur = sum(morceaux)
        if longueur <= 0:
            raise FigureInvalide(f"barre {i + 1} : longueur strictement positive attendue")
        n = len(morceaux) if morceaux else _entier(b, "parts", 1, 20, defaut=1)
        col = b.get("coloriees", 0)
        if isinstance(col, int) and not isinstance(col, bool):
            if not 0 <= col <= n:
                raise FigureInvalide(f"barre {i + 1} : coloriees entre 0 et le nombre de parts")
            rangs = set(range(col))
        elif isinstance(col, list) and all(isinstance(k, int) and not isinstance(k, bool) and 0 <= k < n for k in col):
            rangs = set(col)
        else:
            raise FigureInvalide(f"barre {i + 1} : coloriees, nombre de parts ou liste de rangs")
        nom = b.get("nom")
        if nom is not None and (not isinstance(nom, str) or not 1 <= len(nom) <= 8):
            raise FigureInvalide(f"barre {i + 1} : nom de 1 a 8 caracteres")
        textes = b.get("textes")
        if textes is not None:
            if not isinstance(textes, list) or len(textes) != n:
                raise FigureInvalide(f"barre {i + 1} : textes, un par morceau ({n} attendus)")
            for t in textes:
                if t is not None and (not isinstance(t, str) or not 1 <= len(t) <= 6):
                    raise FigureInvalide(f"barre {i + 1} : texte de morceau de 1 a 6 caracteres, ou null")
        lues.append({"longueur": longueur, "parts": n, "rangs": rangs, "nom": nom, "textes": textes or [None] * n,
                     "poids": morceaux or [1.0] * n})

    acc_lues = []
    for j, a in enumerate(accolades):
        if not isinstance(a, dict):
            raise FigureInvalide(f"accolade {j + 1} : objet attendu")
        k = _entier(a, "barre", 0, len(lues) - 1, defaut=0)
        n = lues[k]["parts"]
        de = _entier(a, "de", 0, n - 1, defaut=0)
        fin = _entier(a, "a", de + 1, n, defaut=n)
        texte = a.get("texte")
        if not isinstance(texte, str) or not 1 <= len(texte) <= 16:
            raise FigureInvalide(f"accolade {j + 1} : texte de 1 a 16 caracteres attendu")
        cote = a.get("cote", "haut")
        if cote not in ("haut", "bas"):
            raise FigureInvalide(f"accolade {j + 1} : cote \"haut\" ou \"bas\"")
        acc_lues.append({"barre": k, "de": de, "a": fin, "texte": texte, "cote": cote})

    # Mise en page : 360 px de large au plus, pour rester lisible sur telephone
    # sans reduction ; la marge gauche suit le plus long nom.
    m, H, ecart, haut_acc, taille = 14, 36, 12, 14, 14
    noms = [b["nom"] for b in lues if b["nom"]]
    marge_nom = (max(_largeur_texte(t, 15) for t in noms) + 10) if noms else 0
    x0 = m + marge_nom
    W = 360 - 2 * m - marge_nom
    plus_longue = max(b["longueur"] for b in lues)
    for b in lues:
        b["largeur"] = float(W * b["longueur"] / plus_longue)
        total = sum(b["poids"])
        bords = [0.0]
        for w in b["poids"]:
            bords.append(bords[-1] + b["largeur"] * w / total)
        b["bords"] = bords
        if min(bords[r + 1] - bords[r] for r in range(b["parts"])) < 14:
            raise FigureInvalide("morceaux de moins de 14 px : barre trop courte ou trop de parts")

    place_acc = haut_acc + 4 + taille + 2  # accolade, puis son texte
    y = m
    for k, b in enumerate(lues):
        if any(a["barre"] == k and a["cote"] == "haut" for a in acc_lues):
            y += place_acc
        b["y"] = y
        y += H
        if any(a["barre"] == k and a["cote"] == "bas" for a in acc_lues):
            y += place_acc
        y += ecart
    Ht = y - ecart + m
    L = 360

    corps = []
    for k, b in enumerate(lues):
        for r in range(b["parts"]):
            x = x0 + b["bords"][r]
            pas = b["bords"][r + 1] - b["bords"][r]
            corps.append(f'<rect x="{x:.1f}" y="{b["y"]:.1f}" width="{pas:.1f}" height="{H}" '
                         f'fill="{REMPLI_FORT if r in b["rangs"] else "#ffffff"}" stroke="{TRAIT}" stroke-width="1.6"/>')
            t = b["textes"][r]
            if t:
                if _largeur_texte(t, taille) + 4 > pas:
                    raise FigureInvalide(f"barre {k + 1} : texte « {t} » plus large que son morceau")
                corps.append(_texte(x + pas / 2, b["y"] + H / 2 + 5, t, taille, gras=True))
        if b["nom"]:
            corps.append(_texte(m, b["y"] + H / 2 + 5, b["nom"], 15, ancre="start", gras=True))

    boites: list[tuple] = []
    for j, a in enumerate(acc_lues):
        b = lues[a["barre"]]
        x1 = x0 + b["bords"][a["de"]] + 2
        x2 = x0 + b["bords"][a["a"]] - 2
        if a["cote"] == "haut":
            pied = b["y"] - 3
            corps.append(_accolade(x1, x2, pied, haut_acc))
            ty = pied - haut_acc - 5
        else:
            pied = b["y"] + H + 3
            corps.append(_accolade(x1, x2, pied, -haut_acc))
            ty = pied + haut_acc + 4 + taille - 2
        w = _largeur_texte(a["texte"], taille)
        tx = min(max((x1 + x2) / 2, w / 2 + 2), L - w / 2 - 2)
        boite = (tx - w / 2, ty - taille, tx + w / 2, ty + 2)
        for autre in boites:
            if _se_touchent(boite, autre):
                raise FigureInvalide(f"accolade {j + 1} : son texte chevauche celui d'une autre accolade")
        # Deux accolades du meme cote d'une barre ne se recouvrent pas.
        for autre in acc_lues[:j]:
            if (autre["barre"], autre["cote"]) == (a["barre"], a["cote"]) and autre["de"] < a["a"] and a["de"] < autre["a"]:
                raise FigureInvalide(f"accolade {j + 1} : recouvre une autre accolade du meme cote de la barre")
        boites.append(boite)
        corps.append(_texte(tx, ty, a["texte"], taille, couleur=ACCENT, gras=True))

    morceaux = []
    for k, b in enumerate(lues):
        nom = b["nom"] or f"barre {k + 1}"
        inegaux = len(set(b["poids"])) > 1
        morceaux.append(f"{nom} en {b['parts']} morceau{'x' if b['parts'] > 1 else ''}{' inégaux' if inegaux else ''}")
    alt = "Modèle en barres : " + " ; ".join(morceaux)
    if acc_lues:
        alt += " ; accolades : " + ", ".join(f"« {a['texte']} »" for a in acc_lues)
    return _svg(L, Ht, corps, alt), alt


def _monnaie(p: dict) -> tuple[str, str]:
    """Pieces et billets en euros, dessin schematique (pas une reproduction).

    params :
      elements   liste de valeurs en euros (nombres) ; les valeurs inferieures a
                 5 sont des pieces, a partir de 5 des billets. Valeurs admises :
                 0.01 0.02 0.05 0.1 0.2 0.5 1 2 5 10 20 50 100 200.
    """
    admis = {Fraction(v) for v in ("0.01", "0.02", "0.05", "0.1", "0.2", "0.5", "1", "2",
                                   "5", "10", "20", "50", "100", "200")}
    elts = p.get("elements")
    if not isinstance(elts, list) or not 1 <= len(elts) <= 12:
        raise FigureInvalide("elements : liste de 1 a 12 valeurs")
    valeurs = [_nombre(v, "elements") for v in elts]
    for v in valeurs:
        if v not in admis:
            raise FigureInvalide(f"elements : {v} n'est pas une piece ni un billet en euros")
    billets = sorted([v for v in valeurs if v >= 5], reverse=True)
    pieces = sorted([v for v in valeurs if v < 5], reverse=True)
    # Au plus 3 billets ou 6 pieces par rangee : une figure plus large que 344 px
    # est reduite sur un telephone (colonne de 328 px), et la valeur ecrite sur
    # une piece, l'information a lire, tombait a 9 px (relecture du lot figures F2).
    corps, y = [], 12
    largeur = 0
    for i, v in enumerate(billets):
        if i and i % 3 == 0:
            y += 58
        x = 12 + (i % 3) * 96
        corps.append(f'<rect x="{x}" y="{y}" width="86" height="46" rx="5" fill="#dcfce7" stroke="{TRAIT}" stroke-width="1.4"/>')
        corps.append(_texte(x + 43, y + 29, f"{v.numerator} €", 16, gras=True))
        largeur = max(largeur, x + 96)
    if billets:
        y += 58
    for i, v in enumerate(pieces):
        if i and i % 6 == 0:
            y += 54
        x = 12 + (i % 6) * 54
        r = 22 if v >= 1 else 18
        libelle = f"{v.numerator} €" if v >= 1 else f"{int(v * 100)} c"
        corps.append(f'<circle cx="{x + 24}" cy="{y + 24}" r="{r}" fill="{"#fde68a" if v >= 1 else "#fed7aa"}" '
                     f'stroke="{TRAIT}" stroke-width="1.4"/>')
        corps.append(_texte(x + 24, y + 29, libelle, 13, gras=True))
        largeur = max(largeur, x + 54)
    L = largeur + 8
    H = y + (56 if pieces else 0)
    alt = "Pièces et billets en euros"
    return _svg(L, H, corps, alt), alt


def _valeur_ecrite(texte: str):
    """Nombre en tete d'un texte (« 5 cm », « ≈ 7,2 », « 35° »), ou None."""
    m = re.match(r"^\s*(?:≈\s*)?(\d+(?:[.,]\d+)?)", str(texte).replace(ESPACE_MILLIERS, ""))
    return float(m.group(1).replace(",", ".")) if m else None


def _echelle_longueurs(elements, P, dist2):
    """Unites dessinees par unite ecrite, d'apres les longueurs chiffrees de la
    figure (mediane) ; 1 s'il n'y en a pas (1 carreau pour 1 unite)."""
    ks = []
    for e in elements:
        if isinstance(e, dict) and "longueur" in e and "cherche" not in e:
            v = _valeur_ecrite(e.get("texte", ""))
            if v:
                a, b = e["longueur"]
                ks.append(math.sqrt(float(dist2(P(a), P(b)))) / v)
    if not ks:
        return 1.0
    ks.sort()
    return ks[len(ks) // 2]


def _controle_cherche_longueur(e, i, dessinee: float, echelle: float) -> None:
    cherche = float(_nombre(e["cherche"], f"element {i + 1} : cherche"))
    if cherche <= 0:
        raise FigureInvalide(f"element {i + 1} : cherche, longueur strictement positive")
    v = _valeur_ecrite(e.get("texte", ""))
    if v is not None and abs(v - cherche) < 1e-9:
        raise FigureInvalide(f"element {i + 1} : la longueur cherchee est ecrite sur la figure")
    if abs(dessinee / cherche - echelle) <= 0.1 * echelle:
        raise FigureInvalide(f"element {i + 1} : la longueur cherchee ({_texte_nombre(Fraction(str(cherche)))}) "
                             "se mesure sur la figure (dessinee a l'echelle des autres) ; la deformer d'au moins 10 %")


def _controle_cherche_angle(e, i, u, v) -> None:
    cherche = float(_nombre(e["cherche"], f"element {i + 1} : cherche"))
    if not 0 < cherche < 180:
        raise FigureInvalide(f"element {i + 1} : cherche, angle entre 0 et 180 degres")
    n = _valeur_ecrite(e.get("nom", ""))
    if n is not None and abs(n - cherche) < 1e-9:
        raise FigureInvalide(f"element {i + 1} : l'angle cherche est ecrit sur la figure")
    cos = float(u[0] * v[0] + u[1] * v[1]) / (math.hypot(*map(float, u)) * math.hypot(*map(float, v)))
    dessine = math.degrees(math.acos(max(-1.0, min(1.0, cos))))
    if abs(dessine - cherche) < 5:
        raise FigureInvalide(f"element {i + 1} : l'angle cherche ({_texte_nombre(Fraction(str(cherche)))} degres) "
                             f"est dessine a {dessine:.0f} degres, il se mesure au rapporteur ; le deformer d'au moins 5 degres")


def _paire(v, quoi: str) -> tuple[str, str]:
    """["A", "B"] : deux noms de points."""
    if not (isinstance(v, list) and len(v) == 2 and all(isinstance(x, str) for x in v)):
        raise FigureInvalide(f"{quoi} : [\"A\", \"B\"] attendu")
    return v[0], v[1]


def _transformer(par, P, quoi: str):
    """Fonction exacte (fractions) d'une transformation decrite par "par" :
    {"demi_tour": "O"}, {"symetrie": ["P", "Q"]} ou {"translation": ["E", "F"]}."""
    if not (isinstance(par, dict) and len(par) == 1):
        raise FigureInvalide(f"{quoi} : par, {{\"demi_tour\": \"O\"}}, {{\"symetrie\": [\"P\", \"Q\"]}} "
                             "ou {\"translation\": [\"E\", \"F\"]}")
    (sorte, arg), = par.items()
    if sorte == "demi_tour":
        if not isinstance(arg, str):
            raise FigureInvalide(f"{quoi} : demi_tour, nom du centre attendu")
        ox, oy = P(arg)
        return lambda q: (2 * ox - q[0], 2 * oy - q[1])
    if sorte == "symetrie":
        a, b = _paire(arg, f"{quoi} (symetrie)")
        (ax, ay), (bx, by) = P(a), P(b)
        dx, dy = bx - ax, by - ay
        d2 = dx * dx + dy * dy
        if d2 == 0:
            raise FigureInvalide(f"{quoi} : axe defini par deux points confondus")

        def sym(q):
            t = ((q[0] - ax) * dx + (q[1] - ay) * dy) / d2
            hx, hy = ax + t * dx, ay + t * dy
            return 2 * hx - q[0], 2 * hy - q[1]
        return sym
    if sorte == "translation":
        a, b = _paire(arg, f"{quoi} (translation)")
        (ax, ay), (bx, by) = P(a), P(b)
        return lambda q: (q[0] + bx - ax, q[1] + by - ay)
    raise FigureInvalide(f"{quoi} : transformation « {sorte} » inconnue (demi_tour, symetrie, translation)")


def _images_geometrie(e: dict, i: int, pts: dict, P, nc: int, nl: int) -> None:
    """Calcule (ou controle) les images d'un element "image" de `geometrie` et
    les range dans `pts`. Voir la docstring de `_geometrie`."""
    quoi = f"element {i + 1} (image)"
    de, noms = e.get("image"), e.get("noms")
    if not (isinstance(de, list) and 1 <= len(de) <= 8 and all(isinstance(x, str) for x in de)):
        raise FigureInvalide(f"{quoi} : image, liste de 1 a 8 noms de points")
    if not (isinstance(noms, list) and len(noms) == len(de) and all(isinstance(x, str) for x in noms)):
        raise FigureInvalide(f"{quoi} : noms, un nom d'image par point de depart")
    if len(set(noms)) != len(noms):
        raise FigureInvalide(f"{quoi} : noms en double")
    f = _transformer(e.get("par"), P, quoi)
    vraies = [f(P(a)) for a in de]
    if e.get("distracteur"):
        absents = [n for n in noms if n not in pts]
        if absents:
            raise FigureInvalide(f"{quoi} : distracteur, les points {', '.join(absents)} doivent etre donnes")
        # Nettement faux : au moins un point a un carreau ou plus de toutes les
        # vraies images (sinon l'eleve ne peut pas trancher a l'oeil).
        def loin(q):
            return all((q[0] - v[0]) ** 2 + (q[1] - v[1]) ** 2 >= 1 for v in vraies)
        if not any(loin(pts[n]) for n in noms):
            raise FigureInvalide(f"{quoi} : le distracteur {''.join(noms)} est l'image, ou presque "
                                 "(aucun point a un carreau ou plus des vraies images)")
        return
    for a, n, (x, y) in zip(de, noms, vraies):
        if not (1 <= len(n) <= 4):
            raise FigureInvalide(f"{quoi} : nom « {n} » invalide (1 a 4 caracteres)")
        if n in pts:
            if pts[n] != (x, y):
                raise FigureInvalide(f"{quoi} : {n} donne en ({_relatif(pts[n][0])} ; {_relatif(pts[n][1])}) "
                                     f"n'est pas l'image de {a}, qui est en ({_relatif(x)} ; {_relatif(y)})")
        else:
            if not (0 <= x <= nc and 0 <= y <= nl):
                raise FigureInvalide(f"{quoi} : l'image {n} de {a} tombe hors du cadre "
                                     f"(({_relatif(x)} ; {_relatif(y)}), cadre {nc} x {nl})")
            pts[n] = (x, y)


def _geometrie(p: dict) -> tuple[str, str]:
    """Figure de geometrie plane : points, segments, droites, polygones, cercles,
    angles et codages, sur fond blanc, quadrille ou pointe.

    Les coordonnees sont en unites du fond (un carreau = une unite), origine en
    haut a gauche, x vers la droite, y vers le BAS (comme `quadrillage`). Elles
    peuvent etre fractionnaires ("2.5", "7/2").

    params :
      colonnes, lignes  taille du cadre en unites (2 a 12, 2 a 10)
      fond        "blanc" (defaut), "quadrille" ou "pointe"
      points      {"A": [x, y], ...} : chaque point nomme est marque d'une croix
                  et de son nom ; un nom commencant par "_" n'est ni marque ni
                  nomme (point de construction, par exemple l'autre bout d'un axe)
      etiquettes  {"A": "haut" | "bas" | "gauche" | "droite" | "haut_gauche" ...}
                  pour forcer la place d'un nom (sinon : a l'oppose du centre)
      elements    liste, dessinee dans l'ordre :
        {"segment": ["A", "B"]}
        {"droite": ["A", "B"], "nom": "(d)"}     droite prolongee jusqu'au cadre
        {"demi_droite": ["A", "B"]}              d'origine A, passant par B
        {"polygone": ["A", "B", "C", ...], "rempli": true}
        {"cercle": "O", "rayon": 3}  ou  {"cercle": "O", "passe_par": "A"}
        {"axe": ["A", "B"]}                      droite en tirets (axe de symetrie)
        {"angle": ["B", "A", "C"], "nom": "1"}   arc au sommet A (angle saillant)
        {"angle_droit": ["B", "A", "C"]}         petit carre au sommet A
        {"codage": [["A", "B"], ["C", "D"]], "marque": 1}
                                                 traits sur des segments de meme longueur
        {"longueur": ["A", "B"], "texte": "5 cm"} longueur ecrite le long de [AB],
                                                 du cote oppose au centre de la figure
        {"texte": "1", "position": [x, y]}       texte libre (numero de figure...)
        {"vecteur": ["A", "B"], "nom": "u"}      fleche de A vers B (segment oriente,
                                                 pointe en B), bleue par defaut ;
                                                 "nom" (1 a 3 caracteres) ecrit pres
                                                 du milieu, surmonte d'une petite fleche
        {"image": ["A", "B", "C"], "par": {...}, "noms": ["A'", "B'", "C'"]}
                                                 images des points par une transformation :
                                                 "par" vaut {"demi_tour": "O"} (symetrie
                                                 centrale de centre O), {"symetrie": ["P", "Q"]}
                                                 (symetrie d'axe (PQ)) ou {"translation":
                                                 ["E", "F"]} (translation qui transforme E
                                                 en F). Un nom absent de "points" est
                                                 CALCULE (fractions exactes) et devient un
                                                 point de la figure ; un nom deja dans
                                                 "points" est CONTROLE : refus s'il n'est
                                                 pas exactement l'image. "polygone": true
                                                 trace le polygone des images (options
                                                 "rempli", "couleur", "style").
                                                 "distracteur": true inverse le controle :
                                                 tous les noms sont donnes dans "points" et
                                                 la figure ne doit PAS etre l'image (au
                                                 moins un point a un carreau ou plus de
                                                 toutes les vraies images), pour un QCM
                                                 « laquelle est l'image ? ».
        {"parallele": [["A", "B"], ["C", "D"]], "marque": 1}
                                                 codage du parallelisme : 1 ou 2 chevrons
                                                 au milieu de chaque segment, dans le meme
                                                 sens ; refus si les segments ne sont pas
                                                 paralleles (a 0,1 degre pres)
        {"arc": ["A", "O", "B"], "sens": "antihoraire"}
                                                 arc de cercle de centre O, de A a B,
                                                 tourne dans le sens donne a l'ecran
                                                 ("antihoraire", defaut, ou "horaire") ;
                                                 OA = OB exige ; un demi-cercle si A, O, B
                                                 sont alignes
        {"equerre": ["A", "B", "C"], "taille": 3}
                                                 equerre posee, coin en B, un bord le long
                                                 de [BA), l'autre du cote de C ; taille des
                                                 bords en carreaux (1,5 a 6, defaut 3). Le
                                                 coin peut etre un point cache ("_K") pour
                                                 une equerre mal posee
        {"regle": ["A", "C"], "cote": "droite"}  regle graduee, bord le long de (AC),
                                                 du cote donne (vu de A vers C)
      Options d'un angle : "arcs": 2 ou 3 (double ou triple arc, angles egaux),
      "nom" jusqu'a 5 caracteres ("65" suivi du symbole degre). Option d'un
      cercle : "rempli": true (disque).
      Options d'un element : "couleur": "accent" (bleu) ou "trait" (defaut),
      "style": "pointille".
      Option "cherche" d'un angle ou d'une longueur : la mesure cherchee par
      l'exercice (nombre, en degres pour un angle). Elle ne doit pas se lire
      sur le dessin : refus si l'angle dessine est a moins de 5 degres de cette
      mesure, ou si la longueur dessinee lui est proportionnelle a 10 % pres
      (echelle : celle des longueurs chiffrees de la figure, sinon 1 carreau
      pour 1 unite) ; refus aussi si le texte ou le nom ecrit la donne.
      legende     texte court sous la figure, 40 caracteres au plus (facultatif) ;
                  pour les figures de Pythagore, Thales et trigonometrie :
                  "Figure pas en vraie grandeur". Sans legende, rendu inchange.

    Controles (une figure exacte ne doit pas mentir) : un angle droit code doit
    etre droit, des segments codes egaux doivent etre egaux, tout point doit
    tenir dans le cadre. Et une figure ne doit pas tromper l'oeil : un angle
    marque ou un sommet de polygone entre 75 et 105 degres qui n'est pas droit, ou
    trois points presque alignes sans l'etre, sont refuses (etape 4b, point 9 du
    cartographe). "presque_droit_autorise": true leve le premier controle, pour
    un exercice qui ne porte pas sur l'angle droit (comparer deux angles).
    Un instrument pose tranche a la place de l'oeil (A5, 25 octobre 2026) : sous
    le coin d'une equerre, l'angle peut etre presque droit s'il s'ecarte d'au
    moins 6 degres de l'angle droit ; un point entre les deux points d'une regle
    peut etre presque aligne s'il en est a 0,2 carreau au moins.
    Les images d'une transformation sont calculees ou controlees (element
    "image") : la figure ne peut pas montrer une fausse image comme la bonne.
    Les points nommes dans un element "image" n'entrent pas dans le controle
    des points presque alignes (A, C, B' presque alignes ne trompent personne,
    et les alignements utiles, A, O, A', sont exacts).
    """
    nc = _entier(p, "colonnes", 2, 12)
    nl = _entier(p, "lignes", 2, 10)
    fond = p.get("fond", "blanc")
    if fond not in ("blanc", "quadrille", "pointe"):
        raise FigureInvalide("fond : \"blanc\", \"quadrille\" ou \"pointe\"")
    s, m = 26, 16
    L, H = 2 * m + nc * s, 2 * m + nl * s

    brut = p.get("points", {})
    if not isinstance(brut, dict) or not brut:
        raise FigureInvalide("points : objet {\"A\": [x, y]} attendu")
    pts: dict[str, tuple[Fraction, Fraction]] = {}
    for nom, xy in brut.items():
        if not (isinstance(nom, str) and 1 <= len(nom) <= 4):
            raise FigureInvalide(f"points : nom « {nom} » invalide (1 a 4 caracteres)")
        if not (isinstance(xy, list) and len(xy) == 2):
            raise FigureInvalide(f"point {nom} : [x, y] attendu")
        x, y = _nombre(xy[0], f"point {nom}"), _nombre(xy[1], f"point {nom}")
        if not (0 <= x <= nc and 0 <= y <= nl):
            raise FigureInvalide(f"point {nom} : hors du cadre ({nc} x {nl})")
        pts[nom] = (x, y)

    def P(nom) -> tuple[Fraction, Fraction]:
        if nom not in pts:
            raise FigureInvalide(f"point « {nom} » non defini dans points")
        return pts[nom]

    def px(pt) -> tuple[float, float]:
        return m + float(pt[0]) * s, m + float(pt[1]) * s

    def dist2(a, b) -> Fraction:
        return (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2

    def couleur(e) -> str:
        return ACCENT if e.get("couleur") == "accent" else TRAIT

    def tirets(e) -> str:
        return ' stroke-dasharray="5 4"' if e.get("style") == "pointille" else ""

    def trait(a, b, e, epaisseur=2.0, extra="") -> str:
        (x1, y1), (x2, y2) = a, b
        return (f'<line x1="{x1:.1f}" y1="{y1:.1f}" x2="{x2:.1f}" y2="{y2:.1f}" stroke="{couleur(e)}" '
                f'stroke-width="{epaisseur}" stroke-linecap="round"{tirets(e)}{extra}/>')

    def jusquau_cadre(a, b, deux_sens: bool) -> tuple[tuple[float, float], tuple[float, float]]:
        """Prolonge [ab] jusqu'aux bords du cadre (en pixels)."""
        (ax, ay), (bx, by) = px(a), px(b)
        dx, dy = bx - ax, by - ay
        if dx == 0 and dy == 0:
            raise FigureInvalide("droite : deux points confondus")
        ts = []
        for bord, d, o in ((4, dx, ax), (L - 4, dx, ax), (4, dy, ay), (H - 4, dy, ay)):
            if d:
                ts.append((bord - o) / d)
        t_max = min(t for t in ts if t > 0)
        t_min = max(t for t in ts if t < 0) if deux_sens else 0.0
        return (ax + t_min * dx, ay + t_min * dy), (ax + t_max * dx, ay + t_max * dy)

    # Images par une transformation : calculees ou controlees AVANT le dessin,
    # pour que tout element (polygone, segment, codage...) puisse les nommer,
    # dans l'ordre ou elles sont decrites (image d'une image permise).
    elements = p.get("elements", [])
    if not isinstance(elements, list):
        raise FigureInvalide("elements : liste attendue")
    noms_images: set[str] = set()
    for i, e in enumerate(elements):
        if isinstance(e, dict) and "image" in e:
            _images_geometrie(e, i, pts, P, nc, nl)
            noms_images.update(e.get("noms", []))

    corps: list[str] = []
    angles_vus: list = []
    sommets_equerre: set[str] = set()
    paires_regle: set[frozenset] = set()
    if fond == "quadrille":
        for k in range(nc + 1):
            corps.append(_ligne(m + k * s, m, m + k * s, m + nl * s, couleur="#cbd5e1", epaisseur=1))
        for k in range(nl + 1):
            corps.append(_ligne(m, m + k * s, m + nc * s, m + k * s, couleur="#cbd5e1", epaisseur=1))
    elif fond == "pointe":
        for i in range(nc + 1):
            for j in range(nl + 1):
                corps.append(f'<circle cx="{m + i * s}" cy="{m + j * s}" r="1.6" fill="{DOUX}"/>')

    for i, e in enumerate(elements):
        if not isinstance(e, dict):
            raise FigureInvalide(f"element {i + 1} : objet attendu")
        if "vecteur" in e:
            a, b = _paire(e["vecteur"], f"element {i + 1} (vecteur)")
            A, B = P(a), P(b)
            if A == B:
                raise FigureInvalide(f"element {i + 1} : vecteur d'origine et d'extremite confondues")
            e_v = {**e, "couleur": e.get("couleur", "accent")}
            (x1, y1), (x2, y2) = px(A), px(B)
            n = math.hypot(x2 - x1, y2 - y1)
            ux, uy = (x2 - x1) / n, (y2 - y1) / n
            # Le trait s'arrete au pied de la pointe : sinon il deborde de la
            # pointe et l'arrondit.
            corps.append(trait((x1, y1), (x2 - ux * 9, y2 - uy * 9), e_v, epaisseur=2.2))
            corps.append(f'<path d="M{x2:.1f},{y2:.1f} L{x2 - ux * 11 - uy * 5:.1f},{y2 - uy * 11 + ux * 5:.1f} '
                         f'L{x2 - ux * 11 + uy * 5:.1f},{y2 - uy * 11 - ux * 5:.1f} Z" fill="{couleur(e_v)}"/>')
            if e.get("nom"):
                nom_v = str(e["nom"])[:3]
                nx, ny = -uy, ux
                vis = [q for q in pts if not q.startswith("_")] or list(pts)
                gx0 = m + sum(float(pts[q][0]) for q in vis) / len(vis) * s
                gy0 = m + sum(float(pts[q][1]) for q in vis) / len(vis) * s
                mx, my = (x1 + x2) / 2, (y1 + y2) / 2
                if (mx - gx0) * nx + (my - gy0) * ny < 0:
                    nx, ny = -nx, -ny
                tx = min(max(mx + nx * 16, 12), L - 12)
                ty = min(max(my + ny * 16 + 6, 24), H - 3)
                largeur = 8.5 * len(nom_v)
                corps.append(_texte(tx, ty, nom_v, 15, couleur=couleur(e_v), gras=True))
                # Petite fleche au-dessus du nom (notation du vecteur).
                yf = ty - 15
                corps.append(_ligne(tx - largeur / 2 - 1, yf, tx + largeur / 2 + 1, yf, couleur=couleur(e_v), epaisseur=1.3))
                corps.append(f'<path d="M{tx + largeur / 2 + 3:.1f},{yf:.1f} l-5,-3 v6 z" fill="{couleur(e_v)}"/>')
        elif "image" in e:
            # Points deja calcules ou controles ; reste a tracer le polygone.
            if e.get("polygone"):
                noms_img = e.get("noms", [])
                if len(noms_img) < 3:
                    raise FigureInvalide(f"element {i + 1} : un polygone d'images demande 3 points au moins")
                sommets = [px(P(n)) for n in noms_img]
                remp = REMPLI if e.get("rempli") else "none"
                chemin = " ".join(f"{x:.1f},{y:.1f}" for x, y in sommets)
                for k in range(len(noms_img)):
                    A = P(noms_img[k])
                    B, C = P(noms_img[k - 1]), P(noms_img[(k + 1) % len(noms_img)])
                    angles_vus.append((f"{noms_img[k - 1]}{noms_img[k]}{noms_img[(k + 1) % len(noms_img)]}",
                                       (B[0] - A[0], B[1] - A[1]), (C[0] - A[0], C[1] - A[1]), noms_img[k]))
                corps.append(f'<polygon points="{chemin}" fill="{remp}" fill-opacity="0.6" stroke="{couleur(e)}" '
                             f'stroke-width="2" stroke-linejoin="round"{tirets(e)}/>')
        elif "parallele" in e:
            marque = e.get("marque", 1)
            if marque not in (1, 2):
                raise FigureInvalide(f"element {i + 1} : marque 1 ou 2 (chevrons de parallelisme)")
            segs = e["parallele"]
            if not (isinstance(segs, list) and len(segs) >= 2):
                raise FigureInvalide(f"element {i + 1} : parallele, liste de 2 segments au moins")
            dirs = []
            for sg in segs:
                a, b = _paire(sg, f"element {i + 1} (parallele)")
                A, B = P(a), P(b)
                if A == B:
                    raise FigureInvalide(f"element {i + 1} : segment [{a}{b}] nul")
                dirs.append((A, B, (B[0] - A[0], B[1] - A[1])))
            u0 = dirs[0][2]
            for A, B, u in dirs[1:]:
                croix = abs(float(u0[0] * u[1] - u0[1] * u[0]))
                if croix / (math.hypot(*map(float, u0)) * math.hypot(*map(float, u))) > 0.002:
                    raise FigureInvalide(f"element {i + 1} : segments codes paralleles mais qui ne le sont pas")
            for A, B, u in dirs:
                (x1, y1), (x2, y2) = px(A), px(B)
                n = math.hypot(x2 - x1, y2 - y1)
                tx_, ty_ = (x2 - x1) / n, (y2 - y1) / n
                if tx_ * float(u0[0]) + ty_ * float(u0[1]) < 0:
                    tx_, ty_ = -tx_, -ty_
                nx, ny = -ty_, tx_
                mx, my = (x1 + x2) / 2, (y1 + y2) / 2
                for k in range(marque):
                    d = (k - (marque - 1) / 2) * 6 + 3
                    cx, cy = mx + tx_ * d, my + ty_ * d
                    corps.append(f'<path d="M{cx - tx_ * 6 + nx * 5:.1f},{cy - ty_ * 6 + ny * 5:.1f} L{cx:.1f},{cy:.1f} '
                                 f'L{cx - tx_ * 6 - nx * 5:.1f},{cy - ty_ * 6 - ny * 5:.1f}" fill="none" stroke="{ACCENT}" '
                                 f'stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>')
        elif "arc" in e:
            trio = e["arc"]
            if not (isinstance(trio, list) and len(trio) == 3):
                raise FigureInvalide(f"element {i + 1} : arc [\"A\", \"O\", \"B\"] attendu (O centre)")
            a, o, b = trio
            A, O, B = P(a), P(o), P(b)
            ra, rb = dist2(O, A), dist2(O, B)
            if ra == 0 or A == B:
                raise FigureInvalide(f"element {i + 1} : arc avec des points confondus")
            if max(ra, rb) > min(ra, rb) * Fraction(1004, 1000):
                raise FigureInvalide(f"element {i + 1} : {o}{a} et {o}{b} differents, {a} et {b} ne sont pas sur un meme cercle de centre {o}")
            sens = e.get("sens", "antihoraire")
            if sens not in ("antihoraire", "horaire"):
                raise FigureInvalide(f"element {i + 1} : sens \"antihoraire\" ou \"horaire\"")
            r = math.sqrt(float(ra))
            a1 = math.atan2(float(A[1] - O[1]), float(A[0] - O[0]))
            a2 = math.atan2(float(B[1] - O[1]), float(B[0] - O[0]))
            # y vers le bas : un angle croissant tourne dans le sens horaire a l'ecran.
            balaye = (a2 - a1) % (2 * math.pi) if sens == "horaire" else (a1 - a2) % (2 * math.pi)
            for k in range(1, 24):
                t_ = a1 + (balaye if sens == "horaire" else -balaye) * k / 24
                xx, yy = float(O[0]) + r * math.cos(t_), float(O[1]) + r * math.sin(t_)
                if not (-1e-6 <= xx <= nc + 1e-6 and -1e-6 <= yy <= nl + 1e-6):
                    raise FigureInvalide(f"element {i + 1} : l'arc sort du cadre")
            (xa, ya), (xb, yb) = px(A), px(B)
            grand = 1 if balaye > math.pi + 1e-9 else 0
            corps.append(f'<path d="M{xa:.1f},{ya:.1f} A{r * s:.1f},{r * s:.1f} 0 {grand} {1 if sens == "horaire" else 0} '
                         f'{xb:.1f},{yb:.1f}" fill="none" stroke="{couleur(e)}" stroke-width="2"{tirets(e)}/>')
        elif "equerre" in e:
            trio = e["equerre"]
            if not (isinstance(trio, list) and len(trio) == 3):
                raise FigureInvalide(f"element {i + 1} : equerre [\"A\", \"B\", \"C\"] attendue (coin en B)")
            a, b, c = trio
            A, B, C = P(a), P(b), P(c)
            if A == B or C == B:
                raise FigureInvalide(f"element {i + 1} : equerre avec des points confondus")
            taille = float(_nombre(e.get("taille", 3), "equerre.taille"))
            if not 1.5 <= taille <= 6:
                raise FigureInvalide(f"element {i + 1} : equerre.taille de 1,5 a 6 carreaux")
            bx, by = float(B[0]), float(B[1])
            ux, uy = float(A[0]) - bx, float(A[1]) - by
            n = math.hypot(ux, uy)
            ux, uy = ux / n, uy / n
            wx, wy = -uy, ux
            if wx * (float(C[0]) - bx) + wy * (float(C[1]) - by) < 0:
                wx, wy = -wx, -wy
            sommets = [(bx, by), (bx + ux * taille, by + uy * taille), (bx + wx * taille, by + wy * taille)]
            for x_, y_ in sommets:
                if not (-1e-6 <= x_ <= nc + 1e-6 and -1e-6 <= y_ <= nl + 1e-6):
                    raise FigureInvalide(f"element {i + 1} : l'equerre sort du cadre")
            # Evidement interieur, comme une vraie equerre : les traits restent visibles.
            d = 0.22 * taille
            creux = [(bx + (ux + wx) * d, by + (uy + wy) * d),
                     (bx + ux * (taille - 2.6 * d) + wx * d, by + uy * (taille - 2.6 * d) + wy * d),
                     (bx + ux * d + wx * (taille - 2.6 * d), by + uy * d + wy * (taille - 2.6 * d))]
            trace = " ".join(f"{m + x_ * s:.1f},{m + y_ * s:.1f}" for x_, y_ in sommets)
            trou = " ".join(f"{m + x_ * s:.1f},{m + y_ * s:.1f}" for x_, y_ in creux)
            corps.append(f'<path d="M{trace} Z M{trou} Z" fill="#fde68a" fill-opacity="0.55" '
                         f'fill-rule="evenodd" stroke="#b45309" stroke-width="1.6" stroke-linejoin="round"/>')
            sommets_equerre.add(b)
        elif "regle" in e:
            a, b = _paire(e["regle"], f"element {i + 1} (regle)")
            A, B = P(a), P(b)
            if A == B:
                raise FigureInvalide(f"element {i + 1} : regle posee sur deux points confondus")
            cote = e.get("cote", "droite")
            if cote not in ("gauche", "droite"):
                raise FigureInvalide(f"element {i + 1} : regle.cote \"gauche\" ou \"droite\" (vu de {a} vers {b})")
            ax_, ay_ = float(A[0]), float(A[1])
            ux, uy = float(B[0]) - ax_, float(B[1]) - ay_
            longueur = math.hypot(ux, uy)
            ux, uy = ux / longueur, uy / longueur
            # y vers le bas : la gauche de la direction (ux, uy) est (uy, -ux).
            nx, ny = (uy, -ux) if cote == "gauche" else (-uy, ux)
            deb, fin, larg = -0.5, longueur + 0.5, 0.8
            coins = [(ax_ + ux * deb, ay_ + uy * deb), (ax_ + ux * fin, ay_ + uy * fin),
                     (ax_ + ux * fin + nx * larg, ay_ + uy * fin + ny * larg),
                     (ax_ + ux * deb + nx * larg, ay_ + uy * deb + ny * larg)]
            for x_, y_ in coins:
                if not (-0.3 <= x_ <= nc + 0.3 and -0.3 <= y_ <= nl + 0.3):
                    raise FigureInvalide(f"element {i + 1} : la regle sort du cadre")
            corps.append('<polygon points="' + " ".join(f"{m + x_ * s:.1f},{m + y_ * s:.1f}" for x_, y_ in coins)
                         + '" fill="#fef3c7" fill-opacity="0.8" stroke="#a16207" stroke-width="1.4"/>')
            k = 0
            while deb + 0.25 + k * 0.25 < fin - 0.1:
                pos = deb + 0.25 + k * 0.25
                h = 0.3 if k % 4 == 3 else 0.15
                x1_, y1_ = ax_ + ux * pos, ay_ + uy * pos
                corps.append(_ligne(m + x1_ * s, m + y1_ * s, m + (x1_ + nx * h) * s, m + (y1_ + ny * h) * s,
                                    couleur="#a16207", epaisseur=1))
                k += 1
            paires_regle.add(frozenset((a, b)))
        elif "segment" in e:
            a, b = e["segment"]
            corps.append(trait(px(P(a)), px(P(b)), e))
        elif "droite" in e or "axe" in e or "demi_droite" in e:
            cle = "droite" if "droite" in e else "axe" if "axe" in e else "demi_droite"
            a, b = e[cle]
            u, v = jusquau_cadre(P(a), P(b), deux_sens=cle != "demi_droite")
            if cle == "axe":
                e = {**e, "style": "pointille"}
            corps.append(trait(u, v, e, epaisseur=1.6 if cle == "axe" else 1.8))
            if e.get("nom"):
                # Nom de la droite pres de son extremite, decale perpendiculairement.
                dx, dy = v[0] - u[0], v[1] - u[1]
                n = math.hypot(dx, dy)
                ex, ey = v[0] - dx / n * 16 - dy / n * 12, v[1] - dy / n * 16 + dx / n * 12
                corps.append(_texte(min(max(ex, 12), L - 12), min(max(ey + 5, 14), H - 4),
                                    str(e["nom"])[:5], 14, couleur=couleur(e)))
        elif "polygone" in e:
            sommets = [px(P(n)) for n in e["polygone"]]
            if len(sommets) < 3:
                raise FigureInvalide(f"element {i + 1} : polygone de 3 sommets au moins")
            remp = REMPLI if e.get("rempli") else "none"
            chemin = " ".join(f"{x:.1f},{y:.1f}" for x, y in sommets)
            noms_poly = e["polygone"]
            for k in range(len(noms_poly)):
                A = P(noms_poly[k])
                B, C = P(noms_poly[k - 1]), P(noms_poly[(k + 1) % len(noms_poly)])
                angles_vus.append((f"{noms_poly[k - 1]}{noms_poly[k]}{noms_poly[(k + 1) % len(noms_poly)]}",
                                   (B[0] - A[0], B[1] - A[1]), (C[0] - A[0], C[1] - A[1]), noms_poly[k]))
            corps.append(f'<polygon points="{chemin}" fill="{remp}" fill-opacity="0.6" stroke="{couleur(e)}" '
                         f'stroke-width="2" stroke-linejoin="round"{tirets(e)}/>')
        elif "cercle" in e:
            o = P(e["cercle"])
            if "passe_par" in e:
                r = math.sqrt(float(dist2(o, P(e["passe_par"]))))
            else:
                r = float(_nombre(e.get("rayon"), "cercle.rayon"))
            if r <= 0:
                raise FigureInvalide(f"element {i + 1} : rayon nul")
            if not (float(o[0]) - r >= -1e-9 and float(o[0]) + r <= nc + 1e-9
                    and float(o[1]) - r >= -1e-9 and float(o[1]) + r <= nl + 1e-9):
                raise FigureInvalide(f"element {i + 1} : le cercle sort du cadre")
            cx, cy = px(o)
            remp = REMPLI if e.get("rempli") else "none"
            corps.append(f'<circle cx="{cx:.1f}" cy="{cy:.1f}" r="{r * s:.1f}" fill="{remp}" '
                         f'stroke="{couleur(e)}" stroke-width="2"{tirets(e)}/>')
        elif "angle" in e or "angle_droit" in e:
            droit = "angle_droit" in e
            b, a, c = e["angle_droit" if droit else "angle"]
            A, B, C = P(a), P(b), P(c)
            u = (B[0] - A[0], B[1] - A[1])
            v = (C[0] - A[0], C[1] - A[1])
            if u == (0, 0) or v == (0, 0):
                raise FigureInvalide(f"element {i + 1} : angle avec un cote nul")
            if droit and u[0] * v[0] + u[1] * v[1] != 0:
                raise FigureInvalide(f"element {i + 1} : l'angle {b}{a}{c} est code droit mais ne l'est pas")
            nu, nv = math.hypot(*map(float, u)), math.hypot(*map(float, v))
            ux, uy = float(u[0]) / nu, float(u[1]) / nu
            vx, vy = float(v[0]) / nv, float(v[1]) / nv
            ax, ay = px(A)
            if not droit:
                angles_vus.append((f"{b}{a}{c}", u, v, a))
            if "cherche" in e:
                _controle_cherche_angle(e, i, u, v)
            if droit:
                k = 11
                chemin = (f"M{ax + ux * k:.1f},{ay + uy * k:.1f} L{ax + (ux + vx) * k:.1f},{ay + (uy + vy) * k:.1f} "
                          f"L{ax + vx * k:.1f},{ay + vy * k:.1f}")
                corps.append(f'<path d="{chemin}" fill="none" stroke="{couleur(e)}" stroke-width="1.6"/>')
            else:
                r = float(e.get("rayon_arc", 20))
                balayage = 1 if ux * vy - uy * vx > 0 else 0
                chemin = (f"M{ax + ux * r:.1f},{ay + uy * r:.1f} "
                          f"A{r},{r} 0 0 {balayage} {ax + vx * r:.1f},{ay + vy * r:.1f}")
                arcs = e.get("arcs", 1)
                if arcs not in (1, 2, 3):
                    raise FigureInvalide(f"element {i + 1} : arcs 1, 2 ou 3")
                for k in range(1, arcs):
                    rr = r + 4 * k
                    chemin = (f"M{ax + ux * rr:.1f},{ay + uy * rr:.1f} "
                              f"A{rr},{rr} 0 0 {balayage} {ax + vx * rr:.1f},{ay + vy * rr:.1f}")
                    corps.append(f'<path d="{chemin}" fill="none" stroke="{ACCENT}" stroke-width="2"/>')
                corps.append(f'<path d="M{ax + ux * r:.1f},{ay + uy * r:.1f} A{r},{r} 0 0 {balayage} {ax + vx * r:.1f},{ay + vy * r:.1f}" fill="none" stroke="{ACCENT}" stroke-width="2"/>')
                if e.get("nom"):
                    bx, by = ux + vx, uy + vy
                    nb = math.hypot(bx, by) or 1.0
                    d = r + 4 * (arcs - 1) + 14
                    corps.append(_texte(ax + bx / nb * d, ay + by / nb * d + 5,
                                        str(e["nom"])[:5], 13, couleur=ACCENT, gras=True))
        elif "codage" in e:
            marque = e.get("marque", 1)
            if marque not in (1, 2, 3):
                raise FigureInvalide(f"element {i + 1} : marque 1, 2 ou 3")
            segs = e["codage"]
            # Egalite a 0,2 % pres : un triangle equilateral n'a pas de sommets
            # a coordonnees rationnelles (lot 4b L5) ; l'ecart reste invisible.
            longueurs = [dist2(P(a), P(b)) for a, b in segs]
            if max(longueurs) > min(longueurs) * Fraction(1004, 1000):
                raise FigureInvalide(f"element {i + 1} : segments codes egaux mais de longueurs differentes")
            for a, b in segs:
                (x1, y1), (x2, y2) = px(P(a)), px(P(b))
                dx, dy = x2 - x1, y2 - y1
                n = math.hypot(dx, dy)
                tx, ty, nx, ny = dx / n, dy / n, -dy / n, dx / n
                mx, my = (x1 + x2) / 2, (y1 + y2) / 2
                for k in range(marque):
                    d = (k - (marque - 1) / 2) * 5
                    cx, cy = mx + tx * d, my + ty * d
                    corps.append(_ligne(cx - nx * 6 + tx * 2, cy - ny * 6 + ty * 2,
                                        cx + nx * 6 - tx * 2, cy + ny * 6 - ty * 2,
                                        couleur=ACCENT, epaisseur=1.6))
        elif "longueur" in e:
            a, b = e["longueur"]
            if "cherche" in e:
                _controle_cherche_longueur(e, i, math.sqrt(float(dist2(P(a), P(b)))),
                                           _echelle_longueurs(elements, P, dist2))
            (x1, y1), (x2, y2) = px(P(a)), px(P(b))
            mx, my = (x1 + x2) / 2, (y1 + y2) / 2
            dx, dy = x2 - x1, y2 - y1
            n = math.hypot(dx, dy) or 1.0
            nx, ny = -dy / n, dx / n
            # Du cote oppose au centre des points nommes.
            vis = [q for q in pts if not q.startswith("_")] or list(pts)
            gx0 = m + sum(float(pts[q][0]) for q in vis) / len(vis) * s
            gy0 = m + sum(float(pts[q][1]) for q in vis) / len(vis) * s
            if (mx - gx0) * nx + (my - gy0) * ny < 0:
                nx, ny = -nx, -ny
            # Le texte part du trait vers l'exterieur : aligne a gauche ou a droite
            # le long d'un cote vertical ou penche, centre le long d'un cote
            # horizontal. Centre a 14 px, « 4 cm » chevauchait un cote vertical
            # (lot 4b L3).
            texte = str(e.get("texte", ""))[:8]
            if abs(nx) > 0.5:
                ancre = "start" if nx > 0 else "end"
                tx, ty = mx + nx * 8, my + ny * 8 + 5
                largeur = 7.5 * len(texte)
                tx = min(max(tx, 4 + (largeur if ancre == "end" else 0)), L - 4 - (largeur if ancre == "start" else 0))
            else:
                ancre = "middle"
                tx, ty = min(max(mx + nx * 14, 20), L - 20), my + ny * 13 + 5
            corps.append(_texte(tx, min(max(ty, 14), H - 3), texte, 13, ancre=ancre, couleur=couleur(e)))
        elif "texte" in e:
            xy = e.get("position")
            if not (isinstance(xy, list) and len(xy) == 2):
                raise FigureInvalide(f"element {i + 1} : texte sans position [x, y]")
            tx, ty = px((_nombre(xy[0], "position"), _nombre(xy[1], "position")))
            corps.append(_texte(tx, ty + 5, str(e["texte"])[:12], 15, couleur=couleur(e), gras=True))
        else:
            raise FigureInvalide(f"element {i + 1} : type inconnu ({', '.join(e)})")

    # Une figure qui trompe l'oeil : angle presque droit, points presque alignes.
    if not p.get("presque_droit_autorise"):
        for nom_angle, u, v, sommet in angles_vus:
            produit = u[0] * v[0] + u[1] * v[1]
            if produit == 0:
                continue
            cos = float(produit) / (math.hypot(*map(float, u)) * math.hypot(*map(float, v)))
            degres = math.degrees(math.acos(max(-1.0, min(1.0, cos))))
            # Sous une equerre, l'angle presque droit est le sujet meme de
            # l'exercice (« sinon en lisant une equerre posee sur la figure ») :
            # l'ecart entre le bord et le cote doit seulement se voir.
            if sommet in sommets_equerre:
                if abs(degres - 90) < 6:
                    raise FigureInvalide(f"angle {nom_angle} : {degres:.0f} degres, l'ecart sous l'equerre "
                                         "ne se voit pas (6 degres au moins)")
                continue
            if 75 < degres < 105:
                raise FigureInvalide(f"angle {nom_angle} : {degres:.0f} degres, presque droit sans l'etre "
                                     "(l'eleve ne peut pas trancher a l'oeil)")
    noms_vus = [q for q in pts if not q.startswith("_")]
    for a in noms_vus:
        for b in noms_vus:
            for c in noms_vus:
                if not (a < c and b not in (a, c)):
                    continue
                # Un point d'image (calcule, controle ou distracteur nettement
                # faux) n'entre pas dans ce controle : A, C, B' presque alignes
                # ne trompent personne, et les alignements utiles (A, O, A')
                # sont exacts.
                if noms_images and (a in noms_images or b in noms_images or c in noms_images):
                    continue
                A, B, C = pts[a], pts[b], pts[c]
                ac = (C[0] - A[0], C[1] - A[1])
                ab = (B[0] - A[0], B[1] - A[1])
                l2 = ac[0] ** 2 + ac[1] ** 2
                if l2 == 0:
                    continue
                t = (ab[0] * ac[0] + ab[1] * ac[1]) / l2
                croix = ab[0] * ac[1] - ab[1] * ac[0]
                ecart = abs(float(croix)) / math.sqrt(float(l2))
                # Une regle posee sur A et C tranche pour B : l'ecart doit se voir.
                if frozenset((a, c)) in paires_regle and 0 < t < 1 and croix != 0:
                    if ecart < 0.2:
                        raise FigureInvalide(f"point {b} : a {ecart:.2f} carreau de la regle posee sur {a} et {c}, "
                                             "l'ecart ne se voit pas (0,2 au moins)")
                    continue
                if 0 < t < 1 and croix != 0 and ecart < 0.35:
                    raise FigureInvalide(f"points {a}, {b}, {c} presque alignes sans l'etre")

    # Points : une croix et le nom, a l'oppose du centre de la figure.
    visibles = [n for n in pts if not n.startswith("_")]
    gx = sum(float(pts[n][0]) for n in visibles) / max(len(visibles), 1)
    gy = sum(float(pts[n][1]) for n in visibles) / max(len(visibles), 1)
    places = {"haut": (0, -1), "bas": (0, 1), "gauche": (-1, 0), "droite": (1, 0),
              "haut_gauche": (-0.7, -0.7), "haut_droite": (0.7, -0.7),
              "bas_gauche": (-0.7, 0.7), "bas_droite": (0.7, 0.7)}
    forcees = p.get("etiquettes", {})
    for nom in visibles:
        x, y = px(pts[nom])
        corps.append(_ligne(x - 4, y - 4, x + 4, y + 4, epaisseur=1.6))
        corps.append(_ligne(x - 4, y + 4, x + 4, y - 4, epaisseur=1.6))
        if nom in forcees:
            if forcees[nom] not in places:
                raise FigureInvalide(f"etiquettes.{nom} : {', '.join(places)}")
            dx, dy = places[forcees[nom]]
        else:
            dx, dy = float(pts[nom][0]) - gx, float(pts[nom][1]) - gy
            n = math.hypot(dx, dy)
            dx, dy = (dx / n, dy / n) if n > 1e-9 else (0.0, -1.0)
        tx = min(max(x + dx * 14, 8), L - 8)
        ty = min(max(y + dy * 14 + 5, 14), H - 3)
        corps.append(_texte(tx, ty, nom, 15, gras=True))

    alt = "Figure de géométrie"
    if visibles:
        alt += " avec les points " + ", ".join(visibles)
    legende = p.get("legende")
    if legende is None:
        return _svg(L, H, corps, alt), alt
    if not (isinstance(legende, str) and 1 <= len(legende.strip()) <= 40):
        raise FigureInvalide("legende : texte de 1 a 40 caracteres")
    # Legende sous le cadre ; si elle depasse la figure, le cadre s'elargit et
    # la figure est centree (13 px, environ 7 px par caractere).
    largeur = 7 * len(legende) + 16
    L2 = max(L, largeur)
    if L2 > L:
        corps = [f'<g transform="translate({(L2 - L) / 2:.1f},0)">'] + corps + ["</g>"]
    corps.append(_texte(L2 / 2, H + 12, legende.strip(), 13, couleur="#475569"))
    return _svg(L2, H + 22, corps, alt), alt


def _rapporteur(p: dict) -> tuple[str, str]:
    """Un angle pose sur un rapporteur gradue de 0 a 180 degres.

    params :
      angle       mesure de l'angle en degres (5 a 175, multiple de 5)
      depart      "droite" (defaut : le premier cote passe par le 0 de droite)
                  ou "gauche" (il passe par le 0 de gauche : on lit l'autre echelle)
      echelles    "double" (defaut, deux graduations en sens contraire, comme un
                  vrai rapporteur) ou "simple"
      sommet, cotes  noms : "O" et ["A", "B"] par defaut (A sur le premier cote)
      erreur      "centre" (le sommet n'est pas au centre du rapporteur) ou "zero"
                  (le premier cote ne passe pas par un 0) : rapporteur mal pose,
                  pour faire reperer l'erreur
    """
    a = _entier(p, "angle", 5, 175)
    if a % 5:
        raise FigureInvalide("angle : multiple de 5 (graduations de 5 en 5)")
    depart = p.get("depart", "droite")
    if depart not in ("droite", "gauche"):
        raise FigureInvalide("depart : \"droite\" ou \"gauche\"")
    double = p.get("echelles", "double") == "double"
    erreur = p.get("erreur")
    if erreur not in (None, "centre", "zero"):
        raise FigureInvalide("erreur : centre ou zero")
    sommet = str(p.get("sommet", "O"))[:2]
    cotes = p.get("cotes", ["A", "B"])
    L, R = 344, 148
    cx, cy = L / 2, 172
    H = cy + 26

    def point(deg: float, r: float) -> tuple[float, float]:
        t = math.radians(deg)
        return cx + r * math.cos(t), cy - r * math.sin(t)

    corps = [f'<path d="M{cx - R},{cy} A{R},{R} 0 0 1 {cx + R},{cy} Z" fill="#fef9c3" '
             f'fill-opacity="0.85" stroke="{TRAIT}" stroke-width="1.2"/>']
    # Les nombres sont dessines apres les cotes de l'angle, avec un halo couleur
    # du rapporteur : un cote pose sur une dizaine rayait le nombre a lire
    # (relecture 4b L5).
    nombres: list[str] = []
    for d in range(0, 181, 5):
        long = 10 if d % 10 == 0 else 6
        x1, y1 = point(d, R)
        x2, y2 = point(d, R - long)
        corps.append(_ligne(x1, y1, x2, y2, epaisseur=1.2 if d % 10 == 0 else 0.8))
        if d % 10 == 0:
            # Aux deux bouts, les nombres remontent au-dessus de la base, que
            # couvre un cote de l'angle.
            haut = -8 if d in (0, 180) else 4
            x, y = point(d, R - 20)
            nombres.append(_texte(x, y + haut, str(d), 10))
            if double:
                x, y = point(d, R - 40)
                nombres.append(_texte(x, y + haut, str(180 - d), 9, couleur="#b91c1c"))
    corps.append(f'<circle cx="{cx}" cy="{cy}" r="2.5" fill="{TRAIT}"/>')
    # Les deux cotes de l'angle, qui depassent du rapporteur.
    d1 = 0 if depart == "droite" else 180
    d2 = a if depart == "droite" else 180 - a
    if erreur == "zero":
        # Rapporteur tourne de 10 degres : aucun cote ne passe par un 0.
        sens = 1 if depart == "droite" else -1
        d1, d2 = d1 + 10 * sens, d2 + 10 * sens
    sx = cx + (22 if erreur == "centre" else 0)
    for d, nom in ((d1, cotes[0]), (d2, cotes[1])):
        x, y = point(d, R + 12)
        x += sx - cx
        corps.append(_ligne(sx, cy, x, y, couleur=ACCENT, epaisseur=2.2))
        lx, ly = point(d, R + 4)
        decal = 12 if d < 90 else -12 if d > 90 else 0
        corps.append(_texte(min(max(lx + decal, 8), L - 8), max(ly - 6, 12), str(nom)[:2], 14,
                            couleur=ACCENT, gras=True))
    corps += [n.replace("<text ", '<text stroke="#fef9c3" stroke-width="3" paint-order="stroke" ', 1)
              for n in nombres]
    if erreur == "centre":
        corps.append(f'<circle cx="{sx}" cy="{cy}" r="3" fill="{ACCENT}"/>')
    corps.append(_texte(sx, cy + 20, sommet, 14, gras=True))
    alt = f"Angle de sommet {sommet} posé sur un rapporteur"
    return _svg(L, H, corps, alt), alt


def _cavaliere(w: float, h: float, d: float) -> tuple[float, float]:
    """Fuyante d'une perspective cavaliere : angle 45 degres, coefficient 0,5."""
    k = d * 0.5 / math.sqrt(2)
    return k, -k


def _dessin_solide(sorte: str, x0: float, y0: float, t: float, p: dict) -> list[str]:
    """Un solide dont la boite englobante a son coin bas gauche en (x0, y0) et
    une taille de reference t (pixels). Aretes cachees en pointilles."""
    corps: list[str] = []
    face_coloriee = p.get("face")
    lettres = p.get("sommets", False)

    def seg(a, b, cache=False):
        extra = ' stroke-dasharray="4 3"' if cache else ""
        corps.append(f'<line x1="{a[0]:.1f}" y1="{a[1]:.1f}" x2="{b[0]:.1f}" y2="{b[1]:.1f}" '
                     f'stroke="{TRAIT}" stroke-width="{1.2 if cache else 1.8}" stroke-linecap="round"{extra}/>')

    def poly(pts_, couleur):
        chemin = " ".join(f"{x:.1f},{y:.1f}" for x, y in pts_)
        corps.append(f'<polygon points="{chemin}" fill="{couleur}" stroke="none"/>')

    def nommer(sommets, noms):
        cx = sum(q[0] for q in sommets) / len(sommets)
        cy = sum(q[1] for q in sommets) / len(sommets)
        for (x, y), nom in zip(sommets, noms):
            dx, dy = x - cx, y - cy
            n = math.hypot(dx, dy) or 1.0
            corps.append(_texte(x + dx / n * 11, y + dy / n * 11 + 4, nom, 12, gras=True))

    if sorte in ("cube", "pave"):
        if sorte == "cube":
            w = h = t * 0.62
            d = t * 0.62
        else:
            w, h, d = t * 0.8, t * 0.45, t * 0.6
        ox, oy = _cavaliere(w, h, d)
        A, B = (x0, y0), (x0 + w, y0)
        C, D = (x0 + w, y0 - h), (x0, y0 - h)
        E, F, G, H = [(q[0] + ox, q[1] + oy) for q in (A, B, C, D)]
        poly([A, B, C, D], REMPLI if face_coloriee == "avant" else "#ffffff")
        poly([D, C, G, H], REMPLI if face_coloriee == "dessus" else "#f1f5f9")
        poly([B, F, G, C], REMPLI if face_coloriee == "droite" else "#e2e8f0")
        for a, b in ((A, B), (B, C), (C, D), (D, A), (B, F), (C, G), (D, H), (F, G), (G, H)):
            seg(a, b)
        for a, b in ((A, E), (E, F), (E, H)):
            seg(a, b, cache=True)
        if lettres:
            # Chaque lettre du cote libre de son sommet, hors des aretes.
            places = {"A": (-0.7, 0.7), "B": (0.7, 0.7), "C": (1, 0.35), "D": (-1, 0),
                      "E": (-1, -0.35), "F": (1, 0.2), "G": (0.7, -0.7), "H": (-0.7, -0.7)}
            for (x, y), nom in zip([A, B, C, D, E, F, G, H], "ABCDEFGH"):
                dx, dy = places[nom]
                corps.append(_texte(x + dx * 12, y + dy * 12 + 4, nom, 12, gras=True))
    elif sorte == "pyramide":
        # Base carree en perspective cavaliere, sommet au-dessus du centre.
        w = t * 0.8
        ox, oy = _cavaliere(w, 0, w)
        A, B = (x0, y0), (x0 + w, y0)
        C, D = (B[0] + ox, B[1] + oy), (A[0] + ox, A[1] + oy)
        S = ((A[0] + C[0]) / 2, y0 - t * 0.85)
        poly([A, B, S], "#ffffff")
        poly([B, C, S], "#e2e8f0")
        for a, b in ((A, B), (B, C), (S, A), (S, B), (S, C)):
            seg(a, b)
        for a, b in ((C, D), (D, A), (S, D)):
            seg(a, b, cache=True)
        if lettres:
            nommer([A, B, C, D, S], list("ABCDS"))
    elif sorte == "pyramide_triangle":
        w = t * 0.85
        A, B = (x0, y0), (x0 + w, y0)
        C = (x0 + w * 0.6, y0 - t * 0.22)
        S = (x0 + w * 0.45, y0 - t * 0.9)
        poly([A, B, S], "#ffffff")
        for a, b in ((A, B), (S, A), (S, B)):
            seg(a, b)
        for a, b in ((C, A), (C, B), (C, S)):
            seg(a, b, cache=True)
        if lettres:
            nommer([A, B, C, S], list("ABCS"))
    elif sorte in ("prisme", "prisme_hexagone", "cylindre", "cone"):
        # Base horizontale vue en ellipse ; on voit le dessus (sauf le cone).
        R = t * 0.42
        r = R * 0.38
        cx, cyb = x0 + t * 0.45, y0 - r
        hauteur = t * 0.75
        if sorte in ("cylindre", "cone"):
            dessus = cyb - hauteur
            # Base : moitie avant pleine, moitie arriere en pointilles.
            corps.append(f'<path d="M{cx - R:.1f},{cyb:.1f} A{R:.1f},{r:.1f} 0 0 0 {cx + R:.1f},{cyb:.1f}" '
                         f'fill="none" stroke="{TRAIT}" stroke-width="1.8"/>')
            corps.append(f'<path d="M{cx - R:.1f},{cyb:.1f} A{R:.1f},{r:.1f} 0 0 1 {cx + R:.1f},{cyb:.1f}" '
                         f'fill="none" stroke="{TRAIT}" stroke-width="1.2" stroke-dasharray="4 3"/>')
            if sorte == "cylindre":
                corps.append(f'<ellipse cx="{cx:.1f}" cy="{dessus:.1f}" rx="{R:.1f}" ry="{r:.1f}" '
                             f'fill="#f1f5f9" stroke="{TRAIT}" stroke-width="1.8"/>')
                seg((cx - R, cyb), (cx - R, dessus))
                seg((cx + R, cyb), (cx + R, dessus))
            else:
                S = (cx, cyb - hauteur * 1.1)
                seg((cx - R, cyb), S)
                seg((cx + R, cyb), S)
        else:
            n = 3 if sorte == "prisme" else 6
            # Hexagone tourne de 15 degres : sinon chaque arete debout cachee tombe
            # sur une arete de devant et disparait (relecture 4b L2).
            decal = math.pi / 2 if n == 3 else math.pi / 12
            base = [(cx + R * math.cos(decal + 2 * math.pi * k / n), cyb + r * math.sin(decal + 2 * math.pi * k / n))
                    for k in range(n)]
            haut = [(x, y - hauteur) for x, y in base]
            xs = [q[0] for q in base]
            extremes = {xs.index(min(xs)), xs.index(max(xs))}
            arriere = [q[1] < cyb - 1e-6 for q in base]
            poly(haut, "#f1f5f9")
            for k in range(n):
                k2 = (k + 1) % n
                seg(haut[k], haut[k2])
                mi = (base[k][1] + base[k2][1]) / 2
                seg(base[k], base[k2], cache=mi < cyb - 1e-6)
                seg(base[k], haut[k], cache=arriere[k] and k not in extremes)
    elif sorte == "boule":
        R = t * 0.42
        cx, cy = x0 + t * 0.45, y0 - R
        corps.append(f'<circle cx="{cx:.1f}" cy="{cy:.1f}" r="{R:.1f}" fill="#f8fafc" stroke="{TRAIT}" stroke-width="1.8"/>')
        corps.append(f'<path d="M{cx - R:.1f},{cy:.1f} A{R:.1f},{R * 0.3:.1f} 0 0 0 {cx + R:.1f},{cy:.1f}" '
                     f'fill="none" stroke="{TRAIT}" stroke-width="1.2"/>')
        corps.append(f'<path d="M{cx - R:.1f},{cy:.1f} A{R:.1f},{R * 0.3:.1f} 0 0 1 {cx + R:.1f},{cy:.1f}" '
                     f'fill="none" stroke="{TRAIT}" stroke-width="1" stroke-dasharray="4 3"/>')
    else:
        raise FigureInvalide(f"solide « {sorte} » inconnu")
    return corps


# ---------------------------------------------------------------------------
#  Solides cotes, a proportions vraies (etape 8b)
# ---------------------------------------------------------------------------
#
# Un solide qui porte l'une des cles ci-dessous est dessine par
# `_dessin_solide_cote` : ses proportions suivent ses dimensions, les aretes
# cachees sont calculees (faces tournees vers l'arriere), et tout ce qui est
# ecrit (cote, image d'un point, section) est calcule ou controle. Sans ces
# cles, l'ancien dessin (`_dessin_solide`) est garde a l'identique.

CLES_SOLIDE_COTE = ("dimensions", "unite", "cotes", "hauteur", "nom_pied", "pied", "position",
                    "a_completer", "rendu_a_completer", "coupe", "pyramide", "points", "segments",
                    "grand_cercle", "etiquettes")

# Fuyante de la perspective cavaliere (45 degres, coefficient 0,5) et direction
# des rayons de projection, en coordonnees x vers la droite, y en profondeur
# (vers l'arriere), z vers le haut : une face dont la normale sortante va
# contre cette direction est vue.
C45 = 0.5 / math.sqrt(2)
VUE = (-C45, 1.0, -C45)

_DIMS_CLES = {
    "cube": ("arete",),
    "pave": ("longueur", "largeur", "hauteur"),
    "pyramide": ("cote", "longueur", "largeur", "hauteur"),
    "pyramide_triangle": ("base", "hauteur_base", "decalage", "hauteur"),
    "prisme": ("base", "hauteur_base", "decalage", "hauteur"),
    "prisme_hexagone": ("cote", "hauteur"),
    "cylindre": ("rayon", "hauteur"),
    "cone": ("rayon", "hauteur"),
    "boule": ("rayon",),
}
_DIMS_REQUISES = {**_DIMS_CLES, "pyramide": ("longueur", "largeur", "hauteur"),
                  "pyramide_triangle": ("base", "hauteur_base", "hauteur"),
                  "prisme": ("base", "hauteur_base", "hauteur")}
# Dimensions par defaut (sans "dimensions") : les proportions de l'ancien dessin.
_DIMS_DEFAUT = {
    "cube": {"arete": 4}, "pave": {"longueur": 8, "largeur": 6, "hauteur": "4.5"},
    "pyramide": {"longueur": 8, "largeur": 8, "hauteur": 7},
    "pyramide_triangle": {"base": 8, "hauteur_base": 5, "decalage": 5, "hauteur": 8},
    "prisme": {"base": 6, "hauteur_base": 5, "decalage": 3, "hauteur": 8},
    "prisme_hexagone": {"cote": 3, "hauteur": 7},
    "cylindre": {"rayon": 3, "hauteur": 6}, "cone": {"rayon": 3, "hauteur": 6}, "boule": {"rayon": 3},
}


def _solide_cote_demande(sol: dict) -> bool:
    return (any(k in sol for k in CLES_SOLIDE_COTE) or isinstance(sol.get("sommets"), list)
            or isinstance(sol.get("face"), list))


def _dimensions(sorte: str, sol: dict) -> tuple[dict, bool]:
    """Dimensions exactes d'un solide, et si l'auteur les a donnees."""
    brut = sol.get("dimensions")
    if brut is None:
        return {k: Fraction(str(v)) for k, v in _DIMS_DEFAUT[sorte].items()}, False
    if not isinstance(brut, dict):
        raise FigureInvalide("dimensions : objet attendu")
    inconnues = sorted(set(brut) - set(_DIMS_CLES[sorte]))
    if inconnues:
        raise FigureInvalide(f"dimensions : {', '.join(inconnues)} inconnu(s) pour {sorte} "
                             f"(cles : {', '.join(_DIMS_CLES[sorte])})")
    d = {}
    for k, v in brut.items():
        x = _nombre(v, f"dimensions.{k}")
        if x < 0 or (x == 0 and k != "decalage"):
            raise FigureInvalide(f"dimensions.{k} : nombre strictement positif attendu")
        d[k] = x
    if sorte == "pyramide" and "cote" in d:
        if "longueur" in d or "largeur" in d:
            raise FigureInvalide("dimensions : pyramide, \"cote\" (base carree) ou \"longueur\" et \"largeur\"")
        d["longueur"] = d["largeur"] = d.pop("cote")
    manque = [k for k in _DIMS_REQUISES[sorte] if k not in d]
    if manque:
        raise FigureInvalide(f"dimensions : il manque {', '.join(manque)} pour {sorte}")
    if sorte in ("pyramide_triangle", "prisme"):
        d.setdefault("decalage", d["base"] / 2)
        if d["decalage"] > d["base"]:
            raise FigureInvalide("dimensions.decalage : entre 0 et la base")
    principales = [v for k, v in d.items() if k != "decalage"]
    if max(principales) > 10 * min(principales):
        raise FigureInvalide("dimensions : une dimension plus de 10 fois plus grande qu'une autre, dessin illisible")
    return d, True


def _polyedre(sorte: str, d: dict, couche: bool, pied: str | None):
    """Sommets (noms par defaut -> (x, y, z)), faces, et (sommet, pied) d'une pyramide."""
    f = float
    if sorte in ("cube", "pave"):
        a, b, c = ((f(d["arete"]),) * 3 if sorte == "cube"
                   else (f(d["longueur"]), f(d["largeur"]), f(d["hauteur"])))
        S = {"A": (0, 0, 0), "B": (a, 0, 0), "C": (a, 0, c), "D": (0, 0, c),
             "E": (0, b, 0), "F": (a, b, 0), "G": (a, b, c), "H": (0, b, c)}
        faces = [list("ABCD"), list("EFGH"), list("ABFE"), list("DCGH"), list("BCGF"), list("ADHE")]
        return S, faces, None
    if sorte in ("pyramide", "pyramide_triangle"):
        h = f(d["hauteur"])
        if sorte == "pyramide":
            a, b = f(d["longueur"]), f(d["largeur"])
            S = {"A": (0, 0, 0), "B": (a, 0, 0), "C": (a, b, 0), "D": (0, b, 0)}
            centre = (a / 2, b / 2, 0)
        else:
            b, hb, dc = f(d["base"]), f(d["hauteur_base"]), f(d["decalage"])
            S = {"A": (0, 0, 0), "B": (b, 0, 0), "C": (dc, hb, 0)}
            centre = ((b + dc) / 3, hb / 3, 0)
        base = list(S)
        if pied in (None, "centre"):
            pied_xyz = centre
        elif pied in S:
            pied_xyz = S[pied]
        else:
            raise FigureInvalide(f"pied : \"centre\" ou un sommet de la base ({', '.join(base)})")
        S["S"] = (pied_xyz[0], pied_xyz[1], h)
        faces = [base] + [["S", base[k], base[(k + 1) % len(base)]] for k in range(len(base))]
        return S, faces, ("S", pied_xyz)
    # Prismes droits : une base polygonale extrudee ; debout, la base est
    # horizontale ; couche, elle est de face (vraie grandeur) et le prisme
    # repose sur une face laterale.
    h = f(d["hauteur"])
    if sorte == "prisme":
        b, hb, dc = f(d["base"]), f(d["hauteur_base"]), f(d["decalage"])
        base2 = [(0.0, 0.0), (b, 0.0), (dc, hb)]
        noms_bas, noms_haut = "ABC", "DEF"
    else:
        a = f(d["cote"])
        # Debout : tourne de 15 degres, sinon des aretes cachees tombent sur
        # des aretes vues ; couche : une arete en bas, posee au sol.
        dep = 0.0 if couche else 15.0
        base2 = [(a * math.cos(math.radians(dep + 60 * k)), a * math.sin(math.radians(dep + 60 * k))) for k in range(6)]
        if couche:
            base2 = base2[4:] + base2[:4]          # A, B : l'arete du bas
        noms_bas, noms_haut = "ABCDEF", "GHIJKL"
    if couche:
        S = {n: (u, 0.0, v) for n, (u, v) in zip(noms_bas, base2)}
        S.update({n: (u, h, v) for n, (u, v) in zip(noms_haut, base2)})
    else:
        S = {n: (u, v, 0.0) for n, (u, v) in zip(noms_bas, base2)}
        S.update({n: (u, v, h) for n, (u, v) in zip(noms_haut, base2)})
    nb = len(base2)
    faces = [list(noms_bas), list(noms_haut)]
    faces += [[noms_bas[k], noms_bas[(k + 1) % nb], noms_haut[(k + 1) % nb], noms_haut[k]] for k in range(nb)]
    return S, faces, None


def _sous(a, b):
    return (a[0] - b[0], a[1] - b[1], a[2] - b[2])


def _scal(a, b):
    return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]


def _vect(a, b):
    return (a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0])


def _norme3(a):
    return math.sqrt(_scal(a, a))


def _projette(q) -> tuple[float, float]:
    """Perspective cavaliere : (x, y, z) -> (u, v), u vers la droite, v vers le haut."""
    return q[0] + C45 * q[1], q[2] + C45 * q[1]


def _faces_vues(S: dict, faces: list) -> list:
    """[(face, normale sortante, vue ?)] d'un polyedre convexe."""
    g = tuple(sum(q[i] for q in S.values()) / len(S) for i in range(3))
    res = []
    for face in faces:
        pts = [S[n] for n in face]
        nrm = [0.0, 0.0, 0.0]
        for p_, q_ in zip(pts, pts[1:] + pts[:1]):
            nrm[0] += (p_[1] - q_[1]) * (p_[2] + q_[2])
            nrm[1] += (p_[2] - q_[2]) * (p_[0] + q_[0])
            nrm[2] += (p_[0] - q_[0]) * (p_[1] + q_[1])
        c = tuple(sum(q[i] for q in pts) / len(pts) for i in range(3))
        if _scal(nrm, _sous(c, g)) < 0:
            nrm = [-x for x in nrm]
        n = _norme3(nrm) or 1.0
        res.append((face, tuple(x / n for x in nrm), _scal(nrm, VUE) / n < -1e-9))
    return res


def _aretes(faces_vues: list) -> dict:
    """{frozenset(a, b): [(a, b), vue ?]} : une arete est vue si l'une de ses faces l'est."""
    ar: dict = {}
    for face, _, vue in faces_vues:
        for a, b in zip(face, face[1:] + face[:1]):
            k = frozenset((a, b))
            if k not in ar:
                ar[k] = [(a, b), False]
            ar[k][1] = ar[k][1] or vue
    return ar


_COTE_NOMBRE = re.compile(r"^\s*(?:≈\s*)?(\d+(?:[.,]\d+)?)")


def _controle_cote(texte: str, longueur: float, quoi: str) -> None:
    """Une cote chiffree doit dire la longueur dessinee : valeur exacte, ou
    valeur correctement arrondie au rang ecrit. « ? », « x », « h » sont libres."""
    t = texte.replace(ESPACE_MILLIERS, "").replace(" ", "")
    m = _COTE_NOMBRE.match(t)
    if not m:
        return
    n = m.group(1).replace(",", ".")
    rang = len(n.split(".")[1]) if "." in n else 0
    val = float(n)
    if abs(val - longueur) <= 1e-9 * max(1.0, longueur) or abs(val - longueur) < 0.5 * 10 ** -rang - 1e-9:
        return
    fr = Fraction(longueur).limit_denominator(1000)
    vraie = _texte_nombre(fr) if abs(float(fr) - longueur) < 1e-9 else f"{longueur:.4f}".replace(".", ",")
    raise FigureInvalide(f"{quoi} : la cote « {texte} » ne correspond pas a la longueur dessinee ({vraie})")


def _cote_auto(longueur: float, unite: str, quoi: str) -> str:
    """Texte d'une cote calculee : la longueur exacte, si elle est decimale."""
    fr = Fraction(longueur).limit_denominator(1000)
    if abs(float(fr) - longueur) > 1e-9 * max(1.0, longueur) or (fr * 1000).denominator != 1:
        raise FigureInvalide(f"{quoi} : longueur non decimale ({longueur:.4f}), donner \"texte\" "
                             "(valeur arrondie, par exemple « ≈ 7,2 cm »)")
    return _texte_nombre(fr) + (" " + unite if unite else "")


def _dir_etiquette(pt, voisins, centre) -> tuple[float, float]:
    """Direction (ecran) ou ecrire le nom d'un sommet : au milieu du plus grand
    angle libre entre ses aretes, de preference vers l'exterieur du solide."""
    ox, oy = pt[0] - centre[0], pt[1] - centre[1]
    no = math.hypot(ox, oy)
    ext = math.atan2(oy, ox) if no > 1e-6 else -math.pi / 2
    angles = sorted(math.atan2(q[1] - pt[1], q[0] - pt[0]) for q in voisins
                    if math.hypot(q[0] - pt[0], q[1] - pt[1]) > 1e-6)
    if not angles:
        return math.cos(ext), math.sin(ext)
    meilleur, choix = -1.0, ext
    for k, a in enumerate(angles):
        b = angles[(k + 1) % len(angles)] + (2 * math.pi if k == len(angles) - 1 else 0)
        ecart = b - a
        mil = a + ecart / 2
        score = ecart * (1 + 0.6 * math.cos(mil - ext))
        if score > meilleur:
            meilleur, choix = score, mil
    return math.cos(choix), math.sin(choix)


PLACES_ETIQUETTE = {"haut": (0, -1), "bas": (0, 1), "gauche": (-1, 0), "droite": (1, 0),
                    "haut_gauche": (-0.7, -0.7), "haut_droite": (0.7, -0.7),
                    "bas_gauche": (-0.7, 0.7), "bas_droite": (0.7, 0.7)}


def _dist_seg(p, a, b) -> float:
    """Distance ecran du point p au segment [ab]."""
    dx, dy = b[0] - a[0], b[1] - a[1]
    l2 = dx * dx + dy * dy
    k = 0.0 if l2 == 0 else max(0.0, min(1.0, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2))
    return math.hypot(p[0] - a[0] - k * dx, p[1] - a[1] - k * dy)


def _coupe_boite(a, b, boite) -> bool:
    """Le segment ecran [ab] touche-t-il le rectangle (x0, y0, x1, y1) ? (Liang-Barsky)"""
    x0, y0, x1, y1 = boite
    dx, dy = b[0] - a[0], b[1] - a[1]
    t0, t1 = 0.0, 1.0
    for p_, q_ in ((-dx, a[0] - x0), (dx, x1 - a[0]), (-dy, a[1] - y0), (dy, y1 - a[1])):
        if abs(p_) < 1e-12:
            if q_ < 0:
                return False
        else:
            r = q_ / p_
            if p_ < 0:
                t0 = max(t0, r)
            else:
                t1 = min(t1, r)
            if t0 > t1:
                return False
    return True


def _placer(candidats, texte: str, taille: int, segs: list, boites: list, cadre: tuple, propre=None):
    """Choisit, parmi des positions candidates (x, y, ancre, penalite), celle
    dont le texte ne touche ni trait ni autre texte et reste dans le cadre ;
    a egalite, la moins penalisee (la place naturelle). Range sa boite.
    "propre" : le segment ecran que le texte decrit (une cote) ; une place plus
    proche d'un autre trait que de lui est evitee (la cote serait mal lue)."""
    xg, xd, hmax = cadre
    w = 7.2 * len(texte) * taille / 13
    meilleur = None
    for x, y, ancre, pen in candidats:
        x0 = x - (w if ancre == "end" else w / 2 if ancre in ("middle", "sur") else 0)
        boite = (x0 - 1, y - 0.78 * taille, x0 + w + 1, y + 2)
        score = pen
        score += 10 * sum(1 for a, b in segs if (a, b) != propre and _coupe_boite(a, b, boite))
        score += 12 * sum(1 for bx in boites
                          if not (boite[2] < bx[0] or bx[2] < boite[0] or boite[3] < bx[1] or bx[3] < boite[1]))
        if boite[0] < xg + 2 or boite[2] > xd - 2 or boite[1] < 2 or boite[3] > hmax - 2:
            score += 30
        if propre is not None:
            centre_b = ((boite[0] + boite[2]) / 2, (boite[1] + boite[3]) / 2)
            d0 = _dist_seg(centre_b, *propre)
            if any(_dist_seg(centre_b, a, b) < d0 - 1 for a, b in segs if (a, b) != propre):
                score += 25
        if meilleur is None or score < meilleur[0]:
            meilleur = (score, x, y, ancre, boite)
    boites.append(meilleur[4])
    return meilleur[1], meilleur[2], meilleur[3]


def _ecrire_cote(x, y, ancre, texte, taille) -> list[str]:
    """Texte d'une cote ; pose sur son trait ("sur"), il a un fond blanc."""
    if ancre == "sur":
        w = 7.2 * len(texte) * taille / 13
        return [f'<rect x="{x - w / 2 - 2:.1f}" y="{y - 0.8 * taille:.1f}" width="{w + 4:.1f}" '
                f'height="{taille + 1}" fill="#ffffff" rx="2"/>', _texte(x, y, texte, taille)]
    return [_texte(x, y, texte, taille, ancre=ancre)
            .replace("<text ", '<text stroke="#ffffff" stroke-width="3" paint-order="stroke" ', 1)]


def _candidats_cote(a, b, centre, cote=None):
    """Positions d'une cote le long de [ab] : au milieu puis decalee, du cote
    exterieur d'abord (ou du seul cote force)."""
    (x1, y1), (x2, y2) = a, b
    dx, dy = x2 - x1, y2 - y1
    n = math.hypot(dx, dy) or 1.0
    nx, ny = -dy / n, dx / n
    mx, my = (x1 + x2) / 2, (y1 + y2) / 2
    if cote is not None:
        if cote not in ("gauche", "droite", "haut", "bas"):
            raise FigureInvalide("cotes.cote : gauche, droite, haut ou bas")
        vx, vy = PLACES_ETIQUETTE[cote]
        if abs(nx * vx + ny * vy) < 0.2:
            nx, ny = vx, vy
        elif nx * vx + ny * vy < 0:
            nx, ny = -nx, -ny
        cotes_ = [(nx, ny, 0)]
    else:
        if (mx - centre[0]) * nx + (my - centre[1]) * ny < 0:
            nx, ny = -nx, -ny
        cotes_ = [(nx, ny, 0), (-nx, -ny, 2)]
    # Sur le trait lui-meme (texte sur fond blanc) : quand la place manque,
    # mieux vaut couper le trait que laisser croire que la cote est a un autre.
    res = [(x1 + dx * k, y1 + dy * k + 4.5, "sur", 6 + pen_k) for k, pen_k in ((0.5, 0), (0.35, 1), (0.65, 1))]
    if cote is not None:
        res = [(x, y, an, pen + 6) for x, y, an, pen in res]   # cote forcee : sur le trait en dernier recours
    for sx, sy, pen in cotes_:
        for k, pen_k in ((0.5, 0), (0.35, 1), (0.65, 1), (0.22, 3), (0.78, 3), (0.12, 5), (0.88, 5)):
            px_, py_ = x1 + dx * k, y1 + dy * k
            for dist, pen_d in ((1.0, 0), (1.8, 2), (3.2, 4)):
                if abs(sx) > 0.5:
                    res.append((px_ + sx * 7 * dist, py_ + sy * 7 * dist + 5, "start" if sx > 0 else "end",
                                pen + pen_k + pen_d))
                else:
                    res.append((px_ + sx * 12 * dist, py_ + sy * 12 * dist + 5, "middle", pen + pen_k + pen_d))
    return res


# Echelle commune des solides cotes d'une meme figure, sur demande
# ("meme_echelle", dette relevee sur P034-D-04 : deux solides chacun a
# l'echelle de sa case). `_solide` dessine une premiere fois pour connaitre
# l'echelle propre de chaque solide, puis redessine en imposant la plus petite :
# deux longueurs egales sont alors dessinees egales d'un solide a l'autre.
_ECHELLE = {"imposee": None, "vues": []}


def _echelle_commune(s: float) -> float:
    """L'echelle propre d'un solide, ou l'echelle imposee si elle est plus petite."""
    _ECHELLE["vues"].append(s)
    imposee = _ECHELLE["imposee"]
    return s if imposee is None else min(s, imposee)


def _cadrage(uv: list, gauche: float, droite: float, y0: float, t: float):
    """Echelle et placement : la boite des points (u, v) tient dans la largeur
    [gauche, droite] et la hauteur t, posee sur y0, centree en largeur."""
    us, vs = [q[0] for q in uv], [q[1] for q in uv]
    bw, bh = max(max(us) - min(us), 1e-9), max(max(vs) - min(vs), 1e-9)
    s = _echelle_commune(min((droite - gauche) / bw, t / bh))
    ox = gauche + ((droite - gauche) - bw * s) / 2
    umin, vmin = min(us), min(vs)

    def ecran(u, v):
        return ox + (u - umin) * s, y0 - (v - vmin) * s
    return ecran, s


def _dessin_solide_cote(sorte: str, gauche: float, droite: float, y0: float, t: float,
                        sol: dict, cadre: tuple) -> list[str]:
    """Solide a proportions vraies, cote, annote (voir la docstring de `_solide`)."""
    d, dims_donnees = _dimensions(sorte, sol)
    unite = sol.get("unite", "cm")
    if not (isinstance(unite, str) and len(unite) <= 4):
        raise FigureInvalide("unite : texte de 4 caracteres au plus (cm, m, mm, dm)")
    position = sol.get("position", "debout")
    if position not in ("debout", "couche"):
        raise FigureInvalide("position : \"debout\" ou \"couche\"")
    if position == "couche" and sorte not in ("prisme", "prisme_hexagone", "cylindre"):
        raise FigureInvalide("position couche : prisme, prisme_hexagone ou cylindre seulement")
    for cle in ("cotes", "segments", "a_completer"):
        if not isinstance(sol.get(cle, []), list):
            raise FigureInvalide(f"{cle} : liste attendue")
    if sorte in ("cylindre", "cone", "boule"):
        return _dessin_rond_cote(sorte, d, dims_donnees, unite, position == "couche",
                                 gauche, droite, y0, t, sol, cadre)
    if "grand_cercle" in sol:
        raise FigureInvalide("grand_cercle : boule seulement")

    # Noms : par defaut A, B, C... (S pour le sommet d'une pyramide) ; une
    # liste dans "sommets" les remplace dans le meme ordre.
    lettres = sol.get("sommets", False)
    S0, faces0, apex = _polyedre(sorte, d, position == "couche", None)
    renom = {n: n for n in S0}
    if isinstance(lettres, list):
        if len(lettres) != len(S0) or not all(isinstance(n, str) and 1 <= len(n) <= 3 for n in lettres) \
                or len(set(lettres)) != len(lettres):
            raise FigureInvalide(f"sommets : {len(S0)} noms distincts attendus, dans l'ordre {', '.join(S0)}")
        renom = dict(zip(S0, lettres))
    inverse = {v: k for k, v in renom.items()}
    pied = sol.get("pied")
    if pied is not None:
        if sorte not in ("pyramide", "pyramide_triangle"):
            raise FigureInvalide("pied : pyramides seulement")
        if pied != "centre" and pied not in inverse:
            raise FigureInvalide(f"pied : \"centre\" ou un sommet de la base")
        pied = "centre" if pied == "centre" else inverse[pied]
        S0, faces0, apex = _polyedre(sorte, d, position == "couche", pied)
    S = {renom[n]: q for n, q in S0.items()}
    faces = [[renom[n] for n in f_] for f_ in faces0]
    nommes = dict(S)                       # tous les points nommables
    aretes = _aretes(_faces_vues(S, faces))

    # Points definis sur des segments : {"M": ["A", "B", "1/2"]}.
    extra = sol.get("points", {})
    if not isinstance(extra, dict):
        raise FigureInvalide("points : objet {\"M\": [\"A\", \"B\", \"1/2\"]} attendu (point M de [AB], AM = 1/2 AB)")
    for n, defn in extra.items():
        if not (isinstance(n, str) and 1 <= len(n) <= 3) or n in nommes:
            raise FigureInvalide(f"points : nom « {n} » invalide ou deja pris")
        if not (isinstance(defn, list) and len(defn) == 3):
            raise FigureInvalide(f"points.{n} : [\"A\", \"B\", t] attendu")
        a, b = defn[0], defn[1]
        if a not in nommes or b not in nommes:
            raise FigureInvalide(f"points.{n} : {a} ou {b} inconnu")
        k = float(_nombre(defn[2], f"points.{n}"))
        if not 0 <= k <= 1:
            raise FigureInvalide(f"points.{n} : t entre 0 et 1 (point du segment)")
        A, B = nommes[a], nommes[b]
        nommes[n] = tuple(A[i] + k * (B[i] - A[i]) for i in range(3))

    # Hauteur d'une pyramide : pied nomme, utilisable dans les cotes.
    hauteur = sol.get("hauteur", False)
    if hauteur not in (True, False):
        raise FigureInvalide("hauteur : true ou false")
    nom_pied = None
    if hauteur:
        if apex is None:
            raise FigureInvalide("hauteur : pyramides seulement (pour un prisme, coter une arete)")
        nom_pied = sol.get("nom_pied", "H")
        if not (isinstance(nom_pied, str) and 1 <= len(nom_pied) <= 3):
            raise FigureInvalide("nom_pied : 1 a 3 caracteres")
        pied_xyz = (apex[1][0], apex[1][1], 0.0)
        existant = [n for n, q in nommes.items() if _norme3(_sous(q, pied_xyz)) < 1e-9]
        if existant:
            nom_pied = existant[0]
        elif nom_pied in nommes:
            raise FigureInvalide(f"nom_pied : « {nom_pied} » deja pris")
        else:
            nommes[nom_pied] = pied_xyz

    def nomme(n, quoi):
        if n not in nommes:
            raise FigureInvalide(f"{quoi} : point « {n} » inconnu ({', '.join(nommes)})")
        return nommes[n]

    # Pyramide inscrite (cube ou pave) : le contenant en traits fins.
    pyr = sol.get("pyramide")
    pyr_S, pyr_faces = None, None
    if pyr is not None:
        if sorte not in ("cube", "pave"):
            raise FigureInvalide("pyramide : inscrite dans un cube ou un pave seulement")
        if not (isinstance(pyr, dict) and isinstance(pyr.get("base"), list) and len(pyr["base"]) >= 3
                and isinstance(pyr.get("sommet"), str)):
            raise FigureInvalide("pyramide : {\"base\": [\"A\", \"B\", \"C\"...], \"sommet\": \"G\"} attendu")
        base = pyr["base"]
        if len(set(base + [pyr["sommet"]])) != len(base) + 1:
            raise FigureInvalide("pyramide : sommets en double")
        pyr_S = {n: nomme(n, "pyramide") for n in base + [pyr["sommet"]]}
        b0, b1, b2 = (pyr_S[n] for n in base[:3])
        nrm = _vect(_sous(b1, b0), _sous(b2, b0))
        if _norme3(nrm) < 1e-9:
            raise FigureInvalide("pyramide : trois premiers points de la base alignes")
        for n in base[3:]:
            if abs(_scal(nrm, _sous(pyr_S[n], b0))) > 1e-9 * _norme3(nrm):
                raise FigureInvalide(f"pyramide : la base n'est pas plane ({n})")
        if abs(_scal(nrm, _sous(pyr_S[pyr["sommet"]], b0))) < 1e-9 * _norme3(nrm):
            raise FigureInvalide("pyramide : le sommet est dans le plan de la base")
        sm = pyr["sommet"]
        pyr_faces = [list(base)] + [[sm, base[k], base[(k + 1) % len(base)]] for k in range(len(base))]

    # Cadrage : sommets et points, plus une marge pour les cotes.
    cotes = sol.get("cotes", [])
    marge = 46 if cotes else 18
    uv = [_projette(q) for q in nommes.values()]
    ecran, s = _cadrage(uv, gauche + marge, droite - marge, y0, t)

    def E(q):
        return ecran(*_projette(q))
    centre = (sum(E(q)[0] for q in S.values()) / len(S), sum(E(q)[1] for q in S.values()) / len(S))
    corps: list[str] = []
    fv = _faces_vues(S, faces)

    # Face coloriee : liste de sommets, ou avant / dessus / droite (cube, pave).
    face_c = sol.get("face")
    face_set = None
    if face_c is not None:
        if isinstance(face_c, str) and sorte in ("cube", "pave") and face_c in ("avant", "dessus", "droite"):
            face_set = {renom[n] for n in {"avant": "ABCD", "dessus": "DCGH", "droite": "BCGF"}[face_c]}
        elif isinstance(face_c, list):
            face_set = set(face_c)
        if face_set is None or not any(set(f_) == face_set for f_ in faces):
            raise FigureInvalide("face : liste des sommets d'une face (ou avant, dessus, droite pour un cube, un pave)")

    def poly(pts_, remplissage, extra_=""):
        chemin = " ".join(f"{x:.1f},{y:.1f}" for x, y in pts_)
        corps.append(f'<polygon points="{chemin}" fill="{remplissage}" stroke="none"{extra_}/>')

    contenant = pyr is not None
    # Aretes a completer : lues avant le remplissage, car le bord d'une face
    # coloriee trahirait l'arete absente ; on ne colorie alors aucune face.
    a_comp = set()
    for paire in sol.get("a_completer", []):
        a, b = _paire(paire, "a_completer")
        k = frozenset((a, b))
        if k not in aretes:
            raise FigureInvalide(f"a_completer : [{a}{b}] n'est pas une arete du solide")
        a_comp.add(k)
    rendu_ac = sol.get("rendu_a_completer", "absente")
    if rendu_ac not in ("absente", "pointille"):
        raise FigureInvalide("rendu_a_completer : \"absente\" ou \"pointille\"")
    if not contenant and not a_comp:
        for face, nrm, vue in fv:
            if vue:
                if face_set is not None and set(face) == face_set:
                    teinte = REMPLI
                elif nrm[2] > 0.7:
                    teinte = "#f1f5f9"
                elif nrm[1] < -0.7:
                    teinte = "#ffffff"
                else:
                    teinte = "#e2e8f0"
                poly([E(S[n]) for n in face], teinte)
    if face_set is not None:
        for face, nrm, vue in fv:
            if set(face) == face_set and (not vue or contenant or a_comp):
                poly([E(S[n]) for n in face], REMPLI, ' fill-opacity="0.5"')

    # Section par un plan.
    coupe = sol.get("coupe")
    if coupe is not None:
        corps.append(_section_polyedre(coupe, S, aretes, nommes, E))

    # Aretes : cachees en pointilles, a completer absentes ou en pointilles fins.
    couleur_ar = DOUX if contenant else TRAIT
    traces: list[tuple[str, str]] = []           # segments dessines (pour les cotes)
    traits_ecran: list = []                      # segments ecran (pour placer les textes)
    for vue_voulue in (False, True):
        for k, ((a, b), vue) in aretes.items():
            if vue != vue_voulue:
                continue
            (x1, y1), (x2, y2) = E(S[a]), E(S[b])
            if k in a_comp:
                if rendu_ac == "pointille":
                    corps.append(f'<line x1="{x1:.1f}" y1="{y1:.1f}" x2="{x2:.1f}" y2="{y2:.1f}" stroke="{DOUX}" '
                                 f'stroke-width="1.6" stroke-dasharray="1.5 4" stroke-linecap="round"/>')
                    traits_ecran.append(((x1, y1), (x2, y2)))
                continue
            extra_ = ' stroke-dasharray="4 3"' if not vue else ""
            ep = (1.1 if not vue else 1.4) if contenant else (1.2 if not vue else 1.8)
            corps.append(f'<line x1="{x1:.1f}" y1="{y1:.1f}" x2="{x2:.1f}" y2="{y2:.1f}" stroke="{couleur_ar}" '
                         f'stroke-width="{ep}" stroke-linecap="round"{extra_}/>')
            traces.append((a, b))
            traits_ecran.append(((x1, y1), (x2, y2)))
    voisins = {n: [] for n in nommes}
    for a, b in traces:
        voisins[a].append(E(nommes[b]))
        voisins[b].append(E(nommes[a]))

    if pyr is not None:
        pfv = _faces_vues(pyr_S, pyr_faces)
        for face, _, vue in pfv:
            if vue:
                poly([E(pyr_S[n]) for n in face], REMPLI, ' fill-opacity="0.35"')
        par = _aretes(pfv)
        for vue_voulue in (False, True):
            for (a, b), vue in par.values():
                if vue != vue_voulue:
                    continue
                (x1, y1), (x2, y2) = E(pyr_S[a]), E(pyr_S[b])
                extra_ = ' stroke-dasharray="4 3"' if not vue else ""
                corps.append(f'<line x1="{x1:.1f}" y1="{y1:.1f}" x2="{x2:.1f}" y2="{y2:.1f}" stroke="{ACCENT}" '
                             f'stroke-width="{1.4 if not vue else 2.2}" stroke-linecap="round"{extra_}/>')
                traces.append((a, b))
                traits_ecran.append(((x1, y1), (x2, y2)))
                voisins[a].append(E(pyr_S[b]))
                voisins[b].append(E(pyr_S[a]))

    # Hauteur : pointilles du sommet au pied, pied marque, angle droit.
    if hauteur:
        sx, sy = E(S[renom[apex[0]]])
        hx, hy = E(nommes[nom_pied])
        if nom_pied not in S:
            corps.append(f'<line x1="{sx:.1f}" y1="{sy:.1f}" x2="{hx:.1f}" y2="{hy:.1f}" stroke="{ACCENT}" '
                         f'stroke-width="1.6" stroke-dasharray="5 3"/>')
            corps.append(f'<circle cx="{hx:.1f}" cy="{hy:.1f}" r="2.5" fill="{ACCENT}"/>')
            traits_ecran.append(((sx, sy), (hx, hy)))
        traces.append((renom[apex[0]], nom_pied))
        voisins[renom[apex[0]]].append((hx, hy))
        voisins[nom_pied].append((sx, sy))
        # Petit carre dans le plan de face (vraie grandeur en cavaliere), du
        # cote de l'interieur de la base.
        q = nommes[nom_pied]
        k = 9 / s
        cx_base = sum(S[n][0] for n in S if n != renom[apex[0]]) / (len(S) - 1)
        sens = 1 if cx_base >= q[0] else -1
        c1 = E((q[0] + sens * k, q[1], q[2]))
        c2 = E((q[0] + sens * k, q[1], q[2] + k))
        c3 = E((q[0], q[1], q[2] + k))
        corps.append(f'<path d="M{c1[0]:.1f},{c1[1]:.1f} L{c2[0]:.1f},{c2[1]:.1f} L{c3[0]:.1f},{c3[1]:.1f}" '
                     f'fill="none" stroke="{ACCENT}" stroke-width="1.4"/>')
        traits_ecran += [(c1, c2), (c2, c3)]
        voisins[nom_pied].append(c1)

    # Segments supplementaires (diagonale, candidats d'une arete a completer).
    noms_seg = []
    for i, sg in enumerate(sol.get("segments", [])):
        if not isinstance(sg, dict):
            raise FigureInvalide(f"segments {i + 1} : objet {{\"de\": \"A\", \"a\": \"G\"}} attendu")
        a, b = sg.get("de"), sg.get("a")
        A, B = nomme(a, f"segments {i + 1}"), nomme(b, f"segments {i + 1}")
        if _norme3(_sous(A, B)) < 1e-9:
            raise FigureInvalide(f"segments {i + 1} : extremites confondues")
        if sg.get("style", "plein") not in ("plein", "pointille"):
            raise FigureInvalide(f"segments {i + 1} : style \"plein\" ou \"pointille\"")
        coul = TRAIT if sg.get("couleur") == "trait" else ACCENT
        (x1, y1), (x2, y2) = E(A), E(B)
        extra_ = ' stroke-dasharray="5 3"' if sg.get("style") == "pointille" else ""
        corps.append(f'<line x1="{x1:.1f}" y1="{y1:.1f}" x2="{x2:.1f}" y2="{y2:.1f}" stroke="{coul}" '
                     f'stroke-width="1.8" stroke-linecap="round"{extra_}/>')
        traces.append((a, b))
        traits_ecran.append(((x1, y1), (x2, y2)))
        voisins[a].append((x2, y2))
        voisins[b].append((x1, y1))
        if sg.get("nom"):
            noms_seg.append(((x1, y1), (x2, y2), str(sg["nom"])[:3]))

    # Textes, places pour ne toucher ni trait ni autre texte : noms des
    # sommets et des points, puis noms des segments, puis cotes.
    forcees = sol.get("etiquettes", {})
    if not isinstance(forcees, dict):
        raise FigureInvalide("etiquettes : objet {\"A\": \"bas_gauche\"} attendu")
    a_nommer = list(S) if lettres else []
    a_nommer += [n for n in extra if not n.startswith("_")]
    if hauteur and nom_pied not in S and lettres:
        a_nommer.append(nom_pied)
    xg, xd, hmax = cadre
    taille = 13 if (xd - xg) > 150 else 11
    boites: list = []
    for n in a_nommer:
        x, y = E(nommes[n])
        boites.append((x - 3, y - 3, x + 3, y + 3))      # le point lui-meme
    for n in a_nommer:
        x, y = E(nommes[n])
        if n in extra:
            corps.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="2.5" fill="{TRAIT}"/>')
        if n in forcees:
            if forcees[n] not in PLACES_ETIQUETTE:
                raise FigureInvalide(f"etiquettes.{n} : {', '.join(PLACES_ETIQUETTE)}")
            dx, dy = PLACES_ETIQUETTE[forcees[n]]
            nd = math.hypot(dx, dy)
            cands = [(x + dx / nd * 12, y + dy / nd * 12 + 4.5, "middle", 0)]
        else:
            gx_, gy_ = _dir_etiquette((x, y), voisins.get(n, []), centre)
            ref = math.atan2(gy_, gx_)
            cands = []
            for j in range(16):
                ang = ref + j * math.pi / 8
                for dist, pen_d in ((12, 0), (16, 1.5)):
                    cands.append((x + math.cos(ang) * dist, y + math.sin(ang) * dist + 4.5, "middle",
                                  2 * (1 - math.cos(ang - ref)) + pen_d))
        tx, ty, _ = _placer(cands, n, taille, traits_ecran, boites, cadre)
        corps.append(_texte(tx, ty, n, taille, gras=True))
    for a, b, nom in noms_seg:
        cands = [c for c in _candidats_cote(a, b, centre) if c[2] != "sur"]
        tx, ty, ancre = _placer(cands, nom, 13, traits_ecran, boites, cadre, (a, b))
        corps.append(_texte(tx, ty, nom, 13, ancre=ancre, couleur=ACCENT, gras=True)
                     .replace("<text ", '<text stroke="#ffffff" stroke-width="3" paint-order="stroke" ', 1))

    # Cotes : sur un segment dessine ; texte calcule, ou controle s'il est chiffre.
    deja = {frozenset(tr) for tr in traces}
    for i, ct in enumerate(cotes):
        if not (isinstance(ct, dict) and "arete" in ct):
            raise FigureInvalide(f"cotes {i + 1} : {{\"arete\": [\"A\", \"B\"], \"texte\": \"8 cm\"}} attendu")
        a, b = _paire(ct["arete"], f"cotes {i + 1}")
        A, B = nomme(a, f"cotes {i + 1}"), nomme(b, f"cotes {i + 1}")
        if frozenset((a, b)) not in deja:
            raise FigureInvalide(f"cotes {i + 1} : [{a}{b}] n'est pas dessine (arete absente ? ajouter un segment)")
        longueur = _norme3(_sous(A, B))
        if "texte" in ct:
            texte = str(ct["texte"])[:10]
            _controle_cote(texte, longueur, f"cotes {i + 1}")
        else:
            if not dims_donnees:
                raise FigureInvalide(f"cotes {i + 1} : cote calculee sans \"dimensions\" ; donner les dimensions")
            texte = _cote_auto(longueur, unite, f"cotes {i + 1}")
        if texte:
            cands = _candidats_cote(E(A), E(B), centre, ct.get("cote"))
            tx, ty, ancre = _placer(cands, texte, taille, traits_ecran, boites, cadre, (E(A), E(B)))
            corps += _ecrire_cote(tx, ty, ancre, texte, taille)
    return corps


def _section_polyedre(coupe, S: dict, aretes: dict, nommes: dict, E) -> str:
    """Section d'un polyedre convexe par un plan : polygone colorie."""
    if not isinstance(coupe, dict):
        raise FigureInvalide("coupe : objet attendu")
    if "plan" in coupe:
        trois = coupe["plan"]
        if not (isinstance(trois, list) and len(trois) == 3 and all(n in nommes for n in trois)):
            raise FigureInvalide("coupe.plan : trois points nommes du solide (sommets ou points)")
        p0, p1, p2 = (nommes[n] for n in trois)
        nrm = _vect(_sous(p1, p0), _sous(p2, p0))
        if _norme3(nrm) < 1e-9:
            raise FigureInvalide("coupe.plan : trois points alignes")
    elif "parallele" in coupe:
        axe = {"base": 2, "avant": 1, "cote": 0}.get(coupe["parallele"])
        if axe is None:
            raise FigureInvalide("coupe.parallele : \"base\" (plan horizontal), \"avant\" (de face) ou \"cote\"")
        pos = _nombre(coupe.get("position"), "coupe.position")
        if not 0 < pos < 1:
            raise FigureInvalide("coupe.position : fraction strictement entre 0 et 1 (depuis le bas, l'avant ou la gauche)")
        vals = [q[axe] for q in S.values()]
        c = min(vals) + float(pos) * (max(vals) - min(vals))
        p0 = tuple(c if i == axe else 0.0 for i in range(3))
        nrm = tuple(1.0 if i == axe else 0.0 for i in range(3))
    else:
        raise FigureInvalide("coupe : {\"parallele\": ..., \"position\": t} ou {\"plan\": [\"M\", \"N\", \"P\"]}")
    nn = _norme3(nrm)
    cotes_ = {n: _scal(nrm, _sous(q, p0)) / nn for n, q in S.items()}
    if all(v >= -1e-9 for v in cotes_.values()) or all(v <= 1e-9 for v in cotes_.values()):
        raise FigureInvalide("coupe : le plan ne traverse pas le solide (il le touche au plus sur une face)")
    pts = []
    for (a, b), _ in aretes.values():
        da, db = cotes_[a], cotes_[b]
        if abs(da) <= 1e-9:
            pts.append(S[a])
        if abs(db) <= 1e-9:
            pts.append(S[b])
        if da * db < 0 and abs(da) > 1e-9 and abs(db) > 1e-9:
            k = da / (da - db)
            pts.append(tuple(S[a][i] + k * (S[b][i] - S[a][i]) for i in range(3)))
    uniques = []
    for q in pts:
        if all(_norme3(_sous(q, r)) > 1e-7 for r in uniques):
            uniques.append(q)
    if len(uniques) < 3:
        raise FigureInvalide("coupe : section reduite a un point ou un segment")
    g = tuple(sum(q[i] for q in uniques) / len(uniques) for i in range(3))
    e1 = _sous(uniques[0], g)
    e1 = tuple(x / _norme3(e1) for x in e1)
    e2 = _vect(tuple(x / nn for x in nrm), e1)
    uniques.sort(key=lambda q: math.atan2(_scal(_sous(q, g), e2), _scal(_sous(q, g), e1)))
    chemin = " ".join(f"{E(q)[0]:.1f},{E(q)[1]:.1f}" for q in uniques)
    return (f'<polygon points="{chemin}" fill="{REMPLI_FORT}" fill-opacity="0.75" stroke="{ACCENT}" '
            f'stroke-width="1.6" stroke-linejoin="round"/>')


def _dessin_rond_cote(sorte, d, dims_donnees, unite, couche, gauche, droite, y0, t, sol, cadre) -> list[str]:
    """Cylindre, cone, boule a proportions vraies, annotes."""
    for cle in ("a_completer", "pyramide", "pied", "segments", "etiquettes"):
        if cle in sol:
            raise FigureInvalide(f"{cle} : pas pour un {sorte}")
    if sorte != "boule" and ("points" in sol or "grand_cercle" in sol):
        raise FigureInvalide("points, grand_cercle : boule seulement")
    r = float(d["rayon"])
    h = float(d.get("hauteur", 0))
    cotes = sol.get("cotes", [])
    marge = 46 if cotes else 18
    W = droite - gauche - 2 * marge
    xm = (gauche + droite) / 2
    corps: list[str] = []
    xg, xd, hmax = cadre
    defaut_noms = {"cylindre": ["O", "O'"], "cone": ["S", "O"], "boule": ["O"]}[sorte]
    lettres = sol.get("sommets", False)
    noms = defaut_noms
    if isinstance(lettres, list):
        if len(lettres) != len(defaut_noms) or not all(isinstance(n, str) and 1 <= len(n) <= 3 for n in lettres):
            raise FigureInvalide(f"sommets : {len(defaut_noms)} noms attendus ({', '.join(defaut_noms)})")
        noms = lettres
    hauteur = sol.get("hauteur", False)
    if hauteur not in (True, False) or (hauteur and sorte == "boule"):
        raise FigureInvalide("hauteur : true ou false, cone ou cylindre")
    coupe = sol.get("coupe")
    if coupe is not None and not isinstance(coupe, dict):
        raise FigureInvalide("coupe : objet attendu")
    trait_ = f'stroke="{TRAIT}" stroke-width="1.8"'
    pointille = f'stroke="{TRAIT}" stroke-width="1.2" stroke-dasharray="4 3"'
    segs: dict[str, tuple] = {}            # grandeur -> (a, b, cote par defaut, longueur)
    marques: list[tuple] = []              # (x, y, nom, direction)

    def point(x, y, nom, dx, dy):
        corps.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="2.5" fill="{TRAIT}"/>')
        marques.append((x, y, nom, dx, dy))

    if sorte == "boule":
        pts_b = sol.get("points", [])
        if not isinstance(pts_b, list):
            raise FigureInvalide("points : liste [{\"nom\": \"A\", \"distance\": 5, \"angle\": 30}] pour une boule")
        lus = []
        for i, q in enumerate(pts_b):
            if not isinstance(q, dict) or not isinstance(q.get("nom"), str) or not 1 <= len(q["nom"]) <= 3:
                raise FigureInvalide(f"points {i + 1} : {{\"nom\": \"A\", \"distance\": 5, \"angle\": 30}} attendu")
            dist = _nombre(q.get("distance"), f"points {i + 1}.distance")
            if dist < 0 or dist > 2 * d["rayon"]:
                raise FigureInvalide(f"points {i + 1} : distance au centre entre 0 et deux rayons")
            ang = float(_nombre(q.get("angle", [35, 150, 250, 320, 100, 200][i % 6]), f"points {i + 1}.angle"))
            lus.append((q["nom"], float(dist), ang))
        ext = max([r] + [dd for _, dd, _ in lus]) * 1.02
        s = _echelle_commune(min(W / (2 * ext), t / (2 * ext)))
        R = r * s
        cx, cy = xm, y0 - ext * s
        corps.append(f'<circle cx="{cx:.1f}" cy="{cy:.1f}" r="{R:.1f}" fill="#f8fafc" {trait_}/>')
        gc = sol.get("grand_cercle")
        if gc not in (None, "equateur", "meridien"):
            raise FigureInvalide("grand_cercle : \"equateur\" ou \"meridien\"")
        if gc == "equateur":
            corps.append(f'<ellipse cx="{cx:.1f}" cy="{cy:.1f}" rx="{R:.1f}" ry="{R * 0.3:.1f}" fill="{REMPLI}" fill-opacity="0.7" stroke="none"/>')
        if gc == "meridien":
            corps.append(f'<ellipse cx="{cx:.1f}" cy="{cy:.1f}" rx="{R * 0.3:.1f}" ry="{R:.1f}" fill="{REMPLI}" fill-opacity="0.7" stroke="none"/>')
            corps.append(f'<path d="M{cx:.1f},{cy - R:.1f} A{R * 0.3:.1f},{R:.1f} 0 0 1 {cx:.1f},{cy + R:.1f}" fill="none" stroke="{ACCENT}" stroke-width="1.6"/>')
            corps.append(f'<path d="M{cx:.1f},{cy - R:.1f} A{R * 0.3:.1f},{R:.1f} 0 0 0 {cx:.1f},{cy + R:.1f}" fill="none" stroke="{ACCENT}" stroke-width="1.1" stroke-dasharray="4 3"/>')
        coul_eq = ACCENT if gc == "equateur" else TRAIT
        corps.append(f'<path d="M{cx - R:.1f},{cy:.1f} A{R:.1f},{R * 0.3:.1f} 0 0 0 {cx + R:.1f},{cy:.1f}" '
                     f'fill="none" stroke="{coul_eq}" stroke-width="{1.6 if gc == "equateur" else 1.2}"/>')
        corps.append(f'<path d="M{cx - R:.1f},{cy:.1f} A{R:.1f},{R * 0.3:.1f} 0 0 1 {cx + R:.1f},{cy:.1f}" '
                     f'fill="none" stroke="{coul_eq}" stroke-width="1" stroke-dasharray="4 3"/>')
        if coupe is not None:
            if set(coupe) - {"distance", "nom"}:
                raise FigureInvalide("coupe : boule, {\"distance\": d} (plan horizontal a la distance d du centre, "
                                     "d > 0 au-dessus), \"nom\" du centre de la section")
            dd = _nombre(coupe.get("distance"), "coupe.distance")
            if abs(dd) >= d["rayon"]:
                raise FigureInvalide("coupe.distance : plus petite que le rayon (sinon le plan ne coupe pas la boule)")
            rs = math.sqrt(r * r - float(dd) ** 2)
            yh = cy - float(dd) * s
            corps.append(f'<ellipse cx="{cx:.1f}" cy="{yh:.1f}" rx="{rs * s:.1f}" ry="{rs * s * 0.3:.1f}" '
                         f'fill="{REMPLI_FORT}" fill-opacity="0.75" stroke="{ACCENT}" stroke-width="1.6"/>')
            segs["distance"] = ((cx, cy), (cx, yh), "gauche", abs(float(dd)))
            segs["rayon_section"] = ((cx, yh), (cx + rs * s, yh), "haut", rs)
            if coupe.get("nom"):
                point(cx, yh, str(coupe["nom"])[:3], -0.8, -0.6)
        a30 = math.radians(30)
        bord = (cx + R * math.cos(a30), cy - R * math.sin(a30))
        segs["rayon"] = ((cx, cy), bord, "haut", r)
        segs["diametre"] = ((cx - R * math.cos(a30), cy + R * math.sin(a30)), bord, "haut", 2 * r)
        if lettres:
            point(cx, cy, noms[0], -0.7, 0.7)
        for nom, dist, ang in lus:
            x, y = cx + dist * s * math.cos(math.radians(ang)), cy - dist * s * math.sin(math.radians(ang))
            corps.append(_ligne(x - 4, y - 4, x + 4, y + 4, epaisseur=1.6))
            corps.append(_ligne(x - 4, y + 4, x + 4, y - 4, epaisseur=1.6))
            marques.append((x, y, nom, math.cos(math.radians(ang)), -math.sin(math.radians(ang))))
        centre = (cx, cy)
    elif couche:                                   # cylindre couche, axe horizontal
        if coupe is not None:
            raise FigureInvalide("coupe : cylindre debout seulement")
        s = _echelle_commune(min(W / (h + 0.76 * r), t / (2 * r)))
        R, rx = r * s, 0.38 * r * s
        xl = xm - h * s / 2
        xr = xm + h * s / 2
        cy = y0 - R
        corps.append(f'<path d="M{xl:.1f},{cy - R:.1f} A{rx:.1f},{R:.1f} 0 0 0 {xl:.1f},{cy + R:.1f}" fill="none" {trait_}/>')
        corps.append(f'<path d="M{xl:.1f},{cy - R:.1f} A{rx:.1f},{R:.1f} 0 0 1 {xl:.1f},{cy + R:.1f}" fill="none" {pointille}/>')
        corps.append(_ligne(xl, cy - R, xr, cy - R, epaisseur=1.8))
        corps.append(_ligne(xl, cy + R, xr, cy + R, epaisseur=1.8))
        corps.append(f'<ellipse cx="{xr:.1f}" cy="{cy:.1f}" rx="{rx:.1f}" ry="{R:.1f}" fill="#f1f5f9" {trait_}/>')
        if hauteur or lettres:
            corps.append(f'<line x1="{xl:.1f}" y1="{cy:.1f}" x2="{xr:.1f}" y2="{cy:.1f}" stroke="{DOUX}" stroke-width="1.2" stroke-dasharray="5 3"/>')
        segs["rayon"] = ((xr, cy), (xr, cy - R), "droite", r)
        segs["diametre"] = ((xr, cy + R), (xr, cy - R), "droite", 2 * r)
        segs["hauteur"] = ((xl, cy + R), (xr, cy + R), "bas", h)
        if lettres:
            point(xl, cy, noms[0], -0.2, 1)
            point(xr, cy, noms[1], 0.2, 1)
        centre = (xm, cy)
    else:                                          # cylindre debout, cone
        haut_total = h + (0.76 if sorte == "cylindre" else 0.38) * r
        s = _echelle_commune(min(W / (2 * r), t / haut_total))
        R, ry = r * s, 0.38 * r * s
        cx, cyb = xm, y0 - ry
        corps.append(f'<path d="M{cx - R:.1f},{cyb:.1f} A{R:.1f},{ry:.1f} 0 0 0 {cx + R:.1f},{cyb:.1f}" fill="none" {trait_}/>')
        corps.append(f'<path d="M{cx - R:.1f},{cyb:.1f} A{R:.1f},{ry:.1f} 0 0 1 {cx + R:.1f},{cyb:.1f}" fill="none" {pointille}/>')
        yt = cyb - h * s
        if sorte == "cylindre":
            corps.append(_ligne(cx - R, cyb, cx - R, yt, epaisseur=1.8))
            corps.append(_ligne(cx + R, cyb, cx + R, yt, epaisseur=1.8))
            corps.append(f'<ellipse cx="{cx:.1f}" cy="{yt:.1f}" rx="{R:.1f}" ry="{ry:.1f}" fill="#f1f5f9" {trait_}/>')
            if hauteur or lettres:
                corps.append(f'<line x1="{cx:.1f}" y1="{cyb:.1f}" x2="{cx:.1f}" y2="{yt:.1f}" stroke="{DOUX}" stroke-width="1.2" stroke-dasharray="5 3"/>')
            segs["rayon"] = ((cx, yt), (cx + R, yt), "haut", r)
            segs["diametre"] = ((cx - R, yt), (cx + R, yt), "haut", 2 * r)
            segs["hauteur"] = ((cx + R, cyb), (cx + R, yt), "droite", h)
            if lettres:
                point(cx, cyb, noms[0], -0.8, 0.5)
                point(cx, yt, noms[1], -0.8, -0.5)
        else:
            corps.append(_ligne(cx - R, cyb, cx, yt, epaisseur=1.8))
            corps.append(_ligne(cx + R, cyb, cx, yt, epaisseur=1.8))
            if hauteur:
                corps.append(f'<line x1="{cx:.1f}" y1="{cyb:.1f}" x2="{cx:.1f}" y2="{yt:.1f}" stroke="{ACCENT}" stroke-width="1.6" stroke-dasharray="5 3"/>')
                corps.append(f'<path d="M{cx + 9:.1f},{cyb:.1f} L{cx + 9:.1f},{cyb - 9:.1f} L{cx:.1f},{cyb - 9:.1f}" fill="none" stroke="{ACCENT}" stroke-width="1.4"/>')
            segs["rayon"] = ((cx, cyb), (cx + R, cyb), "bas", r)
            segs["diametre"] = ((cx - R, cyb), (cx + R, cyb), "bas", 2 * r)
            segs["hauteur"] = ((cx, yt), (cx, cyb), "gauche", h)
            segs["generatrice"] = ((cx + R, cyb), (cx, yt), "droite", math.hypot(r, h))
            if lettres:
                marques.append((cx, yt, noms[0], 0, -1))
                point(cx, cyb, noms[1], -0.8, 0.6)
        if coupe is not None:
            par = coupe.get("parallele")
            if set(coupe) - {"parallele", "position"} or par not in (("base", "axe") if sorte == "cylindre" else ("base",)):
                raise FigureInvalide("coupe : {\"parallele\": \"base\", \"position\": t} (t de 0 a 1 depuis la base)"
                                     + (" ou {\"parallele\": \"axe\", \"position\": t} (t de -1 a 1 : ecart a l'axe "
                                        "en rayons, positif vers l'arriere)" if sorte == "cylindre" else ""))
            pos = float(_nombre(coupe.get("position"), "coupe.position"))
            if par == "base":
                if not 0 < pos < 1:
                    raise FigureInvalide("coupe.position : strictement entre 0 et 1")
                k = (1 - pos) if sorte == "cone" else 1.0
                corps.append(f'<ellipse cx="{cx:.1f}" cy="{cyb - pos * h * s:.1f}" rx="{R * k:.1f}" ry="{ry * k:.1f}" '
                             f'fill="{REMPLI_FORT}" fill-opacity="0.75" stroke="{ACCENT}" stroke-width="1.6"/>')
            else:
                if not -1 < pos < 1:
                    raise FigureInvalide("coupe.position : strictement entre -1 et 1")
                w = R * math.sqrt(1 - pos * pos)
                yb = cyb - pos * ry
                corps.append(f'<polygon points="{cx - w:.1f},{yb:.1f} {cx + w:.1f},{yb:.1f} {cx + w:.1f},{yb - h * s:.1f} '
                             f'{cx - w:.1f},{yb - h * s:.1f}" fill="{REMPLI_FORT}" fill-opacity="0.6" stroke="{ACCENT}" '
                             f'stroke-width="1.6" stroke-linejoin="round"/>')
        centre = (cx, cyb - h * s / 2)

    taille = 13 if (xd - xg) > 150 else 11
    a_ecrire = []
    for i, ct in enumerate(cotes):
        if not (isinstance(ct, dict) and ct.get("grandeur") in segs):
            raise FigureInvalide(f"cotes {i + 1} : {{\"grandeur\": ..., \"texte\": ...}} avec grandeur parmi "
                                 f"{', '.join(segs)}")
        a, b, cote_def, longueur = segs[ct["grandeur"]]
        if ct["grandeur"] in ("rayon", "diametre") or (ct["grandeur"] == "hauteur" and sorte == "cone" and not hauteur) \
                or ct["grandeur"] == "rayon_section" or ct["grandeur"] == "distance":
            tiret = ' stroke-dasharray="5 3"' if ct["grandeur"] in ("hauteur", "distance") else ""
            corps.append(f'<line x1="{a[0]:.1f}" y1="{a[1]:.1f}" x2="{b[0]:.1f}" y2="{b[1]:.1f}" stroke="{ACCENT}" '
                         f'stroke-width="1.6" stroke-linecap="round"{tiret}/>')
        if "texte" in ct:
            texte = str(ct["texte"])[:10]
            _controle_cote(texte, longueur, f"cotes {i + 1}")
        else:
            if not dims_donnees:
                raise FigureInvalide(f"cotes {i + 1} : cote calculee sans \"dimensions\" ; donner les dimensions")
            texte = _cote_auto(longueur, unite, f"cotes {i + 1}")
        if texte:
            a_ecrire.append((a, b, texte, ct.get("cote", cote_def)))
    # Textes places pour ne toucher ni trait ni autre texte (traits relus
    # dans le dessin deja fait).
    traits_ecran = _traits_svg(corps)
    boites = [(x - 3, y - 3, x + 3, y + 3) for x, y, *_ in marques]
    for x, y, nom, dx, dy in marques:
        ref = math.atan2(dy, dx)
        cands = []
        for j in range(16):
            ang = ref + j * math.pi / 8
            for dist, pen_d in ((13, 0), (17, 1.5)):
                cands.append((x + math.cos(ang) * dist, y + math.sin(ang) * dist + 4.5, "middle",
                              3 * (1 - math.cos(ang - ref)) + pen_d))
        tx, ty, _ = _placer(cands, nom, taille, traits_ecran, boites, cadre)
        corps.append(_texte(tx, ty, nom, taille, gras=True))
    for a, b, texte, cote in a_ecrire:
        tx, ty, ancre = _placer(_candidats_cote(a, b, centre, cote), texte, taille, traits_ecran, boites, cadre,
                                (a, b))
        corps += _ecrire_cote(tx, ty, ancre, texte, taille)
    return corps


def _traits_svg(corps: list[str]) -> list:
    """Segments ecran approchant les traits deja dessines (lignes, polygones,
    ellipses, cercles, demi-ellipses), pour placer les textes a cote."""
    traits = []

    def att(el):
        return dict(re.findall(r'([\w-]+)="([^"]*)"', el))

    def ellipse(cx, cy, rx, ry, de=0.0, a=2 * math.pi, n=24):
        pts = [(cx + rx * math.cos(de + a * k / n), cy + ry * math.sin(de + a * k / n)) for k in range(n + 1)]
        traits.extend(zip(pts, pts[1:]))

    for el in corps:
        v = att(el)
        if el.startswith("<line"):
            traits.append(((float(v["x1"]), float(v["y1"])), (float(v["x2"]), float(v["y2"]))))
        elif el.startswith("<ellipse"):
            ellipse(float(v["cx"]), float(v["cy"]), float(v["rx"]), float(v["ry"]))
        elif el.startswith("<circle") and float(v["r"]) > 4:
            ellipse(float(v["cx"]), float(v["cy"]), float(v["r"]), float(v["r"]))
        elif el.startswith("<polygon"):
            pts = [tuple(map(float, q.split(","))) for q in v["points"].split()]
            traits.extend(zip(pts, pts[1:] + pts[:1]))
        elif el.startswith("<path"):
            d = v.get("d", "")
            m = re.match(r"M([\d.-]+),([\d.-]+) A([\d.-]+),([\d.-]+) 0 \d (\d) ([\d.-]+),([\d.-]+)", d)
            if m:
                x1, y1, rx, ry, sw, x2, y2 = (float(g) for g in m.groups())
                cx, cy = (x1 + x2) / 2, (y1 + y2) / 2
                if abs(y2 - y1) < 1e-6:                      # demi-ellipse horizontale
                    bas = (sw == 0) == (x2 > x1)
                    ellipse(cx, cy, abs(x2 - x1) / 2, ry, 0.0 if bas else math.pi, math.pi)
                else:                                         # demi-ellipse verticale
                    droite = (sw == 1) == (y2 > y1)
                    ellipse(cx, cy, rx, abs(y2 - y1) / 2, -math.pi / 2 if droite else math.pi / 2, math.pi)
            else:
                nb = [float(x) for x in re.findall(r"-?[\d.]+", d)]
                pts = list(zip(nb[0::2], nb[1::2]))
                traits.extend(zip(pts, pts[1:]))
    return traits


SOLIDES = ("cube", "pave", "pyramide", "pyramide_triangle", "prisme", "prisme_hexagone",
           "cylindre", "cone", "boule")


def _solide(p: dict) -> tuple[str, str]:
    """Un ou plusieurs solides en perspective cavaliere, aretes cachees en pointilles.

    params :
      solides   liste de 1 a 4 solides : {"type": ..., "nom": "A", "sommets": true,
                "face": "avant" | "dessus" | "droite"}
                types : cube, pave, pyramide (base carree), pyramide_triangle,
                prisme (droit, base triangle), prisme_hexagone, cylindre, cone, boule
                "sommets" : lettres aux sommets (cube, pave, pyramides)
                "face" : une face coloriee (cube, pave)
                "nom" : nom ecrit sous le solide (pour un QCM)

    Solide cote, a proportions vraies (etape 8b). Des qu'un solide porte l'une
    des cles suivantes, il est dessine a l'echelle de ses dimensions, ses aretes
    cachees sont calculees, et ce qui est ecrit est calcule ou controle. Sans
    elles, le dessin d'avant est garde tel quel.
      dimensions  nombres exacts (entier, "2.5", "7/2"), par type :
                    cube {"arete"} ; pave {"longueur", "largeur", "hauteur"}
                    (longueur de face, largeur en profondeur) ;
                    pyramide {"cote"} ou {"longueur", "largeur"}, et "hauteur" ;
                    pyramide_triangle et prisme {"base", "hauteur_base",
                    "decalage", "hauteur"} : triangle de base "base", de hauteur
                    "hauteur_base", dont le sommet est a "decalage" de l'extremite
                    gauche de la base (defaut : la moitie, triangle isocele ;
                    0 : triangle rectangle) ; prisme_hexagone {"cote", "hauteur"} ;
                    cylindre et cone {"rayon", "hauteur"} ; boule {"rayon"}.
                  Sans dimensions : les proportions de l'ancien dessin, et pas
                  de cote calculee. Rapport de 10 au plus entre deux dimensions.
      unite       texte des cotes calculees (defaut "cm")
      sommets     true, ou liste de noms remplacant ceux par defaut, dans l'ordre :
                    cube, pave A B C D (face avant, depuis le bas gauche, sens
                    inverse des aiguilles) puis E F G H (derriere A B C D) ;
                    pyramide A B C D (base, A et B devant) puis S ;
                    pyramide_triangle A B C puis S ; prisme A B C puis D E F
                    (D en face de A) ; prisme_hexagone A a F puis G a L ;
                    cylindre O (centre du bas, ou de gauche couche) et O' ;
                    cone S et O ; boule O.
      etiquettes  {"A": "bas_gauche"} : place forcee d'un nom (haut, bas, gauche,
                  droite, haut_gauche...) ; sinon dans le plus grand angle libre
      position    "debout" (defaut) ou "couche" (prismes : base de face, en vraie
                  grandeur, le prisme pose sur une face laterale ; cylindre : axe
                  horizontal) ; la base n'est alors pas « la face du dessous »
      cotes       liste ; polyedres : {"arete": ["A", "B"], "texte": "8 cm",
                  "cote": "gauche"} sur un segment dessine (arete, hauteur,
                  segment ajoute) ; ronds : {"grandeur": "rayon" | "diametre" |
                  "hauteur" | "generatrice" (cone) | "distance" | "rayon_section"
                  (boule coupee), "texte": ...} (le segment est trace).
                  Sans "texte", la longueur exacte est ecrite avec l'unite (si
                  elle est decimale). Un texte chiffre est CONTROLE : valeur
                  exacte ou arrondie au rang ecrit (« ≈ 7,2 cm »), sinon refus.
                  « ? », « x », « h » sont libres. "cote" force le cote du texte.
      hauteur     true : pyramide, hauteur en pointilles du sommet a son pied
                  (pied marque, angle droit), pied nomme "nom_pied" (defaut "H")
                  et utilisable dans les cotes ; cone : hauteur [SO] et angle
                  droit ; cylindre : axe [OO'] en pointilles
      pied        pyramides : "centre" (defaut) ou un sommet de la base au-dessus
                  duquel est le sommet S (pyramide dont une arete est la hauteur)
      points      polyedres : {"M": ["A", "B", "1/2"]}, point M de [AB] avec
                  AM = 1/2 AB, marque et nomme (un nom commencant par "_" n'est
                  pas montre) ; utilisable partout (cotes, coupe, pyramide...) ;
                  boule : [{"nom": "A", "distance": 5, "angle": 30}] : point a
                  cette distance du centre, dans le plan de face (angle en degres,
                  0 a droite, 90 en haut) : sur, dans ou hors de la boule selon
                  la distance, exactement
      segments    polyedres : [{"de": "A", "a": "G", "nom": "a", "style":
                  "pointille", "couleur": "trait"}] : diagonale, segment
                  candidat d'un QCM (nom ecrit au milieu), en bleu par defaut
      a_completer polyedres : [["E", "F"]] aretes a completer, absentes du dessin
                  ("rendu_a_completer": "absente", defaut) ou en pointilles fins
                  gris ("pointille"), distincts des aretes cachees
      coupe       section coloriee par un plan :
                    polyedres {"parallele": "base" | "avant" | "cote", "position":
                    t} (plan horizontal, de face ou de cote, a la fraction t de
                    la hauteur, de la profondeur ou de la largeur, depuis le bas,
                    l'avant ou la gauche) ou {"plan": ["M", "N", "P"]} (plan par
                    trois points nommes, par exemple parallele a une arete) ;
                    cylindre {"parallele": "base" | "axe", "position": t} (axe :
                    t entre -1 et 1, ecart a l'axe en rayons, positif vers
                    l'arriere) ; cone {"parallele": "base", "position": t} ;
                    boule {"distance": d, "nom": "H"} (plan horizontal a d du
                    centre, au-dessus si d > 0 ; centre de la section nomme)
      pyramide    cube ou pave : {"base": ["A", "B", "C", "D"], "sommet": "G"},
                  pyramide inscrite (sommets du solide ou "points"), en bleu, le
                  contenant en traits fins gris
      grand_cercle  boule : "equateur" ou "meridien", colorie
      face        aussi une liste de sommets : ["A", "B", "F", "E"]
    Au niveau de la figure (a cote de "solides") :
      meme_echelle  true : tous les solides, cotes et de meme unite, sont dessines
                  a la plus petite de leurs echelles propres (deux longueurs
                  egales dessinees egales d'un solide a l'autre ; comparer des
                  volumes ou des hauteurs). Defaut : chacun a l'echelle de sa case.
    Le texte alternatif reste « Solide en perspective » : ne jamais y ecrire la
    nature d'une section, la longueur cherchee ou la position d'un point.
    """
    liste = p.get("solides")
    if not (isinstance(liste, list) and 1 <= len(liste) <= 4):
        raise FigureInvalide("solides : liste de 1 a 4 solides")
    seul = len(liste) == 1
    t = 170 if seul else 72
    # Seul, le solide garde de la place a droite pour la fuyante et les lettres
    # des sommets (lettre C d une pyramide coupee, lot 4b L2).
    case = t + (100 if seul else 14)
    L = max(case * len(liste), 160)
    H = t + (60 if seul else 44)
    cotes = [k for k, sol in enumerate(liste) if isinstance(sol, dict) and sol.get("type") in SOLIDES
             and _solide_cote_demande(sol)]
    imposee = None
    meme = p.get("meme_echelle", False)
    if meme not in (True, False):
        raise FigureInvalide("meme_echelle : true ou false")
    if meme:
        # Sur demande seulement : d'office, une boule ou un cone voisin d'un grand
        # solide devenait minuscule dans les figures ou l'on nomme les solides.
        unites = {liste[k].get("unite", "cm") for k in cotes}
        if len(cotes) < 2 or len(unites) != 1 or len(cotes) != len(liste):
            raise FigureInvalide("meme_echelle : au moins deux solides, tous cotes (dimensions), de meme unite")
        propres = []
        for k in cotes:
            _ECHELLE["imposee"], _ECHELLE["vues"] = None, []
            _dessin_solide_cote(liste[k]["type"], case * k + 2, case * (k + 1) - 2, H - 34, t, liste[k],
                                (case * k, case * (k + 1), H))
            propres.append(_ECHELLE["vues"][-1])
        imposee = min(propres)
    _ECHELLE["imposee"], _ECHELLE["vues"] = imposee, []
    try:
        corps = _corps_solides(liste, seul, t, case, H)
    finally:
        _ECHELLE["imposee"], _ECHELLE["vues"] = None, []
    alt = "Solide en perspective" if seul else f"{len(liste)} solides en perspective"
    return _svg(L, H, corps, alt), alt


def _corps_solides(liste: list, seul: bool, t: float, case: float, H: float) -> list[str]:
    """Le dessin de chaque solide dans sa case (echelle commune deja posee)."""
    corps: list[str] = []
    for k, sol in enumerate(liste):
        if not isinstance(sol, dict) or sol.get("type") not in SOLIDES:
            raise FigureInvalide(f"solide {k + 1} : type parmi {', '.join(SOLIDES)}")
        x0 = case * k + (case - t) / 2 + (6 if seul else 0)
        y0 = H - (34 if not seul else 26)
        if _solide_cote_demande(sol):
            marge = 6 if seul else 2
            corps += _dessin_solide_cote(sol["type"], case * k + marge, case * (k + 1) - marge, y0, t, sol,
                                         (case * k, case * (k + 1), H))
        else:
            corps += _dessin_solide(sol["type"], x0, y0, t, sol)
        if sol.get("nom"):
            corps.append(_texte(case * k + case / 2, H - 8, str(sol["nom"])[:3], 15, gras=True))
    return corps


def _cubes(p: dict) -> tuple[str, str]:
    """Assemblage de cubes identiques en perspective cavaliere.

    params :
      hauteurs  tableau de rangees, de l'ARRIERE vers l'AVANT ; chaque rangee
                donne, de gauche a droite, le nombre de cubes empiles sur chaque
                case (0 a 5). Ex. [[2, 1], [1, 0]] : 2 rangees de 2 cases.
                Au plus 4 rangees et 6 colonnes.
      marque    [rangee, colonne, etage] d'un cube a colorier (etage 0 = en bas)
      fleche    sens de la vue (facultatif) : "avant" (fleche dans le sens des
                fuyantes, vers la face avant), "droite", "gauche" ou "dessus" ;
                fixe ce que « vue de face » ou « vue de droite » veut dire sans
                le dire en mots. Sans fleche, rendu inchange.
    Un cube cache par d'autres n'est pas visible, comme sur un vrai dessin : la
    description fait foi pour le nombre total (validateur, corrige).
    """
    hs = p.get("hauteurs")
    if not (isinstance(hs, list) and 1 <= len(hs) <= 4 and all(isinstance(r, list) for r in hs)):
        raise FigureInvalide("hauteurs : 1 a 4 rangees")
    nc = len(hs[0])
    if not 1 <= nc <= 6 or any(len(r) != nc for r in hs):
        raise FigureInvalide("hauteurs : rangees de meme longueur, 1 a 6 colonnes")
    for r in hs:
        for v in r:
            if not (isinstance(v, int) and not isinstance(v, bool) and 0 <= v <= 5):
                raise FigureInvalide("hauteurs : entiers de 0 a 5")
    marque = p.get("marque")
    s = 34
    ox, oy = _cavaliere(s, s, s)
    nr = len(hs)
    hmax = max(max(r) for r in hs)
    L = 24 + nc * s + nr * ox
    H = 24 + hmax * s + nr * (-oy)
    L = max(L, 120)
    corps: list[str] = []
    for ri, rangee in enumerate(hs):           # de l'arriere vers l'avant
        recul = nr - 1 - ri                     # 0 pour la rangee de devant
        for ci, haut in enumerate(rangee):      # de gauche a droite
            for et in range(haut):              # de bas en haut
                x = 12 + ci * s + recul * ox
                y = H - 12 + recul * oy - et * s
                avant = [(x, y), (x + s, y), (x + s, y - s), (x, y - s)]
                dessus = [(x, y - s), (x + s, y - s), (x + s + ox, y - s + oy), (x + ox, y - s + oy)]
                cote = [(x + s, y), (x + s + ox, y + oy), (x + s + ox, y - s + oy), (x + s, y - s)]
                colorie = marque == [ri, ci, et]
                for face, couleur in ((avant, REMPLI_FORT if colorie else "#ffffff"),
                                      (dessus, REMPLI if colorie else "#f1f5f9"),
                                      (cote, REMPLI if colorie else "#cbd5e1")):
                    chemin = " ".join(f"{a:.1f},{b:.1f}" for a, b in face)
                    corps.append(f'<polygon points="{chemin}" fill="{couleur}" stroke="{TRAIT}" '
                                 f'stroke-width="1.4" stroke-linejoin="round"/>')
    alt = "Assemblage de cubes en perspective"
    fleche = p.get("fleche")
    if fleche is None:
        return _svg(L, H, corps, alt), alt
    # Fleche de vue : pointe contre l'assemblage, depart a 40 px ; le cadre
    # s'agrandit du cote du depart.
    largeur_assemblage = 12 + nc * s + nr * ox
    y_milieu = H - 12 - s / 2 + nr * oy / 2
    if fleche == "avant":
        ux, uy = math.sqrt(0.5), -math.sqrt(0.5)
        pointe = (12 + nc * s / 2, H - 12 - s * 0.35)
        marges = (24, 0, 0, 22)                   # gauche, droite, haut, bas
    elif fleche == "droite":
        ux, uy = -1.0, 0.0
        pointe = (largeur_assemblage + 4, y_milieu)
        marges = (0, 46, 0, 0)
    elif fleche == "gauche":
        ux, uy = 1.0, 0.0
        pointe = (8, y_milieu)
        marges = (46, 0, 0, 0)
    elif fleche == "dessus":
        ux, uy = 0.0, 1.0
        pointe = (12 + nc * s / 2 + nr * ox / 2, H - 12 - hmax * s + nr * oy - 4)
        marges = (0, 0, 46, 0)
    else:
        raise FigureInvalide("fleche : \"avant\", \"droite\", \"gauche\" ou \"dessus\"")
    mg, md, mh, mb = marges
    tx_, ty_ = pointe[0] + mg, pointe[1] + mh
    depart = (tx_ - ux * 40, ty_ - uy * 40)
    corps = [f'<g transform="translate({mg},{mh})">'] + corps + ["</g>"]
    corps.append(_ligne(depart[0], depart[1], tx_ - ux * 9, ty_ - uy * 9, couleur=ACCENT, epaisseur=3))
    corps.append(f'<path d="M{tx_:.1f},{ty_:.1f} L{tx_ - ux * 12 - uy * 6:.1f},{ty_ - uy * 12 + ux * 6:.1f} '
                 f'L{tx_ - ux * 12 + uy * 6:.1f},{ty_ - uy * 12 - ux * 6:.1f} Z" fill="{ACCENT}"/>')
    return _svg(L + mg + md, H + mh + mb, corps, alt), alt


# ---------------------------------------------------------------------------
#  Nombres relatifs (etape 5)
# ---------------------------------------------------------------------------

# Signe moins typographique (U+2212) : le trait d'union est trop court pour un
# eleve qui decouvre les negatifs, et c'est l'ecriture des manuels.
MOINS = chr(0x2212)


def _relatif(x: Fraction, fmt: str = "auto") -> str:
    """Ecriture d'un relatif : « −3 », « −0,5 », « 4 »."""
    if x < 0:
        return MOINS + _texte_nombre(-x, fmt)
    return _texte_nombre(x, fmt)


def _ecart_signe(x: Fraction, fmt: str = "auto") -> str:
    """Deplacement : « +7 », « −3 »."""
    return ("+" if x > 0 else "") + _relatif(x, fmt)


def _sur_la_grille(v: Fraction, origine: Fraction, grain: Fraction, quoi: str) -> None:
    if (v - origine) % grain != 0:
        raise FigureInvalide(f"{quoi} : {_relatif(v)} ne tombe pas sur une graduation (grain {grain})")


def _eval_reel(noeud, quoi: str):
    """Valeur d'une expression deja analysee : Fraction si elle est rationnelle
    (calcul exact), flottant sinon. Seuls nombres, + - * /, pi et sqrt passent."""
    if isinstance(noeud, ast.Constant) and isinstance(noeud.value, (int, float)) and not isinstance(noeud.value, bool):
        return Fraction(str(noeud.value))
    if isinstance(noeud, ast.Name) and noeud.id == "pi":
        return math.pi
    if (isinstance(noeud, ast.Call) and isinstance(noeud.func, ast.Name) and noeud.func.id == "sqrt"
            and len(noeud.args) == 1 and not noeud.keywords):
        a = _eval_reel(noeud.args[0], quoi)
        if a < 0:
            raise FigureInvalide(f"{quoi} : racine carrée d'un nombre négatif")
        return _racine(a) if isinstance(a, Fraction) else math.sqrt(a)
    if isinstance(noeud, ast.UnaryOp) and isinstance(noeud.op, (ast.USub, ast.UAdd)):
        a = _eval_reel(noeud.operand, quoi)
        return -a if isinstance(noeud.op, ast.USub) else a
    if isinstance(noeud, ast.BinOp) and isinstance(noeud.op, (ast.Add, ast.Sub, ast.Mult, ast.Div)):
        a, b = _eval_reel(noeud.left, quoi), _eval_reel(noeud.right, quoi)
        if not (isinstance(a, Fraction) and isinstance(b, Fraction)):
            a, b = float(a), float(b)
        if isinstance(noeud.op, ast.Div):
            if b == 0:
                raise FigureInvalide(f"{quoi} : division par zéro")
            return a / b
        return a + b if isinstance(noeud.op, ast.Add) else a - b if isinstance(noeud.op, ast.Sub) else a * b
    raise FigureInvalide(f"{quoi} : écriture non comprise")


def _reel(v, quoi: str):
    """Reel ecrit exactement (« √2 », « −7/3 », « π/2 », « 1 + √3 », « 2,5 ») :
    (valeur flottante, Fraction ou None si irrationnel, texte a ecrire).

    Le texte ecrit est celui de l'auteur (signe moins typographique) : jamais
    une valeur decimale approchee."""
    if isinstance(v, (int, float)) and not isinstance(v, bool):
        x = _nombre(v, quoi)
        return float(x), x, _relatif(x)
    if not isinstance(v, str) or not v.strip():
        raise FigureInvalide(f"{quoi} : nombre ou texte comme « √2 », « −7/3 », « π »")
    brut = " ".join(v.split())
    t = brut.replace(MOINS, "-").replace(" ", "").replace(",", ".")
    if any(ch not in "0123456789./+-√π()" for ch in t):
        raise FigureInvalide(f"{quoi} : « {v} » : chiffres, + − /, √, π et parenthèses seulement")
    t = re.sub("√([0-9.]+)", lambda m: "sqrt(" + m.group(1) + ")", t).replace("√(", "sqrt(")
    if "√" in t:
        raise FigureInvalide(f"{quoi} : « {v} » : √ suivi d'un nombre ou d'une parenthèse")
    t = t.replace("π", "(pi)")
    # Multiplication sous-entendue : « 2√3 », « 3π », « (1 + √2)(2) ».
    t = re.sub("([0-9)])(?=[sp(])", lambda m: m.group(1) + "*", t)
    try:
        arbre = ast.parse(t, mode="eval")
    except SyntaxError as exc:
        raise FigureInvalide(f"{quoi} : « {v} » n'est pas une écriture comprise") from exc
    val = _eval_reel(arbre.body, quoi)
    if isinstance(val, Fraction):
        simple = all(ch in "0123456789./+-" for ch in t) and t.count("/") <= 1 and t.lstrip("+-").replace(".", "").replace("/", "").isdigit()
        texte = _relatif(val, "fraction" if "/" in t else "auto") if simple else brut.replace("-", MOINS)
        return float(val), val, texte
    return float(val), None, brut.replace("-", MOINS)


def _intervalle_lu(t, quoi: str) -> dict:
    """« [−2 ; 3[ », « ]−∞ ; √2] » : bornes (reels ou None pour l'infini) et crochets."""
    if not isinstance(t, str):
        raise FigureInvalide(f"{quoi} : texte comme « [−2 ; 3[ » ou « ]−∞ ; 1] »")
    s = t.strip()
    if len(s) < 5 or s[0] not in "[]" or s[-1] not in "[]" or s.count(";") != 1:
        raise FigureInvalide(f"{quoi} : « {t} » s'écrit comme « [−2 ; 3[ » ou « ]−∞ ; 1] »")
    g, d = (x.strip() for x in s[1:-1].split(";"))
    ferme_g, ferme_d = s[0] == "[", s[-1] == "]"
    res = {"texte": s.replace("-", MOINS), "ferme_g": ferme_g, "ferme_d": ferme_d}
    for cote, b in (("g", g), ("d", d)):
        b_ = b.replace(MOINS, "-").replace(" ", "")
        if b_ in ("-∞", "+∞", "∞", "-inf", "+inf"):
            if (cote == "g") != b_.startswith("-"):
                raise FigureInvalide(f"{quoi} : « {t} » : −∞ à gauche, +∞ à droite")
            if (ferme_g if cote == "g" else ferme_d):
                raise FigureInvalide(f"{quoi} : « {t} » : le crochet est toujours ouvert du côté de l'infini")
            res[cote] = None
        else:
            res[cote] = _reel(b, f"{quoi}, borne")
    if res["g"] and res["d"] and not res["g"][0] < res["d"][0]:
        raise FigureInvalide(f"{quoi} : « {t} » : la borne de gauche doit être plus petite que celle de droite")
    return res


def _droite_graduee_lycee(p: dict) -> tuple[str, str]:
    """`droite_graduee` du lycee : texte de 14 px, 328 px de large, horizontale.

    Appelee par `_droite_graduee` des qu'un parametre du lycee est present ;
    les droites du college gardent leur dessin, a l'octet pres.

    params en plus de ceux du college (fleches et orientation verticale exclues) :
      intervalles   1 ou 2 : {"intervalle": "]−∞ ; √2]", "nom": "I"} ; trait
                    epais, crochets dans le sens francais (« [ » ferme a gauche
                    tourne vers l'intervalle, « ] » ouvert a gauche tourne vers
                    l'exterieur), fleche du cote de l'infini ; un intervalle se
                    pose sur la droite, deux se posent sur deux rangees
                    au-dessus (intersection, reunion), chacun de sa couleur ;
                    une borne hors graduation est ecrite sous la droite
      reels         points hors graduation : {"valeur": "√2", "nom": "A",
                    "etiquette": true} ; position exacte, etiquette ecrite sous
                    la droite (la valeur telle qu'ecrite, ou un texte sans
                    valeur decimale approchee), false pour ne rien ecrire
      sans_zero     true : la droite peut ne pas contenir 0 (zoom autour de √2)
      grand_texte   true d'office avec ce qui precede ; seul, il agrandit une
                    droite du college
    """
    if p.get("orientation", "horizontale") != "horizontale":
        raise FigureInvalide("orientation : intervalles, réels et grand texte seulement sur une droite horizontale")
    if p.get("fleches"):
        raise FigureInvalide("fleches : pas avec les intervalles, les réels ou le grand texte")
    sans_zero = p.get("sans_zero", False)
    if not isinstance(sans_zero, bool):
        raise FigureInvalide("sans_zero : true ou false")
    mini = _nombre(p.get("min"), "min")
    maxi = _nombre(p.get("max"), "max")
    pas = _nombre(p.get("pas", 1), "pas")
    if pas <= 0:
        raise FigureInvalide("pas : doit etre strictement positif")
    if mini >= maxi:
        raise FigureInvalide("min et max : min < max")
    if not sans_zero and not (mini <= 0 <= maxi):
        raise FigureInvalide("min et max : la droite doit contenir 0 (min <= 0 <= max), ou \"sans_zero\": true")
    if (maxi - mini) % pas != 0:
        raise FigureInvalide("min, max, pas : (max - min) doit etre un multiple du pas")
    n = int((maxi - mini) / pas)
    if not 2 <= n <= 24:
        raise FigureInvalide(f"(max - min) / pas = {n} : entre 2 et 24 graduations attendues")
    if mini % pas != 0:
        raise FigureInvalide("min : doit etre un multiple du pas (les graduations tombent sur des valeurs rondes)")
    sous = _entier(p, "sous_graduations", 1, 10, 1)
    fmt = p.get("format", "auto")
    unite = str(p.get("unite", ""))[:6]
    grain = pas / sous

    def verifier(v: Fraction, quoi: str) -> Fraction:
        if not (mini <= v <= maxi):
            raise FigureInvalide(f"{quoi} : {_relatif(v)} hors de la droite ({_relatif(mini)} à {_relatif(maxi)})")
        _sur_la_grille(v, mini, grain, quoi)
        return v

    etiq = p.get("etiquettes", "toutes")
    if etiq == "toutes":
        etiquettes = [mini + pas * k for k in range(n + 1)]
    elif etiq == "aucune":
        etiquettes = []
    elif etiq == "zero":
        if not mini <= 0 <= maxi:
            raise FigureInvalide("etiquettes : \"zero\" alors que 0 n'est pas sur la droite")
        etiquettes = [Fraction(0)]
    elif isinstance(etiq, list):
        etiquettes = [verifier(_nombre(v, "etiquettes"), "etiquette") for v in etiq]
    else:
        raise FigureInvalide("etiquettes : \"toutes\", \"aucune\", \"zero\" ou liste de valeurs")

    def dans(val: float, quoi: str, texte: str) -> None:
        if not float(mini) <= val <= float(maxi):
            raise FigureInvalide(f"{quoi} : {texte} hors de la droite ({_relatif(mini)} à {_relatif(maxi)})")

    points = []
    for pt in p.get("points", []):
        nom = str(pt.get("nom", ""))[:3]
        points.append((float(verifier(_nombre(pt.get("valeur"), "points.valeur"), f"point {nom}")), nom))
    reels = []
    for k, r in enumerate(p.get("reels", [])):
        if not isinstance(r, dict):
            raise FigureInvalide(f"réel {k + 1} : objet {{\"valeur\": \"√2\", \"nom\": \"A\"}}")
        nom = str(r.get("nom", ""))[:3]
        quoi = f"réel {nom or k + 1}"
        val, exact, texte = _reel(r.get("valeur"), quoi)
        dans(val, quoi, texte)
        e = r.get("etiquette", True)
        if isinstance(e, str):
            decimal_exact = exact is not None and _texte_nombre(abs(exact)).replace(",", "").isdigit()
            if re.search("[0-9][,.][0-9]", e) and not decimal_exact:
                raise FigureInvalide(f"{quoi} : l'étiquette « {e} » donne une valeur décimale approchée")
            texte = e[:12]
        elif e is not True:
            if e is not False:
                raise FigureInvalide(f"{quoi} : etiquette true, false ou texte")
            texte = ""
        reels.append((val, nom, texte))
    intervalles = []
    brutes = p.get("intervalles", [])
    if not isinstance(brutes, list) or len(brutes) > 2:
        raise FigureInvalide("intervalles : 1 ou 2")
    for k, it in enumerate(brutes):
        if not isinstance(it, dict):
            raise FigureInvalide(f"intervalle {k + 1} : objet {{\"intervalle\": \"[−2 ; 3[\", \"nom\": \"I\"}}")
        lu = _intervalle_lu(it.get("intervalle"), f"intervalle {k + 1}")
        for cote in ("g", "d"):
            if lu[cote]:
                dans(lu[cote][0], f"intervalle {k + 1}", lu[cote][2])
        lu["nom"] = str(it.get("nom", ""))[:3]
        intervalles.append(lu)
    ecarts = []
    for f in p.get("ecarts", []):
        de = verifier(_nombre(f.get("de"), "ecarts.de"), "ecart (de)")
        a = verifier(_nombre(f.get("a"), "ecarts.a"), "ecart (a)")
        if de == a:
            raise FigureInvalide("ecart : extremites confondues")
        e = f.get("etiquette", True)
        ecarts.append((min(de, a), max(de, a), _texte_nombre(abs(a - de), fmt) if e is True else (str(e) if e else "")))

    # Geometrie : 328 px de large, texte de 14 px au moins.
    L, m = LARGEUR_UTILE, 22
    deux = len(intervalles) == 2
    noms_dessus = any(nom for _, nom in points + [(0, nom) for _, nom, _ in reels]) or any(i["nom"] for i in intervalles)
    y = 30 + (24 if noms_dessus else 0) + (44 if deux else 0)
    rangees = [y] if not deux else [y - 18, y - 40]
    y_noms = y - 16 - (44 if deux else 0)
    gauche_inf, droite_inf = m - 8, L - m + 2

    def x(v: float) -> float:
        return m + 16 + (v - float(mini)) / float(maxi - mini) * (L - 2 * m - 32)

    # Textes sous la droite : graduations (y + 30), puis valeurs hors graduation.
    sous_droite = []                                   # (x, texte, couleur)
    for v, nom, texte in reels:
        if texte:
            sous_droite.append((x(v), texte, ACCENT))
    couleurs = (ACCENT, COULEURS_COURBES[1])
    for k, it in enumerate(intervalles):
        for cote in ("g", "d"):
            b = it[cote]
            if b and not (b[1] is not None and (b[1] - mini) % grain == 0 and b[1] in etiquettes):
                if not any(abs(xx - x(b[0])) < 0.5 and t == b[2] for xx, t, _ in sous_droite):
                    sous_droite.append((x(b[0]), b[2], couleurs[k]))
    y_val = y + 54
    y_ecart = (y_val + 14) if sous_droite else (y + 42)
    H = (y_ecart + 30) if ecarts else ((y_val + 12) if sous_droite else (y + 44))

    def boite(xc, yb, t, taille, ancre="middle"):
        w = _largeur_texte(t, taille)
        x0 = xc - w / 2 if ancre == "middle" else (xc if ancre == "start" else xc - w)
        return (x0, yb - taille, x0 + w, yb + 3)

    def sans_chevauchement(boites, ou):
        for i in range(len(boites)):
            for j in range(i + 1, len(boites)):
                if _se_touchent(boites[i][0], boites[j][0]):
                    raise FigureInvalide(f"{ou} : « {boites[i][1]} » et « {boites[j][1]} » se chevauchent ; "
                                         "écarter les valeurs, retirer une étiquette ou un nom")

    sans_chevauchement([(boite(xx, y + 30, _relatif(v, fmt), 14), _relatif(v, fmt)) for v in etiquettes
                        for xx in [x(float(v))]]
                       + ([(boite(L - 2, y + 30, unite, 14, "end"), unite)] if unite else []), "graduations")
    sans_chevauchement([(boite(xx, y_val, t, 14), t) for xx, t, _ in sous_droite], "valeurs sous la droite")

    corps: list[str] = []
    corps.append(f'<line x1="{m - 10}" y1="{y}" x2="{m + 6}" y2="{y}" stroke="{TRAIT}" '
                 f'stroke-width="2" stroke-dasharray="4 4"/>')
    corps.append(_ligne(m + 6, y, L - m, y, epaisseur=2))
    corps.append(f'<path d="M{L - m + 6:.1f},{y:.1f} l-10,-5 v10 z" fill="{TRAIT}"/>')
    for i in range(n * sous + 1):
        v = mini + grain * i
        principal = i % sous == 0
        t = 12 if v == 0 else 9 if principal else 5
        corps.append(_ligne(x(float(v)), y - t, x(float(v)), y + t,
                            epaisseur=2.4 if v == 0 else 1.8 if principal else 1.2))
    for v in etiquettes:
        corps.append(_texte(x(float(v)), y + 30, _relatif(v, fmt), 14, gras=v == 0))
    if unite:
        corps.append(_texte(L - 2, y + 30, unite, 14, couleur=DOUX, ancre="end"))

    dessus = []                                        # textes au-dessus, pour le chevauchement
    for k, (it, yr) in enumerate(zip(intervalles, rangees)):
        coul = couleurs[k]
        xg = x(it["g"][0]) if it["g"] else gauche_inf
        xd = x(it["d"][0]) if it["d"] else droite_inf
        corps.append(f'<line x1="{xg:.1f}" y1="{yr}" x2="{xd:.1f}" y2="{yr}" stroke="{coul}" '
                     f'stroke-width="5" stroke-opacity="0.85"/>')
        for cote, xb, ferme in (("g", xg, it["ferme_g"]), ("d", xd, it["ferme_d"])):
            if it[cote] is None:
                sens = -1 if cote == "g" else 1         # fleche vers l'infini
                corps.append(f'<path d="M{xb + 6 * sens:.1f},{yr} l{-11 * sens},-6 v12 z" fill="{coul}"/>')
                continue
            # Crochet : ses becs vont vers l'interieur s'il est ferme, vers
            # l'exterieur s'il est ouvert (sens francais).
            dedans = 1 if cote == "g" else -1
            bec = 6 * (dedans if ferme else -dedans)
            corps.append(f'<path d="M{xb + bec:.1f},{yr - 10} H{xb:.1f} V{yr + 10} H{xb + bec:.1f}" '
                         f'fill="none" stroke="{coul}" stroke-width="2.6"/>')
            if deux:
                corps.append(f'<line x1="{xb:.1f}" y1="{yr + 10}" x2="{xb:.1f}" y2="{y - 2}" stroke="{coul}" '
                             f'stroke-width="1.2" stroke-dasharray="3 3"/>')
        if it["nom"]:
            # Seul : au-dessus du milieu. Sur deux rangees, la rangee du dessus
            # le cacherait : a cote d'un crochet, sur sa propre rangee.
            milieu = ((max(xg, x(float(mini))) + min(xd, x(float(maxi)))) / 2, yr - 14, "middle")
            essais = [milieu] if not deux else (
                ([(xg - 12, yr + 5, "end")] if it["g"] else []) + ([(xd + 12, yr + 5, "start")] if it["d"] else [])
                + ([milieu] if k == 1 else []))
            for xn, yn, ancre in essais:
                b_ = boite(xn, yn, it["nom"], 15, ancre)
                if b_[0] >= 0 and b_[2] <= L:
                    break
            else:
                raise FigureInvalide(f"intervalle {it['nom']} : pas de place pour son nom sur deux rangées ; l'ôter")
            corps.append(_texte_detoure(xn, yn, it["nom"], 15, ancre=ancre, couleur=coul, gras=True))
            dessus.append((boite(xn, yn, it["nom"], 15, ancre), it["nom"]))
    for v, nom in points + [(v, nom) for v, nom, _ in reels]:
        corps.append(f'<circle cx="{x(v):.1f}" cy="{y:.1f}" r="4.5" fill="{ACCENT}" stroke="#ffffff" stroke-width="1.5"/>')
        if nom:
            corps.append(_texte_detoure(x(v), y_noms, nom, 15, couleur=ACCENT, gras=True))
            dessus.append((boite(x(v), y_noms, nom, 15), nom))
    sans_chevauchement(dessus, "noms au-dessus de la droite")
    for xx, t, coul in sous_droite:
        corps.append(f'<line x1="{xx:.1f}" y1="{y + 13}" x2="{xx:.1f}" y2="{y_val - 15}" stroke="{coul}" '
                     f'stroke-width="1" stroke-dasharray="2 3"/>')
        corps.append(_texte(xx, y_val, t, 14, couleur=coul, gras=True))
    for de, a, t in ecarts:
        corps.append(f'<path d="M{x(float(de)):.1f},{y_ecart - 5:.1f} v5 H{x(float(a)):.1f} v-5" fill="none" '
                     f'stroke="{TRAIT}" stroke-width="1.4"/>')
        if t:
            corps.append(_texte((x(float(de)) + x(float(a))) / 2, y_ecart + 18, t, 14))

    alt = f"Droite graduée de {_relatif(mini, fmt)} à {_relatif(maxi, fmt)}" + (f" ({unite})" if unite else "")
    if intervalles:
        noms = [i["nom"] for i in intervalles if i["nom"]]
        alt += (", avec l'intervalle " if len(intervalles) == 1 else ", avec deux intervalles ") + " et ".join(noms)
        alt = alt.rstrip()
    tous = [nom for _, nom in points] + [nom for _, nom, _ in reels]
    if any(tous):
        alt += ", avec les points " + ", ".join(t for t in tous if t)
    return _svg(L, round(H), corps, alt), alt


PARAMS_DROITE_LYCEE = ("intervalles", "reels", "sans_zero")


def _droite_graduee(p: dict) -> tuple[str, str]:
    """Droite graduee des relatifs, horizontale ou verticale (thermometre, altitude).

    A la difference de `demi_droite`, la droite n'a pas d'origine dessinee :
    elle se prolonge des deux cotes, et 0 est une graduation comme une autre,
    mise en evidence. Les negatifs s'ecrivent avec le signe moins « − ».

    params :
      min, max          bornes affichees ; min <= 0 <= max
      pas               ecart entre deux graduations principales (defaut 1) ;
                        (max - min) / pas entier, entre 2 et 24
      sous_graduations  intervalles entre deux graduations principales (1 a 10)
      etiquettes        "toutes" (defaut), "aucune", "zero" (0 seul) ou liste de
                        valeurs ; pour faire compter l'eleve, n'ecrire que 0 et une
                        autre valeur
      format            "auto" ou "fraction"
      orientation       "horizontale" (defaut) ou "verticale"
      unite             texte ecrit en bout d'axe (« °C », « m »), facultatif
      points            [{"valeur": x, "nom": "A"}] sur une graduation
      fleches           [{"de": a, "a": b, "etiquette": true | false | "texte"}] :
                        deplacement de a vers b ; true ecrit l'ecart signe (+7)
      ecarts            [{"de": a, "a": b, "etiquette": true | false | "texte"}] :
                        accolade entre deux valeurs ; true ecrit la distance (7)
      intervalles, reels, sans_zero, grand_texte
                        lycee : voir `_droite_graduee_lycee`
    """
    lycee = any(k in p for k in PARAMS_DROITE_LYCEE)
    grand = p.get("grand_texte", lycee)
    if not isinstance(grand, bool):
        raise FigureInvalide("grand_texte : true ou false")
    if grand:
        return _droite_graduee_lycee(p)
    if lycee:
        raise FigureInvalide("intervalles, reels, sans_zero : seulement en grand texte (ôter \"grand_texte\": false)")
    mini = _nombre(p.get("min"), "min")
    maxi = _nombre(p.get("max"), "max")
    pas = _nombre(p.get("pas", 1), "pas")
    if pas <= 0:
        raise FigureInvalide("pas : doit etre strictement positif")
    if not (mini <= 0 <= maxi) or mini == maxi:
        raise FigureInvalide("min et max : la droite doit contenir 0 (min <= 0 <= max)")
    if (maxi - mini) % pas != 0:
        raise FigureInvalide("min, max, pas : (max - min) doit etre un multiple du pas")
    n = int((maxi - mini) / pas)
    if not 2 <= n <= 24:
        raise FigureInvalide(f"(max - min) / pas = {n} : entre 2 et 24 graduations attendues")
    if mini % pas != 0:
        raise FigureInvalide("min : doit etre un multiple du pas (0 tombe alors sur une graduation)")
    sous = _entier(p, "sous_graduations", 1, 10, 1)
    fmt = p.get("format", "auto")
    vertical = p.get("orientation", "horizontale") == "verticale"
    if p.get("orientation", "horizontale") not in ("horizontale", "verticale"):
        raise FigureInvalide("orientation : \"horizontale\" ou \"verticale\"")
    unite = str(p.get("unite", ""))[:6]
    grain = pas / sous

    def verifier(v: Fraction, quoi: str) -> Fraction:
        if not (mini <= v <= maxi):
            raise FigureInvalide(f"{quoi} : {_relatif(v)} hors de la droite ({_relatif(mini)} à {_relatif(maxi)})")
        _sur_la_grille(v, mini, grain, quoi)
        return v

    etiq = p.get("etiquettes", "toutes")
    if etiq == "toutes":
        etiquettes = [mini + pas * k for k in range(n + 1)]
    elif etiq == "aucune":
        etiquettes = []
    elif etiq == "zero":
        etiquettes = [Fraction(0)]
    elif isinstance(etiq, list):
        etiquettes = [verifier(_nombre(v, "etiquettes"), "etiquette") for v in etiq]
    else:
        raise FigureInvalide("etiquettes : \"toutes\", \"aucune\", \"zero\" ou liste de valeurs")

    points = []
    for pt in p.get("points", []):
        nom = str(pt.get("nom", ""))[:3]
        points.append((verifier(_nombre(pt.get("valeur"), "points.valeur"), f"point {nom}"), nom))
    fleches = []
    for f in p.get("fleches", []):
        de = verifier(_nombre(f.get("de"), "fleches.de"), "fleche (de)")
        a = verifier(_nombre(f.get("a"), "fleches.a"), "fleche (a)")
        if de == a:
            raise FigureInvalide("fleche : depart et arrivee confondus")
        e = f.get("etiquette", True)
        fleches.append((de, a, _ecart_signe(a - de, fmt) if e is True else (str(e) if e else "")))
    ecarts = []
    for f in p.get("ecarts", []):
        de = verifier(_nombre(f.get("de"), "ecarts.de"), "ecart (de)")
        a = verifier(_nombre(f.get("a"), "ecarts.a"), "ecart (a)")
        if de == a:
            raise FigureInvalide("ecart : extremites confondues")
        e = f.get("etiquette", True)
        ecarts.append((min(de, a), max(de, a), _texte_nombre(abs(a - de), fmt) if e is True else (str(e) if e else "")))

    corps: list[str] = []
    if not vertical:
        L, m = 420, 30
        # Chaque fleche supplementaire monte d'un etage (deplacements enchaines).
        y = 52 + (58 + 22 * (len(fleches) - 1) if fleches else 0)
        H = y + (72 if ecarts else 46)

        def x(v: Fraction) -> float:
            return m + 16 + float((v - mini) / (maxi - mini)) * (L - 2 * m - 32)

        # Prolongee des deux cotes : pointille a gauche, fleche a droite.
        corps.append(f'<line x1="{m - 10}" y1="{y}" x2="{m + 6}" y2="{y}" stroke="{TRAIT}" '
                     f'stroke-width="2" stroke-dasharray="4 4"/>')
        corps.append(_ligne(m + 6, y, L - m, y, epaisseur=2))
        corps.append(f'<path d="M{L - m + 6:.1f},{y:.1f} l-10,-5 v10 z" fill="{TRAIT}"/>')
        for i in range(n * sous + 1):
            v = mini + grain * i
            principal = i % sous == 0
            t = 12 if v == 0 else 9 if principal else 5
            corps.append(_ligne(x(v), y - t, x(v), y + t, epaisseur=2.4 if v == 0 else 1.8 if principal else 1.2))
        for v in etiquettes:
            corps.append(_texte(x(v), y + 28, _relatif(v, fmt), 13, gras=v == 0))
        if unite:
            corps.append(_texte(L - m + 4, y + 28, unite, 12, couleur=DOUX))
        for etage, (de, a, t) in enumerate(fleches):
            x1, x2 = x(de), x(a)
            # La courbe part au-dessus des noms de points (y - 16) pour ne pas
            # les barrer.
            base = y - 32 - 22 * etage
            h = min(38, 14 + abs(x2 - x1) * 0.12)
            sommet = base - h
            corps.append(f'<path d="M{x1:.1f},{base:.1f} Q{(x1 + x2) / 2:.1f},{sommet:.1f} {x2:.1f},{base:.1f}" '
                         f'fill="none" stroke="{ACCENT}" stroke-width="1.8"/>')
            # Pointe orientee selon la tangente en bout de courbe.
            ang = math.atan2(base - sommet, x2 - (x1 + x2) / 2)
            for d in (2.6, -2.6):
                corps.append(_ligne(x2, base, x2 - 9 * math.cos(ang + d / 6), base - 9 * math.sin(ang + d / 6),
                                    couleur=ACCENT, epaisseur=1.8))
            # La fleche part et arrive au-dessus de la droite : un pointille la
            # ramene sur ses graduations de depart et d'arrivee. Pas de pointille
            # la ou un point est dessine : son nom le cacherait, et le point
            # suffit a lire la valeur. A l'etage 0, seul le depart ou l'arrivee
            # sans point en a besoin ; au-dessus, l'arrivee toujours.
            valeurs_points = {v for v, _ in points}
            for extremite, xe in ((de, x1), (a, x2)):
                if extremite in valeurs_points and not (etage and extremite == a):
                    continue
                if etage and extremite == de:
                    continue
                corps.append(f'<line x1="{xe:.1f}" y1="{base + 2:.1f}" x2="{xe:.1f}" y2="{y - 8:.1f}" '
                             f'stroke="{ACCENT}" stroke-width="1.2" stroke-dasharray="3 3"/>')
            if t:
                corps.append(_texte((x1 + x2) / 2, (base + sommet) / 2 - 6, t, 14, couleur=ACCENT, gras=True))
        for v, nom in points:
            corps.append(f'<circle cx="{x(v):.1f}" cy="{y:.1f}" r="4.5" fill="{ACCENT}"/>')
            corps.append(_texte(x(v), y - 16, nom, 15, couleur=ACCENT, gras=True))
        for de, a, t in ecarts:
            yb = y + 40
            corps.append(f'<path d="M{x(de):.1f},{yb - 5:.1f} v5 H{x(a):.1f} v-5" fill="none" stroke="{TRAIT}" stroke-width="1.4"/>')
            if t:
                corps.append(_texte((x(de) + x(a)) / 2, yb + 18, t, 13))
    else:
        H, m = 400, 34
        xl = 92
        L = 300 if (fleches or ecarts) else 220

        def yv(v: Fraction) -> float:
            return H - m - 10 - float((v - mini) / (maxi - mini)) * (H - 2 * m - 30)

        corps.append(f'<line x1="{xl}" y1="{H - m + 6}" x2="{xl}" y2="{H - m - 8}" stroke="{TRAIT}" '
                     f'stroke-width="2" stroke-dasharray="4 4"/>')
        corps.append(_ligne(xl, H - m - 8, xl, m - 6, epaisseur=2))
        corps.append(f'<path d="M{xl:.1f},{m - 12:.1f} l-5,10 h10 z" fill="{TRAIT}"/>')
        if unite:
            corps.append(_texte(xl, m - 18, unite, 12, couleur=DOUX))
        for i in range(n * sous + 1):
            v = mini + grain * i
            principal = i % sous == 0
            t = 12 if v == 0 else 9 if principal else 5
            corps.append(_ligne(xl - t, yv(v), xl + t, yv(v), epaisseur=2.4 if v == 0 else 1.8 if principal else 1.2))
        for v in etiquettes:
            corps.append(_texte(xl - 18, yv(v) + 4.5, _relatif(v, fmt), 13, ancre="end", gras=v == 0))
        for v, nom in points:
            corps.append(f'<circle cx="{xl:.1f}" cy="{yv(v):.1f}" r="4.5" fill="{ACCENT}"/>')
            corps.append(_texte(xl + 16, yv(v) + 5, nom, 15, ancre="start", couleur=ACCENT, gras=True))
        for de, a, t in fleches:
            y1, y2 = yv(de), yv(a)
            larg = min(60, 18 + abs(y2 - y1) * 0.18)
            cx = xl + 36 + larg
            corps.append(f'<path d="M{xl + 34:.1f},{y1:.1f} Q{cx:.1f},{(y1 + y2) / 2:.1f} {xl + 34:.1f},{y2:.1f}" '
                         f'fill="none" stroke="{ACCENT}" stroke-width="1.8"/>')
            ang = math.atan2(y2 - (y1 + y2) / 2, (xl + 34) - cx)
            for d in (2.6, -2.6):
                corps.append(_ligne(xl + 34, y2, xl + 34 - 9 * math.cos(ang + d / 6), y2 - 9 * math.sin(ang + d / 6),
                                    couleur=ACCENT, epaisseur=1.8))
            if t:
                corps.append(_texte((xl + 34 + cx) / 2 + 8, (y1 + y2) / 2 + 5, t, 14, ancre="start",
                                    couleur=ACCENT, gras=True))
        for de, a, t in ecarts:
            xb = L - 60
            corps.append(f'<path d="M{xb - 5:.1f},{yv(de):.1f} h5 V{yv(a):.1f} h-5" fill="none" stroke="{TRAIT}" stroke-width="1.4"/>')
            if t:
                corps.append(_texte(xb + 8, (yv(de) + yv(a)) / 2 + 5, t, 13, ancre="start"))

    alt = (f"Droite graduée {'verticale ' if vertical else ''}de {_relatif(mini, fmt)} à {_relatif(maxi, fmt)}"
           + (f" ({unite})" if unite else ""))
    if points:
        alt += ", avec les points " + ", ".join(nom for _, nom in points)
    return _svg(L, H, corps, alt), alt


def _repere(p: dict) -> tuple[str, str]:
    """Repere orthogonal du plan, quatre quadrants, points lettres.

    params :
      xmin, xmax, ymin, ymax  bornes en graduations (defaut -6 a 6) ; chaque plage
                              contient 0, au plus 16 graduations par axe
      pas_x, pas_y            valeur d'une graduation sur chaque axe (defaut 1) :
                              meme unite par defaut, unites differentes possibles
      etiquettes              "toutes" (defaut), "une_sur_deux", "unite" (1 seul
                              sur chaque axe) ou "aucune"
      quadrillage             true (defaut) : quadrillage leger a chaque graduation
      points                  [{"x": a, "y": b, "nom": "A", "lecture": false,
                                "position": "ne"}] ; coordonnees multiples de la
                              demi-graduation ; « lecture » trace les pointilles
                              vers les axes (decouverte et corrige seulement) ;
                              position du nom : ne, no, se, so
      nom_x, nom_y            titre de chaque axe, pour un graphique de grandeurs
                              (« durée (h) », « distance (km) »)
      courbes                 au plus 3 : {"sorte": "affine", "a": 2, "b": -1}
                              (y = ax + b), {"sorte": "carre", "a": 1, "b": 0}
                              (y = ax² + b), {"sorte": "second_degre", "a": 1,
                              "b": 2, "c": -3} (y = ax² + bx + c, sommet sur un
                              noeud) ou {"sorte": "ligne", "points":
                              [[0, 1], [2, 3], ...]} (ligne brisee, abscisses
                              croissantes, sommets sur la demi-graduation,
                              "marques": true pour les dessiner) ; "nom" (« d »,
                              « 𝒞f »), "tirets", "position_nom" (0 a 1, le long
                              de la partie visible, defaut 0,85), "cote_nom"
                              ("dessus" ou "dessous")
                              Courbes de reference du lycee (L0a) :
                              {"sorte": "inverse", "a": 1, "b": 0, "c": 0}
                              (y = a/(x - c) + b : deux branches, rien sur la
                              droite x = c ; "asymptotes": true les trace en
                              pointilles), {"sorte": "racine", "a": 1, "b": 0}
                              (y = a√x + b, pour x >= 0) et {"sorte": "cube",
                              "a": 1, "b": 0} (y = a x³ + b). Les asymptotes
                              (inverse), l'origine de la courbe (racine), le
                              centre (cube) sont des noeuds du cadre, et la
                              courbe passe par deux noeuds au moins.
                              {"sorte": "exponentielle", "base": 2, "a": 1,
                              "b": 0} (y = a × base^x + b, base > 0 et ≠ 1)
                              ou {"sorte": "exponentielle", "base": "e",
                              "k": "0,5"} (y = a e^(kx) + b ; un seul noeud
                              exige, en x = 0) : trace exact, asymptote y = b
                              sur une ligne du quadrillage ; une lecture hors
                              d'un noeud exact est refusee (1re, etape 15).
                              {"sorte": "lisse", "points": [[-4, -2], [-1, 3],
                              [2, -1], [4, 2]], "bornes": "fermees"} : courbe
                              lisse par ces points (2 a 15, sur la
                              demi-graduation), monotone entre deux points
                              consecutifs, tangente horizontale aux extremums,
                              domaine [premier x ; dernier x] aux bornes
                              marquees ("fermees", "ouvertes" ou ["fermee",
                              "ouverte"]) ; "marques": true dessine les points
                              interieurs. Toute lecture et toute intersection
                              tombent sur un point donne.
      grand_texte             true : graduations et titres en 14 px, repere
                              d'au plus 328 px de large (affiche sans reduction
                              sur un telephone de 360 px). Vrai par defaut si
                              une courbe du lycee est tracee ; a mettre pour
                              toute figure du lycee
      lectures                pointilles de lecture graphique (decouverte et
                              corrige seulement) : {"courbe": "d", "x": 3}
                              (image) ou {"courbe": "d", "y": 4} (antecedents) ;
                              chaque valeur lue tombe sur la demi-graduation
      segments                [{"de": [0, 0], "a": [4, 0], "tirets": false,
                              "couleur": "trait"}] : segments libres, verticaux
                              compris, extremites sur la demi-graduation (les
                              triangles emboites d'un graphique de
                              proportionnalite, J045) ; couleur "trait" ou "accent"
      intersection_libre      true : accepte deux courbes qui se coupent hors de
                              la demi-graduation (sinon refus : une resolution
                              graphique y lirait une valeur fausse)
      Repere de seconde (etape 13, grand texte d'office et obligatoire) :
      courbes                 {"sorte": "verticale", "x": 3, "nom": "d"} : droite
                              x = c parallele a l'axe des ordonnees, c sur un noeud
                              (jamais 0, l'axe lui-meme) ; ses intersections avec
                              les autres courbes tombent sur la demi-graduation ;
                              aucune lecture sur elle
      vecteurs                au plus 6 : {"de": [x, y], "a": [x, y], "nom": "u",
                              "couleur": "accent", "lecture": false} ; origine et
                              extremite sur des noeuds ; nom de 1 ou 2 lettres
                              (« u », « AB »), coefficient devant permis (« 2u »,
                              « −v »), prime derriere (« u′ ») : la fleche couvre
                              les lettres seules ; couleur "accent", "orange" ou
                              "trait" ; "lecture" trace le deplacement horizontal
                              puis vertical en pointilles (decouverte, corrige) ;
                              jamais de coordonnees ecrites, ni dans le texte
                              alternatif
      base                    true : i et j traces depuis O (repere orthonorme :
                              pas_x = pas_y, 1 sur un noeud)
      textes                  au plus 8 : {"texte": "+3", "x": 2.5, "y": 1,
                              "couleur": "trait"} : texte libre de 1 a 12
                              caracteres, centre sur la demi-graduation, 14 px,
                              sans chevaucher un autre texte
      codages                 {"egaux": [[[x, y], [x, y]], [[x, y], [x, y]]],
                              "marque": 1} (segments de meme longueur, 1 a 3
                              traits) ou {"angle_droit": [[x, y], [x, y], [x, y]]}
                              (sommet au milieu) ; extremites sur la
                              demi-graduation, egalite et angle droit verifies
                              en valeurs exactes, pas_x = pas_y

    Refus propres aux courbes : une droite doit passer par au moins deux noeuds
    du quadrillage dans le cadre (sinon ni son coefficient ni une image ne se
    lisent surement) ; le sommet d'une courbe de la fonction carre est sur un
    noeud ; toute lecture demandee et toute intersection de deux courbes dans
    le cadre tombent sur la demi-graduation.
    """
    bornes = {}
    for cle, defaut in (("xmin", -6), ("xmax", 6), ("ymin", -6), ("ymax", 6)):
        v = p.get(cle, defaut)
        if not isinstance(v, int) or isinstance(v, bool):
            raise FigureInvalide(f"{cle} : entier attendu (en graduations)")
        bornes[cle] = v
    for a in ("x", "y"):
        lo, hi = bornes[f"{a}min"], bornes[f"{a}max"]
        if not (lo <= 0 <= hi) or hi - lo < 2 or hi - lo > 16:
            raise FigureInvalide(f"{a}min, {a}max : l'axe doit contenir 0, entre 2 et 16 graduations")
    pas_x = _nombre(p.get("pas_x", 1), "pas_x")
    pas_y = _nombre(p.get("pas_y", 1), "pas_y")
    if pas_x <= 0 or pas_y <= 0:
        raise FigureInvalide("pas_x, pas_y : strictement positifs")
    etiq = p.get("etiquettes", "toutes")
    if etiq not in ("toutes", "une_sur_deux", "unite", "aucune"):
        raise FigureInvalide("etiquettes : \"toutes\", \"une_sur_deux\", \"unite\" ou \"aucune\"")

    brutes = p.get("courbes", [])
    lycee = isinstance(brutes, list) and any(isinstance(cb, dict) and cb.get("sorte") in SORTES_LYCEE for cb in brutes)
    # Vecteurs, base, textes, codages, droite x = c (seconde) : grand texte
    # d'office, et obligatoire (14 px au telephone). Sans elles, rien ne change.
    nouveautes = _nouveautes_repere(p)
    grand = p.get("grand_texte", lycee or bool(nouveautes))
    if not isinstance(grand, bool):
        raise FigureInvalide("grand_texte : true ou false")
    if nouveautes and not grand:
        raise FigureInvalide(f"grand_texte : obligatoire avec {', '.join(nouveautes)} (texte de 14 px au téléphone)")

    nx, ny = bornes["xmax"] - bornes["xmin"], bornes["ymax"] - bornes["ymin"]
    m = 34
    if grand:
        # Texte de 14 px a l'ecran : la figure tient dans les 328 px utiles
        # d'un telephone de 360 px, sans reduction ; 6 px de plus en bas pour
        # le titre de l'axe des abscisses, plus haut d'une ligne.
        c = min(26.0, (LARGEUR_UTILE - 2 * m) / nx, 300 / ny)
        mb = m + 6
        L, H = nx * c + 2 * m, ny * c + 2 * m + 6
    else:
        c = min(26.0, 300 / nx, 300 / ny)
        mb = m
        L, H = nx * c + 2 * m, ny * c + 2 * m
    t_grad, t_titre, t_o = (14, 14, 14) if grand else (11, 12, 12)
    dy_grad, dy_titre = (19, 36) if grand else (17, 31)

    def X(gx: float) -> float:
        return m + (gx - bornes["xmin"]) * c

    def Y(gy: float) -> float:
        return H - mb - (gy - bornes["ymin"]) * c

    corps: list[str] = []
    if p.get("quadrillage", True):
        for i in range(bornes["xmin"], bornes["xmax"] + 1):
            corps.append(_ligne(X(i), Y(bornes["ymin"]), X(i), Y(bornes["ymax"]), couleur="#e2e8f0", epaisseur=1))
        for j in range(bornes["ymin"], bornes["ymax"] + 1):
            corps.append(_ligne(X(bornes["xmin"]), Y(j), X(bornes["xmax"]), Y(j), couleur="#e2e8f0", epaisseur=1))
    # Axes, prolonges d'une demi-graduation et fleches.
    corps.append(_ligne(X(bornes["xmin"]) - c / 2, Y(0), X(bornes["xmax"]) + c / 2, Y(0), epaisseur=1.8))
    corps.append(f'<path d="M{X(bornes["xmax"]) + c / 2 + 6:.1f},{Y(0):.1f} l-10,-5 v10 z" fill="{TRAIT}"/>')
    corps.append(_ligne(X(0), Y(bornes["ymin"]) + c / 2, X(0), Y(bornes["ymax"]) - c / 2, epaisseur=1.8))
    corps.append(f'<path d="M{X(0):.1f},{Y(bornes["ymax"]) - c / 2 - 6:.1f} l-5,10 h10 z" fill="{TRAIT}"/>')

    def ecrire(k: int) -> bool:
        if k == 0 or etiq == "aucune":
            return False
        if etiq == "unite":
            return k == 1
        if etiq == "une_sur_deux":
            return k % 2 == 0
        return True

    # En grand texte, un contour blanc garde lisible une graduation coupee par
    # une asymptote ou une courbe.
    ecrire_grad = _texte_detoure if grand else _texte
    if grand:
        # A 14 px, deux graduations voisines ecrites ne doivent pas se toucher.
        ecrites = [i for i in range(bornes["xmin"], bornes["xmax"] + 1) if ecrire(i)]
        for i, j in zip(ecrites, ecrites[1:]):
            place = (j - i) * c
            besoin = (_largeur_texte(_relatif(pas_x * i), 14) + _largeur_texte(_relatif(pas_x * j), 14)) / 2 + 4
            if besoin > place:
                raise FigureInvalide(
                    f"graduations de l'axe des abscisses trop serrées pour un texte de 14 px "
                    f"({_relatif(pas_x * i)} et {_relatif(pas_x * j)}) : etiquettes \"une_sur_deux\" "
                    "ou moins de graduations")
    # Boites des textes ecrits : les noms des vecteurs et les textes libres de
    # la seconde ne doivent pas les chevaucher (simple releve, sans dessin).
    boites_txt: list[tuple] = []
    for i in range(bornes["xmin"], bornes["xmax"] + 1):
        corps.append(_ligne(X(i), Y(0) - 4, X(i), Y(0) + 4, epaisseur=1.4))
        if ecrire(i):
            corps.append(ecrire_grad(X(i), Y(0) + dy_grad, _relatif(pas_x * i), t_grad))
            boites_txt.append(_boite_texte(X(i), Y(0) + dy_grad, _relatif(pas_x * i), t_grad))
    for j in range(bornes["ymin"], bornes["ymax"] + 1):
        corps.append(_ligne(X(0) - 4, Y(j), X(0) + 4, Y(j), epaisseur=1.4))
        if ecrire(j):
            corps.append(ecrire_grad(X(0) - 7, Y(j) + (5 if grand else 4), _relatif(pas_y * j), t_grad, ancre="end"))
            boites_txt.append(_boite_texte(X(0) - 7, Y(j) + (5 if grand else 4), _relatif(pas_y * j), t_grad, "end"))
    titres = []
    for cle in ("nom_x", "nom_y"):
        t = p.get(cle)
        if t is not None and (not isinstance(t, str) or not 0 < len(t) <= 30):
            raise FigureInvalide(f"{cle} : texte de 1 à 30 caractères")
        titres.append(t)
    if titres[0]:
        # Sous l'axe, au bout de la fleche : la ligne des graduations est a +17.
        corps.append(_texte_detoure(X(bornes["xmax"]) + c / 2 + 6, Y(0) + dy_titre, titres[0], t_titre, ancre="end"))
        boites_txt.append(_boite_texte(X(bornes["xmax"]) + c / 2 + 6, Y(0) + dy_titre, titres[0], t_titre, "end"))
    if titres[1]:
        corps.append(_texte_detoure(X(0) + 9, Y(bornes["ymax"]) - c / 2 - 2, titres[1], t_titre, ancre="start"))
        boites_txt.append(_boite_texte(X(0) + 9, Y(bornes["ymax"]) - c / 2 - 2, titres[1], t_titre, "start"))

    courbes = _courbes_repere(p, bornes, pas_x, pas_y)
    # Points nommes et leur etiquette (au nord-est par defaut) : le nom d'une
    # courbe ne s'y pose pas (« d » collait a N dans un essai de J045).
    obstacles = []
    for pt in p.get("points", []) if courbes else []:
        try:
            qx = X(float(_nombre(pt.get("x"), "points.x") / pas_x))
            qy = Y(float(_nombre(pt.get("y"), "points.y") / pas_y))
        except FigureInvalide:
            continue                     # refuse plus bas, avec son message
        pos = pt.get("position", "ne")
        obstacles += [(qx, qy), (qx + (12 if pos[-1:] == "e" else -12), qy + (-12 if pos[:1] == "n" else 14))]
    for k, cb in enumerate(courbes):
        couleur = COULEURS_COURBES[k]
        tirets = ' stroke-dasharray="7 4"' if cb["tirets"] else ""
        for sens, g in cb.get("asymptotes", []):
            # Sous la courbe, fines ; une asymptote confondue avec un axe n'est
            # pas redessinee (l'axe la montre deja).
            if sens == "v" and g != 0:
                corps.append(f'<line x1="{X(g):.1f}" y1="{Y(bornes["ymin"]):.1f}" x2="{X(g):.1f}" '
                             f'y2="{Y(bornes["ymax"]):.1f}" stroke="{couleur}" stroke-width="1.3" '
                             f'stroke-dasharray="5 4"/>')
            elif sens == "h" and g != 0:
                corps.append(f'<line x1="{X(bornes["xmin"]):.1f}" y1="{Y(g):.1f}" x2="{X(bornes["xmax"]):.1f}" '
                             f'y2="{Y(g):.1f}" stroke="{couleur}" stroke-width="1.3" stroke-dasharray="5 4"/>')
        for morceau in cb["morceaux"]:
            d = " ".join(f"{'M' if i == 0 else 'L'}{X(gx):.1f},{Y(gy):.1f}" for i, (gx, gy) in enumerate(morceau))
            corps.append(f'<path d="{d}" fill="none" stroke="{couleur}" stroke-width="2.2" '
                         f'stroke-linejoin="round" stroke-linecap="round"{tirets}/>')
        for gx, gy, fermee in cb.get("bornes", []):
            # Borne du domaine : point plein si elle en fait partie, rond vide sinon.
            corps.append(f'<circle cx="{X(gx):.1f}" cy="{Y(gy):.1f}" r="4.5" '
                         f'fill="{couleur if fermee else "#ffffff"}" stroke="{couleur}" stroke-width="2"/>')
        for gx, gy in cb["marques"]:
            px, py = X(gx), Y(gy)
            corps.append(_ligne(px - 4, py - 4, px + 4, py + 4, couleur=couleur, epaisseur=1.8))
            corps.append(_ligne(px - 4, py + 4, px + 4, py - 4, couleur=couleur, epaisseur=1.8))
        if cb["nom"]:
            # Position demandee, sinon la premiere qui laisse le nom loin des
            # axes et dans le cadre (un nom pose sur l'axe cachait une graduation).
            essais = [cb["position_nom"]] if cb["position_nom"] is not None else [
                0.85, 0.75, 0.92, 0.65, 0.55, 0.45, 0.35, 0.25, 0.15]
            # Une droite x = c proche de l'axe des ordonnees essaie aussi
            # l'autre cote ; les autres courbes gardent le cote demande.
            cotes = [cb["cote_nom"]]
            if cb["sorte"] == "verticale":
                cotes.append("dessous" if cb["cote_nom"] == "dessus" else "dessus")
            trouve = False
            for cote_ in cotes:
                for t_ in essais:
                    gx, gy, ux, uy = _le_long(cb["morceaux"], t_)
                    # Normale a la courbe, du cote demande, convertie a l'ecran (y vers le bas).
                    nx_, ny_ = -uy, ux
                    if cote_ == "dessous":
                        nx_, ny_ = -nx_, -ny_
                    ex, ey = X(gx) + 14 * nx_, Y(gy) - 14 * ny_
                    if (abs(ex - X(0)) >= 18 and abs(ey - Y(0)) >= 16
                            and all(math.dist((ex, ey), q) >= 22 for q in obstacles)
                            and X(bornes["xmin"]) + 8 <= ex <= X(bornes["xmax"]) - 8
                            and Y(bornes["ymax"]) + 8 <= ey <= Y(bornes["ymin"]) - 4
                            # Repere de seconde : un nom ne chevauche jamais un
                            # texte deja ecrit (graduation, nom d'une autre courbe).
                            and not (nouveautes and any(_chevauche(_boite_texte(ex, ey + 5, cb["nom"], 14), b)
                                                        for b in boites_txt))):
                        trouve = True
                        break
                if trouve:
                    break
            if nouveautes and not trouve:
                raise FigureInvalide(f"courbe {cb['nom']} : pas de place lisible pour son nom (texte qui en chevauche "
                                     "un autre) ; choisir position_nom ou cote_nom")
            corps.append(_texte_detoure(ex, ey + 5, cb["nom"], 14, couleur=couleur, gras=True))
            boites_txt.append(_boite_texte(ex, ey + 5, cb["nom"], 14))
    segs = p.get("segments", [])
    if not isinstance(segs, list):
        raise FigureInvalide("segments : liste attendue")
    for k, sg in enumerate(segs):
        bouts = []
        for cle in ("de", "a"):
            q = sg.get(cle) if isinstance(sg, dict) else None
            if not isinstance(q, list) or len(q) != 2:
                raise FigureInvalide(f"segment {k + 1} : \"{cle}\" s'écrit [x, y]")
            gx, gy = _nombre(q[0], "segments.x") / pas_x, _nombre(q[1], "segments.y") / pas_y
            if (2 * gx).denominator != 1 or (2 * gy).denominator != 1:
                raise FigureInvalide(f"segment {k + 1} : ({_coord(gx * pas_x)} ; {_coord(gy * pas_y)}) hors de la demi-graduation")
            if not (bornes["xmin"] <= gx <= bornes["xmax"] and bornes["ymin"] <= gy <= bornes["ymax"]):
                raise FigureInvalide(f"segment {k + 1} : ({_coord(gx * pas_x)} ; {_coord(gy * pas_y)}) hors du repère")
            bouts.append((float(gx), float(gy)))
        if bouts[0] == bouts[1]:
            raise FigureInvalide(f"segment {k + 1} : extrémités confondues")
        couleur = {"trait": TRAIT, "accent": ACCENT}.get(sg.get("couleur", "trait"))
        if couleur is None:
            raise FigureInvalide(f"segment {k + 1} : couleur \"trait\" ou \"accent\"")
        tirets = ' stroke-dasharray="5 4"' if sg.get("tirets") else ""
        (x1, y1), (x2, y2) = bouts
        corps.append(f'<line x1="{X(x1):.1f}" y1="{Y(y1):.1f}" x2="{X(x2):.1f}" y2="{Y(y2):.1f}" '
                     f'stroke="{couleur}" stroke-width="2" stroke-linecap="round"{tirets}/>')
    for (gx, gy) in _lectures_repere(p, courbes, bornes, pas_x, pas_y):
        px, py = X(gx), Y(gy)
        corps.append(f'<path d="M{px:.1f},{Y(0):.1f} V{py:.1f} H{X(0):.1f}" fill="none" '
                     f'stroke="{ACCENT}" stroke-width="1.2" stroke-dasharray="3 3"/>')
        corps.append(f'<circle cx="{px:.1f}" cy="{py:.1f}" r="3.5" fill="{ACCENT}"/>')
    # « O » au-dessus et a gauche de l'origine : sur la ligne des etiquettes de
    # l'axe horizontal, il collait a « −1 » et se lisait « −10 » (relecture L2).
    # Une courbe qui passe la (fonction carre, droite par l'origine) le
    # recouvrirait : il prend le premier coin libre, en bas a gauche en dernier
    # (a cote de « −1 », il se relit « −10 »).
    trace = [(X(gx), Y(gy)) for cb in courbes for m in cb["morceaux"] for gx, gy in _points_de(m)]
    seconde = _seconde_repere(p, bornes, pas_x, pas_y) if nouveautes else None
    if seconde is not None:
        # Les vecteurs et les textes de l'auteur ecartent « O » comme les
        # courbes ; la base (i, j), posee sur les axes, ne compte pas : « O »
        # reste en haut a gauche, decale de la pointe de j.
        for v in seconde["vecteurs"]:
            if not v["base"]:
                trace += list(_points_de([(X(v["de"][0]), Y(v["de"][1])), (X(v["a"][0]), Y(v["a"][1]))]))
        trace += [(X(t["x"]), Y(t["y"])) for t in seconde["textes"]]
    coins = ((-6, -6, "end"), (6, -6, "start"), (6, 15, "start"), (-6, 15, "end"))
    if seconde is not None and seconde["base"]:
        coins = ((-9, -6, "end"),) + coins[1:]
    for dx, dy, ancre in coins:
        centre = (X(0) + (dx - 4 if dx < 0 else dx + 4), Y(0) + dy - 4)
        if not any(math.dist(q, centre) < 12 for q in trace):
            break
    else:
        if grand and trace:
            # Aucun coin libre (cube et droite par l'origine) : le moins encombre.
            def marge(coin):
                ddx, ddy, _ = coin
                ce = (X(0) + (ddx - 4 if ddx < 0 else ddx + 4), Y(0) + ddy - 4)
                return min(math.dist(q, ce) for q in trace)
            dx, dy, ancre = max(coins, key=marge)
    if seconde is not None:
        boites_txt.append(_boite_texte(X(0) + dx, Y(0) + dy, "O", t_o, ancre))
        corps += _dessin_seconde(p, seconde, courbes, bornes, pas_x, pas_y, X, Y, L, H, boites_txt)
    corps.append(_texte(X(0) + dx, Y(0) + dy, "O", t_o, ancre=ancre, gras=True))

    noms = []
    for pt in p.get("points", []):
        nom = str(pt.get("nom", ""))[:3]
        vx, vy = _nombre(pt.get("x"), "points.x"), _nombre(pt.get("y"), "points.y")
        gx, gy = vx / pas_x, vy / pas_y
        if (gx * 2).denominator != 1 or (gy * 2).denominator != 1:
            raise FigureInvalide(f"point {nom} : coordonnees hors de la demi-graduation")
        if not (bornes["xmin"] <= gx <= bornes["xmax"] and bornes["ymin"] <= gy <= bornes["ymax"]):
            raise FigureInvalide(f"point {nom} : ({_relatif(vx)} ; {_relatif(vy)}) hors du repere")
        px, py = X(float(gx)), Y(float(gy))
        if pt.get("lecture"):
            corps.append(f'<path d="M{px:.1f},{py:.1f} V{Y(0):.1f} M{px:.1f},{py:.1f} H{X(0):.1f}" fill="none" '
                         f'stroke="{ACCENT}" stroke-width="1.2" stroke-dasharray="3 3"/>')
        corps.append(_ligne(px - 5, py - 5, px + 5, py + 5, couleur=ACCENT, epaisseur=2))
        corps.append(_ligne(px - 5, py + 5, px + 5, py - 5, couleur=ACCENT, epaisseur=2))
        pos = pt.get("position", "ne")
        if pos not in ("ne", "no", "se", "so"):
            raise FigureInvalide(f"point {nom} : position ne, no, se ou so")
        dx = 8 if pos[1] == "e" else -8
        dy = -8 if pos[0] == "n" else 18
        if seconde is not None and nom:
            # Repere de seconde : le nom d'un point ne chevauche aucun texte
            # (graduation d'un point pose sur un axe, nom de vecteur, texte libre).
            boite = _boite_texte(px + dx, py + dy, nom, 14, "start" if dx > 0 else "end")
            if any(_chevauche(boite, b) for b in boites_txt):
                raise FigureInvalide(f"point {nom} : son nom chevauche un autre texte ; changer sa position "
                                     "(ne, no, se, so)")
            boites_txt.append(boite)
        corps.append(_texte(px + dx, py + dy, nom, 14, ancre="start" if dx > 0 else "end", couleur=ACCENT, gras=True))
        noms.append(nom)

    alt = "Repère du plan d'origine O"
    if titres[0] or titres[1]:
        alt += f" ; en abscisse : {titres[0] or 'sans titre'}, en ordonnée : {titres[1] or 'sans titre'}"
    if courbes:
        # Le nom seulement : l'expression donnerait la reponse d'une lecture.
        alt += ", avec " + ", ".join(
            ("la droite" if cb["sorte"] in ("affine", "verticale") else "la courbe")
            + (f" {cb['nom']}" if cb["nom"] else "")
            for cb in courbes)
    nommes = [n for n in noms if n]
    if nommes:
        alt += ", avec les points " + ", ".join(nommes)
    if len(nommes) < len(noms):
        alt += f", {'et ' if nommes else 'avec '}{len(noms) - len(nommes)} point(s) sans nom"
    if seconde is not None:
        # Les noms seulement, la fleche ecrite en caracteres (u⃗) : jamais les
        # coordonnees, qui sont souvent la reponse.
        if seconde["base"]:
            alt += f", dans la base (i{FLECHE_COMBINANTE}, j{FLECHE_COMBINANTE})"
        auteur = [v for v in seconde["vecteurs"] if not v["base"]]
        if auteur:
            dits = [_nom_vecteur_alt(v) for v in auteur if v["nom"]]
            alt += ", avec " + (f"le vecteur {dits[0]}" if len(auteur) == 1 and dits else
                                f"les vecteurs {', '.join(dits)}" if len(dits) == len(auteur) else
                                f"{len(auteur)} vecteurs" + (f" dont {', '.join(dits)}" if dits else ""))
    return _svg(L, H, corps, alt), alt


# ---------------------------------------------------------------------------
#  Repere de seconde (etape 13) : vecteurs, base (i, j), textes, codages
# ---------------------------------------------------------------------------
# Tout passe par des chemins neufs, appeles seulement quand l'une de ces cles
# (ou une droite x = c) est presente : les figures d'avant ne changent pas
# d'un octet.

ORANGE = "#c2410c"
COULEURS_REPERE = {"accent": ACCENT, "orange": ORANGE, "trait": TRAIT}
# Fleche combinante (U+20D7) : le texte alternatif ecrit u⃗ en caracteres.
FLECHE_COMBINANTE = chr(0x20D7)
# Nom d'un vecteur : 1 ou 2 lettres (u, AB), un coefficient devant au besoin
# (2u, −v, −3u), un prime derriere (u′). La fleche couvre les lettres seules.
NOM_VECTEUR = re.compile(r"^(?P<k>[−-]?\d{0,2})(?P<l>[A-Za-z]{1,2})(?P<p>[′']?)$")
CLES_REPERE_SECONDE = ("vecteurs", "base", "textes", "codages")
VECTEURS_MAX = 6
TEXTES_MAX = 8
T_NOM_VECTEUR = 15
# Un vecteur va d'un noeud a un autre : il mesure au moins une graduation, soit
# 16,25 px a l'ecran (16 graduations au plus), assez pour sa pointe de 11 px.


def _boite_texte(x: float, y: float, t: str, taille: int, ancre: str = "middle") -> tuple:
    """Boite estimee d'un texte SVG (meme largeur que _placer)."""
    w = _largeur_texte(t, taille)
    x0 = x - (w if ancre == "end" else w / 2 if ancre == "middle" else 0)
    return (x0 - 1, y - 0.78 * taille, x0 + w + 1, y + 2)


def _chevauche(a: tuple, b: tuple) -> bool:
    """Deux boites qui se recouvrent (se toucher par un bord ne compte pas)."""
    return not (a[2] <= b[0] or b[2] <= a[0] or a[3] <= b[1] or b[3] <= a[1])


def _nouveautes_repere(p: dict) -> list[str]:
    """Cles du repere de seconde presentes : elles imposent le grand texte."""
    cles = [k for k in CLES_REPERE_SECONDE if p.get(k) not in (None, False, [])]
    brutes = p.get("courbes", [])
    if isinstance(brutes, list) and any(isinstance(cb, dict) and cb.get("sorte") == "verticale" for cb in brutes):
        cles.append("droite verticale")
    return cles


def _noeud_repere(q, quoi: str, bornes: dict, pas_x: Fraction, pas_y: Fraction, demi: bool = False):
    """[x, y] en valeurs -> (gx, gy) en graduations, sur un noeud (ou la
    demi-graduation) et dans le cadre ; sinon refus."""
    if not isinstance(q, (list, tuple)) or len(q) != 2:
        raise FigureInvalide(f"{quoi} : s'écrit [x, y]")
    vx, vy = _nombre(q[0], f"{quoi}.x"), _nombre(q[1], f"{quoi}.y")
    gx, gy = vx / pas_x, vy / pas_y
    grain = 2 if demi else 1
    if (grain * gx).denominator != 1 or (grain * gy).denominator != 1:
        raise FigureInvalide(f"{quoi} : ({_coord(vx)} ; {_coord(vy)}) hors "
                             + ("de la demi-graduation" if demi else "des nœuds du quadrillage"))
    if not (bornes["xmin"] <= gx <= bornes["xmax"] and bornes["ymin"] <= gy <= bornes["ymax"]):
        raise FigureInvalide(f"{quoi} : ({_coord(vx)} ; {_coord(vy)}) hors du repère")
    return gx, gy


def _superposes(v: dict, w: dict) -> bool:
    """Deux vecteurs sur une meme droite qui se recouvrent sur plus d'un point."""
    (ax, ay), (bx, by) = v["de"], v["a"]
    (cx, cy), (dx, dy) = w["de"], w["a"]
    ux, uy = bx - ax, by - ay
    if ux * (dy - cy) - uy * (dx - cx) != 0 or ux * (cy - ay) - uy * (cx - ax) != 0:
        return False

    def t(x, y):
        return (x - ax) * ux + (y - ay) * uy
    lo, hi = sorted((t(cx, cy), t(dx, dy)))
    return min(ux * ux + uy * uy, hi) > max(0, lo)


def _nom_vecteur_alt(v: dict) -> str:
    k, l, pr = v["parties"]
    return f"{k}{l}{FLECHE_COMBINANTE}{pr}"


def _seconde_repere(p: dict, bornes: dict, pas_x: Fraction, pas_y: Fraction) -> dict:
    """Lit et controle les vecteurs, la base, les textes et les codages."""
    brutes = p.get("vecteurs") or []
    if not isinstance(brutes, list) or len(brutes) > VECTEURS_MAX:
        raise FigureInvalide(f"vecteurs : liste d'au plus {VECTEURS_MAX} vecteurs")
    vecteurs, noms = [], set()
    for k, v in enumerate(brutes):
        if not isinstance(v, dict):
            raise FigureInvalide(f"vecteur {k + 1} : objet attendu")
        nom = v.get("nom") or ""
        if not isinstance(nom, str):
            raise FigureInvalide(f"vecteur {k + 1} : nom écrit en texte")
        quoi = f"vecteur {nom or k + 1}"
        m = NOM_VECTEUR.match(nom) if nom else None
        if nom and m is None:
            raise FigureInvalide(f"{quoi} : nom de 1 ou 2 lettres, avec au besoin un coefficient devant (« 2u », "
                                 "« −v ») et un prime derrière (« u′ »)")
        if nom and nom in noms:
            raise FigureInvalide(f"{quoi} : deux vecteurs portent le même nom")
        noms.add(nom)
        de = _noeud_repere(v.get("de"), f"{quoi} (origine)", bornes, pas_x, pas_y)
        a = _noeud_repere(v.get("a"), f"{quoi} (extrémité)", bornes, pas_x, pas_y)
        if de == a:
            raise FigureInvalide(f"{quoi} : origine et extrémité confondues (vecteur nul : rien à dessiner)")
        couleur = COULEURS_REPERE.get(v.get("couleur", "accent"))
        if couleur is None:
            raise FigureInvalide(f"{quoi} : couleur \"accent\", \"orange\" ou \"trait\"")
        lecture = v.get("lecture", False)
        if not isinstance(lecture, bool):
            raise FigureInvalide(f"{quoi} : lecture true ou false")
        parties = (m.group("k").replace("-", MOINS), m.group("l"), m.group("p").replace("'", "′")) if m else ("", "", "")
        vecteurs.append({"nom": nom, "parties": parties, "de": de, "a": a, "couleur": couleur,
                         "lecture": lecture, "base": False})
    base = p.get("base", False)
    if not isinstance(base, bool):
        raise FigureInvalide("base : true ou false")
    if base:
        if pas_x != pas_y:
            raise FigureInvalide("base : (i, j) est une base orthonormée, même pas sur les deux axes (pas_x = pas_y)")
        u = 1 / pas_x
        if u.denominator != 1:
            raise FigureInvalide("base : 1 doit tomber sur un nœud des deux axes (pas de la forme 1/n)")
        if u > bornes["xmax"] or u > bornes["ymax"]:
            raise FigureInvalide("base : les points (1 ; 0) et (0 ; 1) doivent être dans le repère")
        if {"i", "j"} & noms:
            raise FigureInvalide("base : les noms i et j sont pris par la base")
        vecteurs = [{"nom": "i", "parties": ("", "i", ""), "de": (Fraction(0), Fraction(0)), "a": (u, Fraction(0)),
                     "couleur": ORANGE, "lecture": False, "base": True},
                    {"nom": "j", "parties": ("", "j", ""), "de": (Fraction(0), Fraction(0)), "a": (Fraction(0), u),
                     "couleur": ORANGE, "lecture": False, "base": True}] + vecteurs
    for i in range(len(vecteurs)):
        for j in range(i + 1, len(vecteurs)):
            if _superposes(vecteurs[i], vecteurs[j]):
                ni, nj = vecteurs[i]["nom"] or i + 1, vecteurs[j]["nom"] or j + 1
                raise FigureInvalide(f"vecteurs {ni} et {nj} : superposés sur une même droite, l'un cache l'autre")

    brutes = p.get("textes") or []
    if not isinstance(brutes, list) or len(brutes) > TEXTES_MAX:
        raise FigureInvalide(f"textes : liste d'au plus {TEXTES_MAX} textes")
    textes = []
    for k, t in enumerate(brutes):
        if not isinstance(t, dict):
            raise FigureInvalide(f"texte {k + 1} : objet attendu")
        ecrit = t.get("texte")
        if not isinstance(ecrit, str) or not 0 < len(ecrit.strip()) <= 12:
            raise FigureInvalide(f"texte {k + 1} : de 1 à 12 caractères")
        gx, gy = _noeud_repere([t.get("x"), t.get("y")], f"texte « {ecrit} »", bornes, pas_x, pas_y, demi=True)
        couleur = COULEURS_REPERE.get(t.get("couleur", "trait"))
        if couleur is None:
            raise FigureInvalide(f"texte « {ecrit} » : couleur \"accent\", \"orange\" ou \"trait\"")
        textes.append({"texte": ecrit.replace("-", MOINS), "x": gx, "y": gy, "couleur": couleur})

    brutes = p.get("codages") or []
    if not isinstance(brutes, list):
        raise FigureInvalide("codages : liste attendue")
    if brutes and pas_x != pas_y:
        raise FigureInvalide("codages : même pas sur les deux axes, sinon le dessin ne montre ni les longueurs ni les "
                             "angles vrais")
    codages = []
    for k, cd in enumerate(brutes):
        quoi = f"codage {k + 1}"
        if not isinstance(cd, dict) or ("egaux" in cd) == ("angle_droit" in cd):
            raise FigureInvalide(f"{quoi} : {{\"egaux\": [...]}} ou {{\"angle_droit\": [A, S, B]}}")
        if "egaux" in cd:
            segs = cd["egaux"]
            if not isinstance(segs, list) or not 2 <= len(segs) <= 4:
                raise FigureInvalide(f"{quoi} : 2 à 4 segments [[x, y], [x, y]]")
            marque = cd.get("marque", 1)
            if marque not in (1, 2, 3) or isinstance(marque, bool):
                raise FigureInvalide(f"{quoi} : marque 1, 2 ou 3 (traits de codage)")
            lus, longueurs = [], []
            for s in segs:
                if not isinstance(s, list) or len(s) != 2:
                    raise FigureInvalide(f"{quoi} : chaque segment s'écrit [[x, y], [x, y]]")
                e1 = _noeud_repere(s[0], quoi, bornes, pas_x, pas_y, demi=True)
                e2 = _noeud_repere(s[1], quoi, bornes, pas_x, pas_y, demi=True)
                if e1 == e2:
                    raise FigureInvalide(f"{quoi} : extrémités confondues")
                lus.append((e1, e2))
                longueurs.append((e2[0] - e1[0]) ** 2 + (e2[1] - e1[1]) ** 2)
            if len(set(longueurs)) != 1:
                raise FigureInvalide(f"{quoi} : segments codés de même longueur qui ne le sont pas "
                                     "(la figure tromperait l'œil)")
            codages.append({"egaux": lus, "marque": marque})
        else:
            pts = cd["angle_droit"]
            if not isinstance(pts, list) or len(pts) != 3:
                raise FigureInvalide(f"{quoi} : angle_droit s'écrit [A, S, B], sommet S au milieu")
            A, S, B = (_noeud_repere(q, quoi, bornes, pas_x, pas_y, demi=True) for q in pts)
            if A == S or B == S:
                raise FigureInvalide(f"{quoi} : un côté de l'angle est nul")
            if (A[0] - S[0]) * (B[0] - S[0]) + (A[1] - S[1]) * (B[1] - S[1]) != 0:
                raise FigureInvalide(f"{quoi} : angle codé droit qui ne l'est pas (la figure tromperait l'œil)")
            codages.append({"angle_droit": (A, S, B)})
    return {"vecteurs": vecteurs, "base": base, "textes": textes, "codages": codages}


def _placer_nom_vecteur(v: dict, ecran: tuple, boites: list, autres: list, traits: list, axes: list,
                        pts_courbes: list, L: float, H: float) -> tuple:
    """Place le nom d'un vecteur le long de son trait, du premier cote libre :
    jamais sur un autre texte ni hors de la figure (refus sinon), en evitant
    les traits et les courbes. Rend (x de debut du texte, ligne de base)."""
    (x1, y1), (x2, y2) = ecran
    n = math.hypot(x2 - x1, y2 - y1)
    ux, uy = (x2 - x1) / n, (y2 - y1) / n
    nx, ny = -uy, ux
    k, l, pr = v["parties"]
    largeur = sum(_largeur_texte(s, T_NOM_VECTEUR) for s in (k, l, pr) if s)
    w, h = largeur + 2, 22
    meilleur = None
    for rang, t in enumerate((0.5, 0.4, 0.6, 0.3, 0.7, 0.2, 0.8)):
        for cote, sg in enumerate((1, -1)):
            for ecart in (5, 10):
                d = ecart + abs(nx) * w / 2 + abs(ny) * h / 2
                cx = x1 + (x2 - x1) * t + sg * nx * d
                cy = y1 + (y2 - y1) * t + sg * ny * d
                boite = (cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2)
                if boite[0] < 1 or boite[1] < 1 or boite[2] > L - 1 or boite[3] > H - 1:
                    continue
                if any(_chevauche(boite, b) for b in boites + autres):
                    continue
                score = rang + 2 * cote + 3 * (ecart > 5)
                score += 10 * sum(1 for a, b in traits if _coupe_boite(a, b, boite))
                score += 3 * sum(1 for a, b in axes if _coupe_boite(a, b, boite))
                score += 10 * any(boite[0] <= x <= boite[2] and boite[1] <= y <= boite[3] for x, y in pts_courbes)
                if meilleur is None or score < meilleur[0]:
                    meilleur = (score, cx, cy, boite)
    if meilleur is None:
        raise FigureInvalide(f"vecteur {v['nom']} : pas de place lisible pour son nom (il chevaucherait un autre "
                             "texte ou sortirait de la figure) ; écarter les vecteurs ou agrandir le repère")
    _, cx, cy, boite = meilleur
    boites.append(boite)
    return cx - largeur / 2, cy + h / 2 - 4


def _dessin_seconde(p: dict, seconde: dict, courbes: list, bornes: dict, pas_x: Fraction, pas_y: Fraction,
                    X, Y, L: float, H: float, boites: list) -> list[str]:
    """Codages, vecteurs (pointes, lectures, noms) et textes libres."""
    corps: list[str] = []
    # Noms et croix des points (dessines plus loin, apres « O ») : a eviter ;
    # ranges a part, chaque point controle ensuite son nom contre `boites`.
    autres: list[tuple] = []
    for pt in p.get("points", []):
        try:
            px = X(float(_nombre(pt.get("x"), "points.x") / pas_x))
            py = Y(float(_nombre(pt.get("y"), "points.y") / pas_y))
        except (FigureInvalide, AttributeError):
            continue                     # refuse plus loin, avec son message
        pos = pt.get("position", "ne") if pt.get("position", "ne") in ("ne", "no", "se", "so") else "ne"
        dx, dy = (8 if pos[1] == "e" else -8), (-8 if pos[0] == "n" else 18)
        nom = str(pt.get("nom", ""))[:3]
        autres.append((px - 6, py - 6, px + 6, py + 6))
        if nom:
            autres.append(_boite_texte(px + dx, py + dy, nom, 14, "start" if dx > 0 else "end"))
    ecran = [((X(v["de"][0]), Y(v["de"][1])), (X(v["a"][0]), Y(v["a"][1]))) for v in seconde["vecteurs"]]
    traits = []
    for (x1, y1), (x2, y2) in ecran:
        n = math.hypot(x2 - x1, y2 - y1)
        ux, uy = (x2 - x1) / n, (y2 - y1) / n
        g = (x2 - ux * 11 - uy * 5, y2 - uy * 11 + ux * 5)
        d = (x2 - ux * 11 + uy * 5, y2 - uy * 11 - ux * 5)
        traits += [((x1, y1), (x2, y2)), (g, (x2, y2)), (d, (x2, y2)), (g, d)]
    for sg in p.get("segments", []):
        try:
            a = (X(float(_nombre(sg["de"][0], "x") / pas_x)), Y(float(_nombre(sg["de"][1], "y") / pas_y)))
            b = (X(float(_nombre(sg["a"][0], "x") / pas_x)), Y(float(_nombre(sg["a"][1], "y") / pas_y)))
            traits.append((a, b))
        except (FigureInvalide, KeyError, TypeError, IndexError):
            continue
    axes = [((X(bornes["xmin"]), Y(0)), (X(bornes["xmax"]), Y(0))), ((X(0), Y(bornes["ymin"])), (X(0), Y(bornes["ymax"])))]
    pts_courbes = [(X(gx), Y(gy)) for cb in courbes for m in cb["morceaux"] for gx, gy in _points_de(m)]

    # Textes libres : places fixes, controlees avant les noms des vecteurs.
    for t in seconde["textes"]:
        tx, ty = X(t["x"]), Y(t["y"]) + 5
        boite = _boite_texte(tx, ty, t["texte"], 14)
        if boite[0] < 1 or boite[1] < 1 or boite[2] > L - 1 or boite[3] > H - 1:
            raise FigureInvalide(f"texte « {t['texte']} » : sort de la figure")
        if any(_chevauche(boite, b) for b in boites + autres):
            raise FigureInvalide(f"texte « {t['texte']} » : chevauche un autre texte ou un point "
                                 "(graduation, nom, « O »)")
        boites.append(boite)

    for cd in seconde["codages"]:
        if "egaux" in cd:
            for e1, e2 in cd["egaux"]:
                (xa, ya), (xb, yb) = (X(e1[0]), Y(e1[1])), (X(e2[0]), Y(e2[1]))
                n = math.hypot(xb - xa, yb - ya)
                ux, uy = (xb - xa) / n, (yb - ya) / n
                mx, my = (xa + xb) / 2, (ya + yb) / 2
                for r in range(cd["marque"]):
                    s = (r - (cd["marque"] - 1) / 2) * 4
                    cx, cy = mx + ux * s, my + uy * s
                    corps.append(_ligne(cx - uy * 6, cy + ux * 6, cx + uy * 6, cy - ux * 6, epaisseur=1.6))
        else:
            A, S, B = ((X(q[0]), Y(q[1])) for q in cd["angle_droit"])
            ua = ((A[0] - S[0]) / math.dist(A, S), (A[1] - S[1]) / math.dist(A, S))
            ub = ((B[0] - S[0]) / math.dist(B, S), (B[1] - S[1]) / math.dist(B, S))
            q1 = (S[0] + ua[0] * 9, S[1] + ua[1] * 9)
            q2 = (q1[0] + ub[0] * 9, q1[1] + ub[1] * 9)
            q3 = (S[0] + ub[0] * 9, S[1] + ub[1] * 9)
            corps.append(f'<path d="M{q1[0]:.1f},{q1[1]:.1f} L{q2[0]:.1f},{q2[1]:.1f} L{q3[0]:.1f},{q3[1]:.1f}" '
                         f'fill="none" stroke="{TRAIT}" stroke-width="1.4"/>')

    for v, ((x1, y1), (x2, y2)) in zip(seconde["vecteurs"], ecran):
        if v["lecture"] and x1 != x2 and y1 != y2:
            # Deplacement horizontal, puis vertical (lecture des coordonnees).
            corps.append(f'<path d="M{x1:.1f},{y1:.1f} H{x2:.1f} V{y2:.1f}" fill="none" stroke="{v["couleur"]}" '
                         f'stroke-width="1.3" stroke-dasharray="4 3"/>')
    for v, ((x1, y1), (x2, y2)) in zip(seconde["vecteurs"], ecran):
        n = math.hypot(x2 - x1, y2 - y1)
        ux, uy = (x2 - x1) / n, (y2 - y1) / n
        # Le trait s'arrete au pied de la pointe (meme dessin que `geometrie`).
        corps.append(_ligne(x1, y1, x2 - ux * 9, y2 - uy * 9, couleur=v["couleur"], epaisseur=2.2))
        corps.append(f'<path d="M{x2:.1f},{y2:.1f} L{x2 - ux * 11 - uy * 5:.1f},{y2 - uy * 11 + ux * 5:.1f} '
                     f'L{x2 - ux * 11 + uy * 5:.1f},{y2 - uy * 11 - ux * 5:.1f} Z" fill="{v["couleur"]}"/>')
    for v, seg in zip(seconde["vecteurs"], ecran):
        if not v["nom"]:
            continue
        x0, yb = _placer_nom_vecteur(v, seg, boites, autres, traits, axes, pts_courbes, L, H)
        k, l, pr = v["parties"]
        corps.append(_texte_detoure(x0, yb, k + l + pr, T_NOM_VECTEUR, ancre="start", couleur=v["couleur"], gras=True))
        # Fleche au-dessus des lettres seules (« 2u » : sur le u).
        xa = x0 + (_largeur_texte(k, T_NOM_VECTEUR) if k else 0)
        xb = xa + _largeur_texte(l, T_NOM_VECTEUR)
        yf = yb - 15
        corps.append(_ligne(xa - 1, yf, xb + 1, yf, couleur=v["couleur"], epaisseur=1.3))
        corps.append(f'<path d="M{xb + 3:.1f},{yf:.1f} l-5,-3 v6 z" fill="{v["couleur"]}"/>')
    for t in seconde["textes"]:
        corps.append(_texte_detoure(X(t["x"]), Y(t["y"]) + 5, t["texte"], 14, couleur=t["couleur"]))
    return corps


def _intersection_verticale(ca: dict, cb: dict, i: int, j: int, bornes: dict, pas_x: Fraction, pas_y: Fraction):
    """Point commun d'une droite x = c et d'une autre courbe : sur la
    demi-graduation s'il est dans le cadre (sinon refus, comme les autres)."""
    nom_a, nom_b = ca["nom"] or i + 1, cb["nom"] or j + 1
    if ca["sorte"] != "verticale":
        ca, cb = cb, ca
    if cb["sorte"] == "verticale":
        return                           # deux droites x = c distinctes : paralleles
    g = ca["fonction"][1]
    sorte, f = cb["fonction"]
    if sorte in SORTES_LYCEE:
        if not f.definie(g):
            return
        gy = f.valeur(g)
    elif sorte == "ligne":
        if not f[0][0] <= g <= f[-1][0]:
            return
        gy = _valeur(cb["fonction"], g)
    else:
        gy = f(Fraction(g))
    if bornes["ymin"] <= gy <= bornes["ymax"] and (2 * gy).denominator != 1:
        lisse = sorte == "lisse"
        raise FigureInvalide(
            f"courbes {nom_a} et {nom_b} : elles se coupent en ({_coord(g * pas_x)} ; {_coord(gy * pas_y)}), "
            + ("hors des points donnés de la courbe lisse " if lisse else "hors de la demi-graduation ")
            + "(intersection_libre pour l'accepter)")


COULEURS_COURBES = (ACCENT, "#c2410c", TRAIT)


def _coord(v: Fraction) -> str:
    """Coordonnee d'un message de refus : exacte si simple, sinon approchee."""
    return _relatif(v) if v.denominator <= 100 else "≈ " + f"{float(v):.2f}".replace(".", ",").replace("-", MOINS)


def _texte_detoure(x: float, y: float, t: str, taille: int, ancre: str = "middle",
                   couleur: str = TRAIT, gras: bool = False) -> str:
    """Texte pose sur le quadrillage : un contour blanc le garde lisible."""
    return _texte(x, y, t, taille, ancre, couleur, gras).replace(
        "<text ", '<text stroke="#ffffff" stroke-width="3.5" paint-order="stroke" ', 1)


def _courbes_repere(p: dict, bornes: dict, pas_x: Fraction, pas_y: Fraction) -> list[dict]:
    """Courbes du repere, en graduations : morceaux visibles, controles de lecture.

    Tout est calcule en fractions exactes sur les noeuds ; seul le trace de la
    fonction carre est echantillonne."""
    brutes = p.get("courbes", [])
    if not isinstance(brutes, list) or len(brutes) > 3:
        raise FigureInvalide("courbes : liste d'au plus 3 courbes")
    x0, x1, y0, y1 = bornes["xmin"], bornes["xmax"], bornes["ymin"], bornes["ymax"]
    res, noms = [], set()
    for k, cb in enumerate(brutes):
        sorte = cb.get("sorte")
        nom = str(cb.get("nom", ""))[:4]
        quoi = f"courbe {nom or k + 1}"
        if nom and nom in noms:
            raise FigureInvalide(f"{quoi} : deux courbes portent le même nom")
        noms.add(nom)
        pos = cb.get("position_nom")
        if pos is not None and (not isinstance(pos, (int, float)) or isinstance(pos, bool) or not 0 <= pos <= 1):
            raise FigureInvalide(f"{quoi} : position_nom entre 0 et 1")
        cote = cb.get("cote_nom", "dessus")
        if cote not in ("dessus", "dessous"):
            raise FigureInvalide(f"{quoi} : cote_nom \"dessus\" ou \"dessous\"")
        marques = []
        if sorte == "affine":
            a, b = _nombre(cb.get("a"), f"{quoi}.a"), _nombre(cb.get("b", 0), f"{quoi}.b")

            def f(gx: Fraction, a=a, b=b) -> Fraction:      # en graduations
                return (a * gx * pas_x + b) / pas_y
            noeuds = [gx for gx in range(x0, x1 + 1) if f(Fraction(gx)).denominator == 1 and y0 <= f(Fraction(gx)) <= y1]
            if len(noeuds) < 2:
                raise FigureInvalide(f"{quoi} : la droite passe par moins de deux nœuds du quadrillage dans le cadre ; "
                                     "ni son coefficient ni une image ne se lisent sûrement")
            morceau = _segment_dans_cadre(a * pas_x / pas_y, b / pas_y, bornes)
            morceaux = [morceau]
            fonction = ("affine", f)
        elif sorte == "carre":
            a, b = _nombre(cb.get("a", 1), f"{quoi}.a"), _nombre(cb.get("b", 0), f"{quoi}.b")
            if a == 0:
                raise FigureInvalide(f"{quoi} : a non nul")
            if (b / pas_y).denominator != 1 or not y0 <= b / pas_y <= y1:
                raise FigureInvalide(f"{quoi} : le sommet (0 ; {_relatif(b)}) doit être un nœud du cadre")

            def f(gx: Fraction, a=a, b=b) -> Fraction:
                v = gx * pas_x
                return (a * v * v + b) / pas_y
            morceaux = _echantillonner(lambda g: float(f(Fraction(g))), bornes)
            fonction = ("carre", f)
        elif sorte == "second_degre":
            # Trinome quelconque (annales : f(x) = (x - 1)(x + 3)), range avec la
            # fonction carre : meme trace echantillonne, memes intersections.
            a = _nombre(cb.get("a", 1), f"{quoi}.a")
            b = _nombre(cb.get("b", 0), f"{quoi}.b")
            c = _nombre(cb.get("c", 0), f"{quoi}.c")
            if a == 0:
                raise FigureInvalide(f"{quoi} : a non nul")
            xs = -b / (2 * a)
            ys = a * xs * xs + b * xs + c
            if (xs / pas_x).denominator != 1 or (ys / pas_y).denominator != 1                     or not (x0 <= xs / pas_x <= x1 and y0 <= ys / pas_y <= y1):
                raise FigureInvalide(f"{quoi} : le sommet ({_coord(xs)} ; {_coord(ys)}) doit être un nœud du cadre")

            def f(gx: Fraction, a=a, b=b, c=c) -> Fraction:
                v = gx * pas_x
                return (a * v * v + b * v + c) / pas_y
            morceaux = _echantillonner(lambda g: float(f(Fraction(g))), bornes)
            fonction = ("carre", f)
        elif sorte == "ligne":
            pts = cb.get("points")
            if not isinstance(pts, list) or len(pts) < 2:
                raise FigureInvalide(f"{quoi} : au moins deux points [x, y]")
            sommets = []
            for q in pts:
                if not isinstance(q, list) or len(q) != 2:
                    raise FigureInvalide(f"{quoi} : chaque point s'écrit [x, y]")
                gx, gy = _nombre(q[0], f"{quoi}.x") / pas_x, _nombre(q[1], f"{quoi}.y") / pas_y
                if (2 * gx).denominator != 1 or (2 * gy).denominator != 1:
                    raise FigureInvalide(f"{quoi} : ({_coord(gx * pas_x)} ; {_coord(gy * pas_y)}) hors de la demi-graduation")
                if not (x0 <= gx <= x1 and y0 <= gy <= y1):
                    raise FigureInvalide(f"{quoi} : ({_coord(gx * pas_x)} ; {_coord(gy * pas_y)}) hors du repère")
                if sommets and gx <= sommets[-1][0]:
                    raise FigureInvalide(f"{quoi} : abscisses strictement croissantes (une courbe de fonction)")
                sommets.append((gx, gy))
            morceaux = [[(float(gx), float(gy)) for gx, gy in sommets]]
            if cb.get("marques"):
                marques = [(float(gx), float(gy)) for gx, gy in sommets]
            fonction = ("ligne", sommets)
        elif sorte == "verticale":
            # Droite x = c (seconde, H009) : pas une courbe de fonction ; sur un
            # noeud, pour que c se lise surement.
            if cb.get("asymptotes") is not None:
                raise FigureInvalide(f"{quoi} : \"asymptotes\" seulement pour la fonction inverse")
            g = _nombre(cb.get("x"), f"{quoi}.x") / pas_x
            if g.denominator != 1 or not x0 <= g <= x1:
                raise FigureInvalide(f"{quoi} : x = {_coord(g * pas_x)} doit être un nœud de l'axe des abscisses, "
                                     "dans le cadre")
            if g == 0:
                raise FigureInvalide(f"{quoi} : x = 0 est l'axe des ordonnées lui-même ; le nommer dans l'énoncé "
                                     "plutôt que le redessiner")
            if any(r["sorte"] == "verticale" and r["fonction"][1] == g for r in res):
                raise FigureInvalide(f"{quoi} : deux droites x = {_coord(g * pas_x)} confondues")
            morceaux = [[(float(g), float(y0)), (float(g), float(y1))]]
            fonction = ("verticale", g)
        elif sorte == "lisse":
            if cb.get("asymptotes") is not None:
                raise FigureInvalide(f"{quoi} : \"asymptotes\" seulement pour la fonction inverse")
            fl = _CourbeLisse.depuis(cb, quoi, bornes, pas_x, pas_y)
            morceaux = fl.trace()
            fonction = ("lisse", fl)
            if cb.get("marques"):
                marques = [(float(gx), float(gy)) for gx, gy in fl.pts[1:-1]]
        elif sorte in SORTES_LYCEE:
            fl = _FonctionLycee.depuis(cb, quoi, bornes, pas_x, pas_y)
            morceaux = fl.trace(bornes)
            if not morceaux:
                raise FigureInvalide(f"{quoi} : la courbe n'est pas visible dans le cadre")
            fonction = (sorte, fl)
            if cb.get("asymptotes") is not None and sorte != "inverse":
                raise FigureInvalide(f"{quoi} : \"asymptotes\" seulement pour la fonction inverse")
            if cb.get("asymptotes"):
                asymptotes = [("v", float(fl.c)), ("h", float(fl.b))]
        else:
            raise FigureInvalide(f"{quoi} : sorte \"affine\", \"carre\", \"second_degre\", \"ligne\", "
                                 "\"inverse\", \"racine\", \"cube\", \"exponentielle\", \"lisse\" ou \"verticale\"")
        entree = {"sorte": sorte, "nom": nom, "tirets": bool(cb.get("tirets")), "cote_nom": cote,
                  "morceaux": morceaux, "marques": marques, "fonction": fonction,
                  "position_nom": pos}
        if sorte in SORTES_LYCEE and cb.get("asymptotes"):
            entree["asymptotes"] = asymptotes
        if sorte == "lisse":
            (ga, ya), (gb, yb) = fl.pts[0], fl.pts[-1]
            entree["bornes"] = [(float(ga), float(ya), fl.fermees[0]), (float(gb), float(yb), fl.fermees[1])]
        res.append(entree)
    if not p.get("intersection_libre"):
        for i in range(len(res)):
            for j in range(i + 1, len(res)):
                if "verticale" in (res[i]["sorte"], res[j]["sorte"]):
                    _intersection_verticale(res[i], res[j], i, j, bornes, pas_x, pas_y)
                    continue
                for gx in _intersections(res[i]["fonction"], res[j]["fonction"], bornes):
                    # Valeur prise sur la courbe du lycee s'il y en a une : une
                    # racine approchee peut tomber juste hors d'une ligne brisee.
                    fv = res[j]["fonction"] if (res[j]["fonction"][0] in SORTES_LYCEE
                                                and res[i]["fonction"][0] not in SORTES_LYCEE) else res[i]["fonction"]
                    gy = _valeur(fv, gx)
                    if y0 <= gy <= y1 and ((2 * gx).denominator != 1 or (2 * gy).denominator != 1):
                        lisse = "lisse" in (res[i]["sorte"], res[j]["sorte"])
                        raise FigureInvalide(
                            f"courbes {res[i]['nom'] or i + 1} et {res[j]['nom'] or j + 1} : elles se coupent en "
                            f"({_coord(gx * pas_x)} ; {_coord(gy * pas_y)}), "
                            + ("hors des points donnés de la courbe lisse " if lisse else "hors de la demi-graduation ")
                            + "(intersection_libre pour l'accepter)")
    return res


def _segment_dans_cadre(a: Fraction, b: Fraction, bornes: dict) -> list[tuple[float, float]]:
    """Partie visible de y = ax + b (en graduations), bornee par le cadre."""
    x0, x1, y0, y1 = (Fraction(bornes[k]) for k in ("xmin", "xmax", "ymin", "ymax"))
    lo, hi = x0, x1
    if a != 0:
        xa, xb = (y0 - b) / a, (y1 - b) / a
        lo, hi = max(lo, min(xa, xb)), min(hi, max(xa, xb))
    return [(float(lo), float(a * lo + b)), (float(hi), float(a * hi + b))]


def _echantillonner(f, bornes: dict) -> list[list[tuple[float, float]]]:
    """Trace echantillonne d'une courbe, coupe au bord du cadre."""
    x0, x1, y0, y1 = (bornes[k] for k in ("xmin", "xmax", "ymin", "ymax"))
    n = 240
    morceaux, cour, prec = [], [], None
    for i in range(n + 1):
        gx = x0 + (x1 - x0) * i / n
        gy = f(gx)
        dedans = y0 <= gy <= y1
        if prec is not None and dedans != prec[2]:
            # Point de sortie (ou d'entree) interpole sur le bord.
            bord = y1 if max(gy, prec[1]) > y1 else y0
            t = (bord - prec[1]) / (gy - prec[1])
            cour.append((prec[0] + t * (gx - prec[0]), bord))
            if not dedans:
                morceaux.append(cour)
                cour = []
        if dedans:
            cour.append((gx, gy))
        prec = (gx, gy, dedans)
    if len(cour) > 1:
        morceaux.append(cour)
    return [m for m in morceaux if len(m) > 1]


def _points_de(morceau):
    """Points d'un morceau, densifies : un segment long n'a que deux sommets."""
    for (xa, ya), (xb, yb) in zip(morceau, morceau[1:]):
        n = max(1, int(math.dist((xa, ya), (xb, yb)) * 8))
        for i in range(n):
            yield xa + (xb - xa) * i / n, ya + (yb - ya) * i / n
    yield morceau[-1]


def _le_long(morceaux, t: float) -> tuple[float, float, float, float]:
    """Point a la fraction t de la longueur visible, et direction unitaire."""
    segs = [(a, b) for m in morceaux for a, b in zip(m, m[1:])]
    long = [math.dist(a, b) for a, b in segs]
    reste = t * sum(long)
    for (a, b), lg in zip(segs, long):
        if reste <= lg or (a, b) == segs[-1]:
            u = min(reste / lg, 1.0) if lg else 0.0
            ux, uy = ((b[0] - a[0]) / lg, (b[1] - a[1]) / lg) if lg else (1.0, 0.0)
            return a[0] + u * (b[0] - a[0]), a[1] + u * (b[1] - a[1]), ux, uy
        reste -= lg
    raise FigureInvalide("courbe invisible dans le cadre")


def _valeur(fonction, gx: Fraction) -> Fraction:
    sorte, f = fonction
    if sorte in SORTES_LYCEE:
        return f.valeur(gx)
    if sorte != "ligne":
        return f(gx)
    for (xa, ya), (xb, yb) in zip(f, f[1:]):
        if xa <= gx <= xb:
            return ya + (yb - ya) * (gx - xa) / (xb - xa)
    raise FigureInvalide(f"abscisse {gx} hors de la ligne")


def _morceaux_lineaires(fonction, bornes: dict) -> list[tuple[Fraction, Fraction, Fraction, Fraction]]:
    """Fonction affine ou ligne brisee en morceaux (xa, xb, pente, ordonnee a l'origine)."""
    sorte, f = fonction
    if sorte == "affine":
        a, b = f(Fraction(1)) - f(Fraction(0)), f(Fraction(0))
        return [(Fraction(bornes["xmin"]), Fraction(bornes["xmax"]), a, b)]
    res = []
    for (xa, ya), (xb, yb) in zip(f, f[1:]):
        a = (yb - ya) / (xb - xa)
        res.append((xa, xb, a, ya - a * xa))
    return res


def _intersections(f1, f2, bornes: dict) -> list[Fraction]:
    """Abscisses (en graduations) ou deux courbes se coupent dans le cadre."""
    if f1[0] in SORTES_LYCEE or f2[0] in SORTES_LYCEE:
        return _intersections_numeriques(f1, f2, bornes)
    if f1[0] == "carre" and f2[0] == "carre":
        a1, b1, c1 = _trinome(f1[1])
        a2, b2, c2 = _trinome(f2[1])
        return [gx for gx in _racines_trinome(a1 - a2, b1 - b2, c1 - c2)
                if bornes["xmin"] <= gx <= bornes["xmax"]]
    if f2[0] == "carre":
        f1, f2 = f2, f1
    if f1[0] == "carre":
        # A x² + B x + C = p x + q sur chaque morceau lineaire (carre ou
        # trinome quelconque, en graduations).
        a, b, c = _trinome(f1[1])
        res = []
        for xa, xb, pe, q in _morceaux_lineaires(f2, bornes):
            res += [gx for gx in _racines_trinome(a, b - pe, c - q) if xa <= gx <= xb]
        return res
    res = []
    for xa, xb, p1, q1 in _morceaux_lineaires(f1, bornes):
        for xc, xd, p2, q2 in _morceaux_lineaires(f2, bornes):
            if p1 == p2:
                continue
            gx = (q2 - q1) / (p1 - p2)
            if max(xa, xc) <= gx <= min(xb, xd):
                res.append(gx)
    return res


def _trinome(f) -> tuple[Fraction, Fraction, Fraction]:
    """Coefficients (A, B, C) d'une fonction du second degre (en graduations),
    lus sur trois valeurs exactes."""
    c = f(Fraction(0))
    p, m = f(Fraction(1)), f(Fraction(-1))
    return (p + m) / 2 - c, (p - m) / 2, c


def _racines_trinome(a: Fraction, b: Fraction, c: Fraction) -> list[Fraction]:
    """Solutions de a x² + b x + c = 0 ; une racine irrationnelle est renvoyee
    legerement decalee de la grille, pour etre refusee si elle doit se lire."""
    if a == 0:
        return [] if b == 0 else [-c / b]
    disc = b * b - 4 * a * c
    if disc < 0:
        return []
    r = _racine(disc)
    res = []
    for sg in (1, -1):
        if isinstance(r, Fraction):
            res.append((-b + sg * r) / (2 * a))
        else:
            res.append(Fraction((-float(b) + sg * r) / (2 * float(a))).limit_denominator(10 ** 6) + Fraction(1, 10 ** 7))
    return sorted(set(res))


def _racine(d: Fraction):
    """Racine exacte d'une fraction si elle existe, sinon flottant."""
    n, m = math.isqrt(d.numerator), math.isqrt(d.denominator)
    if n * n == d.numerator and m * m == d.denominator:
        return Fraction(n, m)
    return math.sqrt(d)


# ---------------------------------------------------------------------------
#  Courbes de reference du lycee dans `repere` (inverse, racine carree, cube)
# ---------------------------------------------------------------------------

# "exponentielle" (etape 15, 1re) : y = a × base^x + b, ou y = a e^{kx} + b.
SORTES_LYCEE = ("inverse", "racine", "cube", "lisse", "exponentielle")
# Largeur utile d'une figure sur un telephone de 360 px (marges de l'ecran
# d'exercice ôtees, mesure de A10 5e lot G1) : en dessous, elle s'affiche sans
# reduction, et un texte de 14 px reste a 14 px.
LARGEUR_UTILE = 328


def _racine_cubique(t: Fraction):
    """Racine cubique exacte d'une fraction si elle existe, sinon flottant."""
    signe = -1 if t < 0 else 1

    def entiere(k: int):
        r = round(k ** (1 / 3))
        for q in (r - 1, r, r + 1):
            if q >= 0 and q ** 3 == k:
                return q
        return None
    n, d = entiere(abs(t.numerator)), entiere(t.denominator)
    if n is not None and d is not None:
        return signe * Fraction(n, d)
    return signe * (abs(float(t)) ** (1 / 3))


def _approche(x: float) -> Fraction:
    """Valeur irrationnelle, rendue legerement hors de la grille (comme dans
    _racines_trinome) : refusee si elle doit se lire."""
    return Fraction(x).limit_denominator(10 ** 6) + Fraction(1, 10 ** 7)


class _FonctionLycee:
    """y = a/(x - c) + b, y = a√x + b, y = a x³ + b, ou y = a × base^x + b
    (base > 0, base ≠ 1) et y = a e^{kx} + b (base "e", etape 15).

    Les methodes prennent et rendent des graduations (u en abscisse, v en
    ordonnee) ; X = u pas_x et Y = v pas_y sont les valeurs ecrites. Tout ce
    qui decide d'un refus est exact (fractions) ; seul le trace est en flottants.
    """

    def __init__(self, sorte: str, a: Fraction, b: Fraction, c: Fraction, px: Fraction, py: Fraction,
                 base=None, k: Fraction = Fraction(1)):
        self.sorte, self.a, self.b, self.c, self.px, self.py = sorte, a, b, c, px, py
        # base : Fraction (y = a base^x + b) ou "e" (y = a e^{kx} + b).
        self.base, self.k = base, k

    def _taux(self) -> float:
        """Logarithme de la base (base^x = e^{x × taux})."""
        return float(self.k) if self.base == "e" else math.log(float(self.base))

    @classmethod
    def depuis(cls, cb: dict, quoi: str, bornes: dict, px: Fraction, py: Fraction) -> "_FonctionLycee":
        sorte = cb["sorte"]
        a = _nombre(cb.get("a", 1), f"{quoi}.a")
        b = _nombre(cb.get("b", 0), f"{quoi}.b")
        if sorte != "inverse" and "c" in cb:
            raise FigureInvalide(f"{quoi} : \"c\" seulement pour la fonction inverse (a/(x − c) + b)")
        c = _nombre(cb.get("c", 0), f"{quoi}.c") if sorte == "inverse" else Fraction(0)
        if a == 0:
            raise FigureInvalide(f"{quoi} : a non nul")
        base, k = None, Fraction(1)
        if sorte != "exponentielle" and ("base" in cb or "k" in cb):
            raise FigureInvalide(f"{quoi} : \"base\" et \"k\" seulement pour la sorte exponentielle")
        if sorte == "exponentielle":
            # Trace exact de la fonction, jamais une courbe "lisse" par des points
            # arrondis : e^{0,5} ne tombe sur aucun noeud (cartographe, etape 15).
            if cb.get("base") == "e":
                base = "e"
                k = _nombre(cb.get("k", 1), f"{quoi}.k")
                if k == 0:
                    raise FigureInvalide(f"{quoi} : k non nul")
            else:
                if "k" in cb:
                    raise FigureInvalide(f"{quoi} : \"k\" seulement avec \"base\": \"e\" (y = a e^(kx) + b)")
                base = _nombre(cb.get("base"), f"{quoi}.base")
                if base <= 0 or base == 1:
                    raise FigureInvalide(f"{quoi} : base strictement positive et différente de 1 (ou \"e\")")
        x0, x1, y0, y1 = bornes["xmin"], bornes["xmax"], bornes["ymin"], bornes["ymax"]
        if (b / py).denominator != 1 or not y0 <= b / py <= y1:
            quoi_b = {"inverse": f"l'asymptote y = {_relatif(b)}",
                      "racine": f"l'origine (0 ; {_relatif(b)}) de la courbe",
                      "cube": f"le centre (0 ; {_relatif(b)}) de la courbe",
                      "exponentielle": f"l'asymptote y = {_relatif(b)}"}[sorte]
            raise FigureInvalide(f"{quoi} : {quoi_b} doit être une ligne ou un nœud du quadrillage, dans le cadre")
        if sorte == "inverse" and ((c / px).denominator != 1 or not x0 <= c / px <= x1):
            raise FigureInvalide(f"{quoi} : l'asymptote x = {_coord(c)} doit être une ligne du quadrillage, dans le cadre")
        if sorte == "racine" and x1 <= 0:
            raise FigureInvalide(f"{quoi} : la fonction racine carrée n'existe que pour x ⩾ 0 ; xmax doit être positif")
        f = cls(sorte, a, b, c, px, py, base, k)
        noeuds = []
        for u in range(x0, x1 + 1):
            if f.definie(Fraction(u)):
                v = f.exacte(Fraction(u))
                if v is not None and v.denominator == 1 and y0 <= v <= y1:
                    noeuds.append(u)
        # y = a e^{kx} + b ne passe par un noeud qu'en x = 0 : un seul suffit,
        # les lectures ailleurs sont refusees (valeur irrationnelle).
        minimum = 1 if base == "e" else 2
        if len(noeuds) < minimum:
            raise FigureInvalide(f"{quoi} : la courbe passe par moins de {'un nœud' if minimum == 1 else 'deux nœuds'} "
                                 "du quadrillage dans le cadre ; ni a ni une image ne se lisent sûrement")
        return f

    def definie(self, u) -> bool:
        if self.sorte == "inverse":
            return u * self.px != self.c
        if self.sorte == "racine":
            return u >= 0
        return True

    def domaine_texte(self) -> str:
        return {"inverse": f"x ≠ {_coord(self.c)}", "racine": "x ⩾ 0", "cube": "tous les réels",
                "exponentielle": "tous les réels"}[self.sorte]

    def exacte(self, u: Fraction):
        """Ordonnee exacte en graduations, ou None si elle est irrationnelle."""
        X = u * self.px
        if self.sorte == "inverse":
            return (self.a / (X - self.c) + self.b) / self.py
        if self.sorte == "racine":
            r = _racine(X)
            return (self.a * r + self.b) / self.py if isinstance(r, Fraction) else None
        if self.sorte == "exponentielle":
            # Exacte seulement pour un exposant entier (base rationnelle) ou nul (e).
            if self.base == "e":
                return (self.a + self.b) / self.py if X == 0 else None
            return (self.a * self.base ** int(X) + self.b) / self.py if X.denominator == 1 else None
        return (self.a * X ** 3 + self.b) / self.py

    def valeur(self, u: Fraction) -> Fraction:
        if not self.definie(u):
            raise FigureInvalide(f"abscisse {_coord(u * self.px)} hors de l'ensemble de définition ({self.domaine_texte()})")
        v = self.exacte(u)
        return v if v is not None else _approche(self.flottant(float(u)))

    def flottant(self, u: float):
        X = u * float(self.px)
        a, b, c, py = float(self.a), float(self.b), float(self.c), float(self.py)
        if self.sorte == "inverse":
            return None if X == c else (a / (X - c) + b) / py
        if self.sorte == "racine":
            return None if X < 0 else (a * math.sqrt(X) + b) / py
        if self.sorte == "exponentielle":
            e = X * self._taux()
            return None if e > 700 else (a * math.exp(e) + b) / py
        return (a * X ** 3 + b) / py

    def reciproque(self, v: float):
        """Abscisse (graduations) d'ordonnee v sur la courbe, ou None."""
        Y = v * float(self.py)
        a, b, c = float(self.a), float(self.b), float(self.c)
        if self.sorte == "inverse":
            return None if Y == b else (c + a / (Y - b)) / float(self.px)
        t = (Y - b) / a
        if self.sorte == "racine":
            return None if t < 0 else t * t / float(self.px)
        if self.sorte == "exponentielle":
            return None if t <= 0 else math.log(t) / self._taux() / float(self.px)
        return math.copysign(abs(t) ** (1 / 3), t) / float(self.px)

    def antecedents(self, v: Fraction, bornes: dict) -> list:
        """Antecedents exacts (graduations) d'une ordonnee, dans le cadre ; un
        antecedent irrationnel est rendu hors de la grille (_approche)."""
        Y = v * self.py
        if self.sorte == "inverse":
            if Y == self.b:
                return []
            X = self.c + self.a / (Y - self.b)
        else:
            t = (Y - self.b) / self.a
            if self.sorte == "exponentielle":
                if t <= 0:
                    return []
                X = self._exposant(t)
            elif self.sorte == "racine":
                if t < 0:
                    return []
                X = t * t
            else:
                r = _racine_cubique(t)
                X = r if isinstance(r, Fraction) else _approche(r)
        u = X / self.px
        if bornes["xmin"] <= u <= bornes["xmax"] and self.definie(u):
            return [u]
        return []

    def _exposant(self, t: Fraction) -> Fraction:
        """X tel que base^X = t (ou e^{kX} = t) : exact s'il est entier, sinon
        rendu hors de la grille (_approche)."""
        X = math.log(float(t)) / self._taux()
        if self.base == "e":
            return Fraction(0) if t == 1 else _approche(X)
        n = round(X)
        if abs(X - n) < 1e-6 and abs(n) <= 200 and self.base ** n == t:
            return Fraction(n)
        return _approche(X)

    def poles(self) -> list[float]:
        return [float(self.c / self.px)] if self.sorte == "inverse" else []

    def intervalles(self, bornes: dict) -> list[tuple[float, float]]:
        x0, x1 = float(bornes["xmin"]), float(bornes["xmax"])
        if self.sorte == "inverse":
            uc = float(self.c / self.px)
            res = [(x0, uc), (uc, x1)]
        elif self.sorte == "racine":
            res = [(max(x0, 0.0), x1)]
        else:
            res = [(x0, x1)]
        return [(lo, hi) for lo, hi in res if hi > lo]

    def trace(self, bornes: dict) -> list[list[tuple[float, float]]]:
        """Morceaux visibles. Chaque fonction est monotone sur chaque intervalle
        de son domaine : la partie visible est un intervalle, borne par les
        abscisses ou la courbe sort du cadre, calculees par la reciproque. On
        echantillonne a la fois en x et en y, pour que les parties presque
        verticales (pres de l'asymptote, depart de la racine) restent lisses."""
        y0, y1 = float(bornes["ymin"]), float(bornes["ymax"])
        morceaux = []
        for lo, hi in self.intervalles(bornes):
            cand = {lo, hi}
            for yb in (y0, y1):
                u = self.reciproque(yb)
                if u is not None and lo < u < hi:
                    cand.add(u)
            cand = sorted(cand)
            for s, t in zip(cand, cand[1:]):
                vm = self.flottant((s + t) / 2)
                if vm is None or not y0 <= vm <= y1 or t - s < 1e-9:
                    continue
                pts = []
                n = 160
                for k in range(n + 1):
                    u = s + (t - s) * k / n
                    v = self.flottant(u)
                    if v is not None:
                        pts.append((u, min(max(v, y0), y1)))
                fs = [v for v in (self.flottant(s), self.flottant(t)) if v is not None]
                if fs:
                    va, vb = min(max(min(fs), y0), y1), max(min(max(fs), y1), y0)
                    if len(fs) == 1:      # une extremite sur l'asymptote : jusqu'au bord du cadre
                        va, vb = (y0, vb) if self.flottant((s + t) / 2) < fs[0] else (va, y1)
                    for k in range(n + 1):
                        v = va + (vb - va) * k / n
                        u = self.reciproque(v)
                        if u is not None and s <= u <= t:
                            pts.append((u, v))
                pts.sort()
                propres = [pts[0]]
                for q in pts[1:]:
                    if abs(q[0] - propres[-1][0]) > 1e-9 or abs(q[1] - propres[-1][1]) > 1e-9:
                        propres.append(q)
                if len(propres) > 1:
                    morceaux.append(propres)
        return morceaux


class _CourbeLisse:
    """Courbe lisse quelconque par des points donnes (sorte "lisse").

    Interpolation d'Hermite cubique monotone (Fritsch et Carlson, pentes de
    PCHIP) : entre deux points consecutifs la courbe va de l'un a l'autre sans
    depasser ni revenir, et la pente est nulle en un point ou la variation
    change de sens (tangente horizontale aux extremums). Le trace ne sort donc
    jamais du cadre si les points y sont. Domaine : [x du premier point ; x du
    dernier], bornes marquees (fermees ou ouvertes).

    Seuls les points donnes sont des valeurs connues : toute lecture (image,
    antecedent, intersection) doit tomber sur l'un d'eux. Entre deux points, le
    trace est une invention du dessin, pas une donnee.
    """

    sorte = "lisse"

    def __init__(self, pts: list, fermees: tuple, px: Fraction, py: Fraction):
        self.pts, self.fermees, self.px, self.py = pts, fermees, px, py
        xs = [float(u) for u, _ in pts]
        ys = [float(v) for _, v in pts]
        h = [b - a for a, b in zip(xs, xs[1:])]
        d = [(ys[k + 1] - ys[k]) / h[k] for k in range(len(h))]
        n = len(pts)
        m = [0.0] * n
        if n == 2:
            m = [d[0], d[0]]
        else:
            for k in range(1, n - 1):
                if d[k - 1] * d[k] <= 0:
                    m[k] = 0.0                  # extremum ou palier : tangente horizontale
                else:
                    w1, w2 = 2 * h[k] + h[k - 1], h[k] + 2 * h[k - 1]
                    m[k] = (w1 + w2) / (w1 / d[k - 1] + w2 / d[k])

            def bout(h0, h1, d0, d1):
                # Formule a trois points, ramenee pour garder la monotonie.
                v = ((2 * h0 + h1) * d0 - h0 * d1) / (h0 + h1)
                if v * d0 <= 0:
                    return 0.0
                if d0 * d1 < 0 and abs(v) > 3 * abs(d0):
                    return 3 * d0
                return v
            m[0] = bout(h[0], h[1], d[0], d[1])
            m[-1] = bout(h[-1], h[-2], d[-1], d[-2])
        self._xs, self._ys, self._m = xs, ys, m

    @classmethod
    def depuis(cls, cb: dict, quoi: str, bornes: dict, px: Fraction, py: Fraction) -> "_CourbeLisse":
        brut = cb.get("points")
        if not isinstance(brut, list) or not 2 <= len(brut) <= 15:
            raise FigureInvalide(f"{quoi} : de 2 à 15 points [x, y]")
        pts = []
        for q in brut:
            if not isinstance(q, list) or len(q) != 2:
                raise FigureInvalide(f"{quoi} : chaque point s'écrit [x, y]")
            gx, gy = _nombre(q[0], f"{quoi}.x") / px, _nombre(q[1], f"{quoi}.y") / py
            if (2 * gx).denominator != 1 or (2 * gy).denominator != 1:
                raise FigureInvalide(f"{quoi} : ({_coord(gx * px)} ; {_coord(gy * py)}) hors de la demi-graduation")
            if not (bornes["xmin"] <= gx <= bornes["xmax"] and bornes["ymin"] <= gy <= bornes["ymax"]):
                raise FigureInvalide(f"{quoi} : ({_coord(gx * px)} ; {_coord(gy * py)}) hors du repère")
            if pts and gx <= pts[-1][0]:
                raise FigureInvalide(f"{quoi} : abscisses strictement croissantes (une courbe de fonction)")
            pts.append((gx, gy))
        b = cb.get("bornes", "fermees")
        sens = {"fermees": (True, True), "ouvertes": (False, False)}.get(b) if isinstance(b, str) else None
        if isinstance(b, list) and len(b) == 2 and all(s in ("fermee", "ouverte") for s in b):
            sens = (b[0] == "fermee", b[1] == "fermee")
        if sens is None:
            raise FigureInvalide(f"{quoi} : bornes \"fermees\", \"ouvertes\" ou [\"fermee\", \"ouverte\"]")
        return cls(pts, sens, px, py)

    def definie(self, u) -> bool:
        a, b = self.pts[0][0], self.pts[-1][0]
        return (a < u or (self.fermees[0] and u == a)) and (u < b or (self.fermees[1] and u == b))

    def domaine_texte(self) -> str:
        a, b = _relatif(self.pts[0][0] * self.px), _relatif(self.pts[-1][0] * self.px)
        return f"{'[' if self.fermees[0] else ']'}{a} ; {b}{']' if self.fermees[1] else '['}"

    def exacte(self, u: Fraction):
        """Ordonnee d'un point donne ; None ailleurs (valeur non connue)."""
        for x, y in self.pts:
            if x == u:
                return y
        return None

    def valeur(self, u: Fraction) -> Fraction:
        if not self.definie(u):
            raise FigureInvalide(f"abscisse {_coord(u * self.px)} hors de l'ensemble de définition ({self.domaine_texte()})")
        v = self.exacte(u)
        return v if v is not None else _approche(self.flottant(float(u)))

    def flottant(self, u: float):
        xs, ys, m = self._xs, self._ys, self._m
        if not xs[0] <= u <= xs[-1]:
            return None
        for k in range(len(xs) - 1):
            if u <= xs[k + 1]:
                break
        h = xs[k + 1] - xs[k]
        t = (u - xs[k]) / h
        h00, h10 = 2 * t ** 3 - 3 * t ** 2 + 1, t ** 3 - 2 * t ** 2 + t
        h01, h11 = -2 * t ** 3 + 3 * t ** 2, t ** 3 - t ** 2
        return h00 * ys[k] + h10 * h * m[k] + h01 * ys[k + 1] + h11 * h * m[k + 1]

    def antecedents(self, v: Fraction, bornes: dict) -> list:
        for (xa, ya), (xb, yb) in zip(self.pts, self.pts[1:]):
            if ya == yb == v:
                raise FigureInvalide(f"lecture : y = {_coord(v * self.py)} a une infinité d'antécédents (palier)")
            if min(ya, yb) < v < max(ya, yb):
                raise FigureInvalide(
                    f"lecture : y = {_coord(v * self.py)} est atteint entre ({_coord(xa * self.px)} ; "
                    f"{_coord(ya * self.py)}) et ({_coord(xb * self.px)} ; {_coord(yb * self.py)}), hors des "
                    "points donnés : la valeur lue serait une invention du tracé")
        return [x for x, y in self.pts if y == v and self.definie(x)]

    def poles(self) -> list[float]:
        return []

    def trace(self) -> list[list[tuple[float, float]]]:
        xs = self._xs
        pts = []
        for k in range(len(xs) - 1):
            n = 40
            for i in range(n):
                u = xs[k] + (xs[k + 1] - xs[k]) * i / n
                pts.append((u, self.flottant(u)))
        pts.append((xs[-1], self._ys[-1]))
        return [pts]


def _flottante(fonction):
    """Evaluation flottante (graduations) d'une courbe du repere ; None hors domaine."""
    sorte, f = fonction
    if sorte == "lisse":
        # Une borne ouverte n'appartient pas a la courbe : pas d'intersection la.
        return lambda u: f.flottant(u) if f.definie(u) else None
    if sorte in SORTES_LYCEE:
        return f.flottant
    if sorte == "affine":
        q = float(f(Fraction(0)))
        pe = float(f(Fraction(1))) - q
        return lambda u: pe * u + q
    if sorte == "carre":
        A, B, C = (float(k) for k in _trinome(f))
        return lambda u: (A * u + B) * u + C
    som = [(float(x), float(y)) for x, y in f]

    def g(u):
        for (xa, ya), (xb, yb) in zip(som, som[1:]):
            if xa <= u <= xb:
                return ya + (yb - ya) * (u - xa) / (xb - xa)
        return None
    return g


def _valeur_exacte(fonction, h: Fraction):
    """Ordonnee exacte en h, ou None (hors domaine, ou irrationnelle)."""
    sorte, f = fonction
    if sorte in SORTES_LYCEE:
        return f.exacte(h) if f.definie(h) else None
    try:
        return _valeur(fonction, h)
    except FigureInvalide:
        return None


def _intersections_numeriques(f1, f2, bornes: dict) -> list[Fraction]:
    """Abscisses ou deux courbes se coupent, quand l'une est une courbe du lycee.

    Recherche numerique (changements de signe, puis contacts sans changement
    de signe), puis decision exacte : une racine n'est rendue sur la
    demi-graduation que si les deux courbes y prennent exactement la meme
    valeur en fractions. Sinon elle est rendue hors de la grille, donc refusee
    si elle tombe dans le cadre."""
    e1, e2 = _flottante(f1), _flottante(f2)
    x0, x1 = bornes["xmin"], bornes["xmax"]
    poles = [p for f in (f1, f2) if f[0] in SORTES_LYCEE for p in f[1].poles()]
    n = 3000
    us = [x0 + (x1 - x0) * i / n for i in range(n + 1)]

    def d(u):
        a, b = e1(u), e2(u)
        return None if a is None or b is None else a - b
    ds = [d(u) for u in us]
    definies = [v for v in ds if v is not None]
    if definies and all(abs(v) < 1e-12 for v in definies):
        return []                         # courbes confondues : pas de point isole
    racines = []
    for i in range(n):
        da, db = ds[i], ds[i + 1]
        if da is None or db is None or any(us[i] <= p <= us[i + 1] for p in poles):
            continue
        if da == 0:
            racines.append(us[i])
        elif da * db < 0:
            lo, hi = us[i], us[i + 1]
            for _ in range(80):
                mi = (lo + hi) / 2
                dm = d(mi)
                if dm is None:
                    break
                if (dm < 0) == (da < 0):
                    lo = mi
                else:
                    hi = mi
            racines.append((lo + hi) / 2)
    if ds[n] == 0:
        racines.append(us[n])
    for i in range(1, n):
        a_, b_, c_ = ds[i - 1], ds[i], ds[i + 1]
        if None in (a_, b_, c_) or a_ * c_ <= 0 or abs(b_) > abs(a_) or abs(b_) > abs(c_):
            continue
        lo, hi = us[i - 1], us[i + 1]
        for _ in range(100):
            m1, m2 = lo + (hi - lo) / 3, hi - (hi - lo) / 3
            v1, v2 = d(m1), d(m2)
            if v1 is None or v2 is None:
                break
            if abs(v1) < abs(v2):
                hi = m2
            else:
                lo = m1
        mi = (lo + hi) / 2
        dm = d(mi)
        if dm is not None and abs(dm) < 1e-9:
            racines.append(mi)
    res = set()
    for r in racines:
        h = Fraction(round(2 * r), 2)
        if abs(r - float(h)) < 1e-6:
            v1, v2 = _valeur_exacte(f1, h), _valeur_exacte(f2, h)
            if v1 is not None and v1 == v2:
                res.add(h)
                continue
        res.add(_approche(r))
    return sorted(res)


def _lectures_repere(p: dict, courbes: list[dict], bornes: dict, pas_x: Fraction, pas_y: Fraction):
    """Points lus (en graduations) ; refuse une lecture hors de la demi-graduation."""
    lectures = p.get("lectures", [])
    if not isinstance(lectures, list):
        raise FigureInvalide("lectures : liste attendue")
    par_nom = {cb["nom"]: cb for cb in courbes}
    pts = []
    for le in lectures:
        cb = par_nom.get(str(le.get("courbe", "")))
        if cb is None:
            raise FigureInvalide(f"lecture : courbe « {le.get('courbe')} » inconnue (nommer la courbe)")
        if cb["sorte"] == "verticale":
            raise FigureInvalide(f"lecture sur {cb['nom']} : une droite x = c n'a ni image ni antécédent à lire "
                                 "(lire son point d'intersection avec une autre droite)")
        if ("x" in le) == ("y" in le):
            raise FigureInvalide("lecture : donner x (image) ou y (antécédents), pas les deux")
        if "x" in le:
            gx = _nombre(le["x"], "lectures.x") / pas_x
            if not bornes["xmin"] <= gx <= bornes["xmax"]:
                raise FigureInvalide(f"lecture : x = {_relatif(gx * pas_x)} hors du repère")
            if cb["sorte"] in SORTES_LYCEE and not cb["fonction"][1].definie(gx):
                raise FigureInvalide(f"lecture sur {cb['nom']} : x = {_relatif(gx * pas_x)} hors de l'ensemble "
                                     f"de définition ({cb['fonction'][1].domaine_texte()})")
            if cb["sorte"] == "lisse" and cb["fonction"][1].exacte(gx) is None:
                raise FigureInvalide(f"lecture sur {cb['nom']} : x = {_relatif(gx * pas_x)} n'est l'abscisse d'aucun "
                                     "point donné ; la valeur lue serait une invention du tracé")
            trouves = [(gx, _valeur(cb["fonction"], gx))]
        else:
            gy = _nombre(le["y"], "lectures.y") / pas_y
            # Test sur la sorte de la fonction (et non de la courbe) : une
            # courbe "second_degre" passait sinon dans _morceaux_lineaires.
            if any(a == 0 and b == gy for _, _, a, b in (
                    _morceaux_lineaires(cb["fonction"], bornes) if cb["fonction"][0] in ("affine", "ligne") else [])):
                raise FigureInvalide(f"lecture : y = {_relatif(gy * pas_y)} a une infinité d'antécédents sur cette courbe")
            if cb["sorte"] in SORTES_LYCEE:
                xs = cb["fonction"][1].antecedents(gy, bornes)
            else:
                xs = _intersections(cb["fonction"], ("affine", lambda g, gy=gy: gy), bornes)
            if not xs:
                raise FigureInvalide(f"lecture : y = {_relatif(gy * pas_y)} n'a pas d'antécédent visible")
            trouves = [(gx, gy) for gx in sorted(set(xs))]
        for gx, gy in trouves:
            if (2 * gx).denominator != 1 or (2 * gy).denominator != 1:
                raise FigureInvalide(f"lecture sur {cb['nom']} : ({_coord(gx * pas_x)} ; {_coord(gy * pas_y)}) "
                                     "hors de la demi-graduation, la valeur lue serait fausse")
            if not bornes["ymin"] <= gy <= bornes["ymax"]:
                raise FigureInvalide(f"lecture sur {cb['nom']} : hors du repère")
            pts.append((float(gx), float(gy)))
    return pts


# ---------------------------------------------------------------------------
#  Tableaux de variations et de signes (lycee, L0a)
# ---------------------------------------------------------------------------

# Texte des tableaux : 15 px dans une figure d'au plus LARGEUR_UTILE px, donc
# au moins 14 px a l'ecran d'un telephone de 360 px.
TAB_TAILLE = 15
TAB_X_MAX = 7
FOND_ENTETE = "#f1f5f9"


def _case_tableau(v, quoi: str, permis=("nombre", "infini", "vide", "inconnu")):
    """Une case de tableau : (genre, valeur, texte).

    genre "nombre" (Fraction ; « 3/4 » reste une fraction a l'ecran, « 2,5 »
    un decimal), "infini" (+1 ou -1, ecrit « +∞ », « −∞ »), "vide" (null) ou
    "inconnu" (« ? », case a completer)."""
    brut = v.strip().replace(" ", "").replace(MOINS, "-") if isinstance(v, str) else v
    if v is None:
        g = ("vide", None, "")
    elif brut in ("+∞", "∞", "+inf"):
        g = ("infini", 1, "+∞")
    elif brut in ("-∞", "-inf"):
        g = ("infini", -1, MOINS + "∞")
    elif brut == "?":
        g = ("inconnu", None, "?")
    else:
        x = _nombre(brut, quoi)
        g = ("nombre", x, _relatif(x, "fraction" if isinstance(v, str) and "/" in v else "auto"))
    if g[0] not in permis:
        noms = {"vide": "une case vide (null)", "inconnu": "« ? »", "infini": "l'infini", "nombre": "un nombre"}
        raise FigureInvalide(f"{quoi} : {noms[g[0]]} n'est pas permis ici")
    return g


def _abscisses_tableau(p: dict) -> list:
    """Ligne des x : 2 a 7 valeurs strictement croissantes, −∞ en tete et +∞
    en fin seulement."""
    xs = p.get("x")
    if not isinstance(xs, list) or not 2 <= len(xs) <= TAB_X_MAX:
        raise FigureInvalide(f"x : liste de 2 à {TAB_X_MAX} valeurs")
    lus = []
    for i, v in enumerate(xs):
        g = _case_tableau(v, f"x n° {i + 1}", ("nombre", "infini"))
        if g[0] == "infini" and not ((i == 0 and g[1] == -1) or (i == len(xs) - 1 and g[1] == 1)):
            raise FigureInvalide("x : −∞ ne peut être que la première valeur, et +∞ la dernière")
        lus.append(g)
    for a, b in zip(lus, lus[1:]):
        if a[0] == b[0] == "nombre" and not a[1] < b[1]:
            raise FigureInvalide(f"x : valeurs strictement croissantes ({a[2]} puis {b[2]})")
    return lus


def _indice_x(v, xs: list, quoi: str) -> int:
    """Indice, dans la ligne des x, d'une valeur citee (zero, valeur interdite)."""
    g = _case_tableau(v, quoi, ("nombre",))
    for i, x in enumerate(xs):
        if x[0] == "nombre" and x[1] == g[1]:
            return i
    raise FigureInvalide(f"{quoi} : {g[2]} n'est pas dans la ligne des x")


def _nom_tableau(p: dict, cle: str, defaut: str, maxi: int) -> str:
    t = p.get(cle, defaut)
    if not isinstance(t, str) or not 0 < len(t) <= maxi:
        raise FigureInvalide(f"{cle} : texte de 1 à {maxi} caractères")
    return t


def _grille_tableau(n: int, w0: float, demi: list[float]):
    """Abscisses ecran des colonnes : la figure tient dans LARGEUR_UTILE."""
    pad_g, pad_d = max(18.0, demi[0] + 8), max(18.0, demi[-1] + 8)
    ecart = min(96.0, (LARGEUR_UTILE - 2 - w0 - pad_g - pad_d) / (n - 1))
    pos = [w0 + pad_g + ecart * i for i in range(n)]
    return pos[-1] + pad_d + 1, pos, ecart


def _trop_serre(quoi: str):
    return FigureInvalide(f"tableau trop serré pour {LARGEUR_UTILE} px ({quoi}) : moins de valeurs de x, "
                          "des valeurs plus courtes ou un nom de ligne plus court")


def _cadre_tableau(L: float, H: float, w0: float, lignes_y: list[float]) -> list[str]:
    """Fond de la colonne des noms, bord, separations horizontales."""
    corps = [f'<rect x="1" y="1" width="{w0 - 1:.1f}" height="{H - 2:.1f}" fill="{FOND_ENTETE}"/>',
             f'<rect x="1" y="1" width="{L - 2:.1f}" height="{H - 2:.1f}" fill="none" stroke="{TRAIT}" stroke-width="1.5"/>',
             _ligne(w0, 1, w0, H - 1, epaisseur=1.5)]
    for y, ep in lignes_y:
        corps.append(_ligne(1, y, L - 1, y, epaisseur=ep))
    return corps


def _intervalle_texte(xs: list, k: int) -> str:
    return f"]{xs[k][2]} ; {xs[k + 1][2]}["


def _tableau_variations(p: dict) -> tuple[str, str]:
    """Tableau de variations d'une fonction (lycee).

    params :
      x            2 a 7 valeurs strictement croissantes : nombres (2, "−3/2",
                   "2,5"), "-∞" en premier, "+∞" en dernier
      fleches      une par intervalle : "monte" ou "descend"
      f            une case par valeur de x : nombre, "-∞", "+∞", null (rien
                   d'ecrit, par exemple en ±∞ en 2nde) ou "?" (a completer) ;
                   a une valeur interdite, une paire [a gauche, a droite]
                   (null : rien des deux cotes ; defaut : toutes vides)
      interdites   valeurs de x ou f n'est pas definie : double barre
      nom_x, nom_f titres des lignes (defaut « x » et « f(x) »)
      distracteur  true : tableau faux voulu (proposition d'un QCM) ; seuls les
                   controles de forme restent

    Placement calcule (jamais donne) : une valeur qui termine une montee ou
    commence une descente est en haut, l'inverse en bas, une valeur entre deux
    fleches de meme sens au milieu. Refus : nombre de cases incoherent, x non
    croissants, fleche qui monte vers une valeur plus petite (ou descend vers
    une plus grande), fleche qui part de +∞ en montant, valeur infinie a une
    valeur de x finie et non interdite.
    """
    xs = _abscisses_tableau(p)
    n = len(xs)
    distracteur = p.get("distracteur", False)
    if not isinstance(distracteur, bool):
        raise FigureInvalide("distracteur : true ou false")
    fl = p.get("fleches")
    if not isinstance(fl, list) or len(fl) != n - 1:
        raise FigureInvalide(f"fleches : une flèche par intervalle, soit {n - 1} pour {n} valeurs de x")
    for k, s in enumerate(fl):
        if s not in ("monte", "descend"):
            raise FigureInvalide(f"flèche n° {k + 1} : \"monte\" ou \"descend\"")
    interdites = p.get("interdites", [])
    if not isinstance(interdites, list):
        raise FigureInvalide("interdites : liste de valeurs de x")
    I = {_indice_x(v, xs, "valeur interdite") for v in interdites}
    brutes = p.get("f", [None] * n)
    if not isinstance(brutes, list) or len(brutes) != n:
        raise FigureInvalide(f"f : une case par valeur de x, soit {n}")
    # cases[i] = (gauche, droite) ; une seule case hors des valeurs interdites.
    cases = []
    for i, v in enumerate(brutes):
        quoi = f"f en x = {xs[i][2]}"
        if i in I:
            if isinstance(v, list):
                if len(v) != 2:
                    raise FigureInvalide(f"{quoi} : valeur interdite, paire [à gauche, à droite]")
                g, d = (_case_tableau(w, quoi) for w in v)
            elif i in (0, n - 1) or v is None:
                g = d = _case_tableau(v, quoi)
            else:
                raise FigureInvalide(f"{quoi} : valeur interdite, paire [à gauche, à droite]")
            if i == 0:
                g = ("vide", None, "")
            if i == n - 1:
                d = ("vide", None, "")
            cases.append((g, d))
        else:
            if isinstance(v, list):
                raise FigureInvalide(f"{quoi} : une paire [gauche, droite] seulement à une valeur interdite")
            g = _case_tableau(v, quoi)
            if g[0] == "infini" and xs[i][0] != "infini":
                raise FigureInvalide(f"{quoi} : valeur infinie seulement en −∞, en +∞ ou à une valeur interdite")
            cases.append((g, g))
    if not distracteur:
        for k, sens in enumerate(fl):
            a, b = cases[k][1], cases[k + 1][0]
            entre = f"entre x = {xs[k][2]} et x = {xs[k + 1][2]}"
            if sens == "monte":
                if (a[0] == "infini" and a[1] > 0) or (b[0] == "infini" and b[1] < 0):
                    raise FigureInvalide(f"flèche montante {entre} : de {a[2]} à {b[2]}, impossible")
                if a[0] == b[0] == "nombre" and not a[1] < b[1]:
                    raise FigureInvalide(f"flèche montante {entre} : f irait de {a[2]} à {b[2]}")
            else:
                if (a[0] == "infini" and a[1] < 0) or (b[0] == "infini" and b[1] > 0):
                    raise FigureInvalide(f"flèche descendante {entre} : de {a[2]} à {b[2]}, impossible")
                if a[0] == b[0] == "nombre" and not a[1] > b[1]:
                    raise FigureInvalide(f"flèche descendante {entre} : f irait de {a[2]} à {b[2]}")

    # Niveaux : 0 en haut, 1 au milieu, 2 en bas.
    def niveau_fin(sens):           # valeur ou finit une fleche
        return 0 if sens == "monte" else 2

    def niveau_debut(sens):         # valeur d'ou part une fleche
        return 2 if sens == "monte" else 0
    niveaux = []
    for i in range(n):
        avant, apres = (fl[i - 1] if i > 0 else None), (fl[i] if i < n - 1 else None)
        if i in I:
            niveaux.append((niveau_fin(avant) if avant else 1, niveau_debut(apres) if apres else 1))
        elif avant and apres:
            nv = 1 if avant == apres else niveau_fin(avant)
            niveaux.append((nv, nv))
        else:
            nv = niveau_fin(avant) if avant else niveau_debut(apres)
            niveaux.append((nv, nv))

    T = TAB_TAILLE
    lt = _largeur_texte
    nom_x, nom_f = _nom_tableau(p, "nom_x", "x", 6), _nom_tableau(p, "nom_f", "f(x)", 10)
    w0 = max(46.0, max(lt(nom_x, T), lt(nom_f, T)) + 18)

    # Encombrement de chaque colonne a gauche et a droite de son axe.
    def ext(i):
        g, d = cases[i]
        if i in I:
            return (lt(g[2], T) + 6 if g[2] else 4), (lt(d[2], T) + 6 if d[2] else 4)
        h = lt(g[2], T) / 2 if g[2] else 2
        return h, h
    demi = [max(lt(xs[i][2], T) / 2, *ext(i)) for i in range(n)]
    L, pos, ecart = _grille_tableau(n, w0, demi)
    for i in range(n - 1):
        if lt(xs[i][2], T) / 2 + lt(xs[i + 1][2], T) / 2 + 8 > ecart:
            raise _trop_serre(f"{xs[i][2]} et {xs[i + 1][2]} se touchent")
        if pos[i + 1] - ext(i + 1)[0] - (pos[i] + ext(i)[1]) - 10 < 16:
            raise _trop_serre(f"flèche trop courte entre x = {xs[i][2]} et x = {xs[i + 1][2]}")

    hx, hf = 36, 104
    yf = 1 + hx
    H = yf + hf + 1
    base = (yf + 24, yf + hf / 2 + 5, yf + hf - 12)       # lignes de base des trois niveaux
    accroche = (yf + 28, yf + hf / 2, yf + hf - 30)       # ou une fleche touche une valeur
    corps = _cadre_tableau(L, H, w0, [(yf, 1.5)])
    corps.append(_texte(w0 / 2, 1 + hx / 2 + 5, nom_x, T))
    corps.append(_texte(w0 / 2, yf + hf / 2 + 5, nom_f, T))
    for i, x in enumerate(xs):
        corps.append(_texte(pos[i], 1 + hx / 2 + 5, x[2], T))
    for i in range(n):
        g, d = cases[i]
        if i in I:
            corps.append(_ligne(pos[i] - 2, yf, pos[i] - 2, H - 1, epaisseur=1.4))
            corps.append(_ligne(pos[i] + 2, yf, pos[i] + 2, H - 1, epaisseur=1.4))
            if g[2]:
                corps.append(_texte(pos[i] - 6, base[niveaux[i][0]], g[2], T, ancre="end"))
            if d[2]:
                corps.append(_texte(pos[i] + 6, base[niveaux[i][1]], d[2], T, ancre="start"))
        elif g[2]:
            corps.append(_texte(pos[i], base[niveaux[i][0]], g[2], T))
    for k in range(n - 1):
        x1, y1 = pos[k] + ext(k)[1] + 5, accroche[niveaux[k][1]]
        x2, y2 = pos[k + 1] - ext(k + 1)[0] - 5, accroche[niveaux[k + 1][0]]
        lg = math.hypot(x2 - x1, y2 - y1)
        ux, uy = (x2 - x1) / lg, (y2 - y1) / lg
        corps.append(_ligne(x1, y1, x2 - 6 * ux, y2 - 6 * uy, couleur=ACCENT, epaisseur=1.8))
        bx, by = x2 - 10 * ux, y2 - 10 * uy
        corps.append(f'<path d="M{x2:.1f},{y2:.1f} L{bx - 4.5 * uy:.1f},{by + 4.5 * ux:.1f} '
                     f'L{bx + 4.5 * uy:.1f},{by - 4.5 * ux:.1f} z" fill="{ACCENT}"/>')

    morceaux = []
    for k, sens in enumerate(fl):
        a, b = cases[k][1], cases[k + 1][0]
        t = f"de {xs[k][2]} à {xs[k + 1][2]}, {nom_f} {'croissante' if sens == 'monte' else 'décroissante'}"
        if a[2] or b[2]:
            t += f" de {a[2] or 'sans valeur'} à {b[2] or 'sans valeur'}"
        morceaux.append(t)
    alt = "Tableau de variations : " + " ; ".join(morceaux)
    if I:
        alt += " ; double barre en " + ", ".join(xs[i][2] for i in sorted(I))
    return _svg(round(L), round(H), corps, alt), alt


def _affine_du_nom(nom: str, var: str):
    """(a, b) si le nom s'ecrit comme une expression affine en var (« 2x − 4 »,
    « 3 − x », « (x + 1) », « −x/2 » non), sinon None : le facteur n'est alors
    pas controle par son expression."""
    t = "".join(nom.split()).replace(MOINS, "-").replace(chr(0x202F), "")
    while t.startswith("(") and t.endswith(")") and "(" not in t[1:-1] and ")" not in t[1:-1]:
        t = t[1:-1]
    if not t or any(ch not in "0123456789.,/+-" + var for ch in t):
        return None
    motif = re.compile("([+-]?)([0-9]+(?:[.,][0-9]+)?(?:/[0-9]+)?)?(" + re.escape(var) + ")?")
    a = b = Fraction(0)
    i = 0
    while i < len(t):
        m = motif.match(t, i)
        signe, nb, v = m.groups()
        if m.end() == i or (not nb and not v) or (i > 0 and not signe):
            return None
        try:
            k = Fraction(nb.replace(",", ".")) if nb else Fraction(1)
        except (ValueError, ZeroDivisionError):
            return None
        if signe == "-":
            k = -k
        if v:
            a += k
        else:
            b += k
        i = m.end()
    if a == 0 and b == 0:
        return None
    return a, b


def _point_dans(xs: list, k: int) -> Fraction:
    """Un nombre de l'intervalle ouvert numero k de la ligne des x."""
    g, d = xs[k], xs[k + 1]
    if g[0] == "infini" and d[0] == "infini":
        return Fraction(0)
    if g[0] == "infini":
        return d[1] - 1
    if d[0] == "infini":
        return g[1] + 1
    return (g[1] + d[1]) / 2


def _ligne_signes(brut, xs: list, quoi: str, var: str, resultat: bool, distracteur: bool) -> dict:
    """Une ligne du tableau de signes, lue et controlee."""
    n = len(xs)
    if not isinstance(brut, dict):
        raise FigureInvalide(f"{quoi} : objet attendu")
    nom = brut.get("nom")
    if not isinstance(nom, str) or not 0 < len(nom) <= 24:
        raise FigureInvalide(f"{quoi} : nom de 1 à 24 caractères")
    quoi = f"{quoi} « {nom} »"
    signes = brut.get("signes")
    if signes is not None:
        if not isinstance(signes, list) or len(signes) != n - 1:
            raise FigureInvalide(f"{quoi} : un signe par intervalle, soit {n - 1}")
        lus = []
        for s in signes:
            s = s.replace(MOINS, "-") if isinstance(s, str) else s
            if s not in ("+", "-", "?", ""):
                raise FigureInvalide(f"{quoi} : signe \"+\", \"-\", \"?\" ou \"\" (case vide)")
            lus.append(s)
        signes = lus
    zeros = brut.get("zeros")
    if zeros is not None:
        if not isinstance(zeros, list):
            raise FigureInvalide(f"{quoi} : zeros, liste de valeurs de x")
        zeros = {_indice_x(v, xs, f"{quoi}, zéro") for v in zeros}
    interdites = brut.get("interdites")
    if interdites is not None and not resultat:
        raise FigureInvalide(f"{quoi} : les valeurs interdites (double barre) vont dans la ligne du résultat")
    if interdites is not None:
        if not isinstance(interdites, list):
            raise FigureInvalide(f"{quoi} : interdites, liste de valeurs de x")
        interdites = {_indice_x(v, xs, f"{quoi}, valeur interdite") for v in interdites}
    denom = brut.get("denominateur", False)
    if not isinstance(denom, bool) or (denom and resultat):
        raise FigureInvalide(f"{quoi} : denominateur, true ou false, pour un facteur seulement")

    aff = None if resultat else _affine_du_nom(nom, var)
    if aff is not None:
        a, b = aff
        attendus_z = set()
        if a != 0:
            z = -b / a
            avant = xs[0][0] == "infini" or xs[0][1] <= z
            apres = xs[-1][0] == "infini" or z <= xs[-1][1]
            if avant and apres:
                trouve = [i for i, x in enumerate(xs) if x[0] == "nombre" and x[1] == z]
                if not trouve:
                    raise FigureInvalide(f"{quoi} s'annule en x = {_relatif(z, 'fraction')}, "
                                         "valeur absente de la ligne des x")
                attendus_z = {trouve[0]}
        attendus_s = []
        for k in range(n - 1):
            m = _point_dans(xs, k)
            attendus_s.append("+" if a * m + b > 0 else "-")
        if signes is None:
            signes = attendus_s
        elif not distracteur:
            for k, (s, e) in enumerate(zip(signes, attendus_s)):
                if s in ("+", "-") and s != e:
                    raise FigureInvalide(f"{quoi} : signe {e.replace('-', MOINS)} attendu sur "
                                         f"{_intervalle_texte(xs, k)} (lu {s.replace('-', MOINS)})")
        if zeros is None:
            zeros = attendus_z
        elif not distracteur and zeros != attendus_z:
            raise FigureInvalide(f"{quoi} : s'annule en " + (", ".join(xs[i][2] for i in sorted(attendus_z)) or "aucune valeur du tableau")
                                 + " et pas en " + (", ".join(xs[i][2] for i in sorted(zeros)) or "aucune valeur"))
    if signes is None and not resultat:
        raise FigureInvalide(f"{quoi} : signes manquants (calculés seulement pour un facteur affine "
                             "écrit comme « 2x − 4 » ou « 3 − x »)")
    return {"nom": nom, "signes": signes, "zeros": zeros, "interdites": interdites, "denominateur": denom}


def _tableau_signes(p: dict) -> tuple[str, str]:
    """Tableau de signes d'un produit ou d'un quotient (lycee).

    params :
      x            2 a 7 valeurs strictement croissantes (comme tableau_variations)
      facteurs     1 a 4 lignes {"nom": "x + 2", "signes": ["-", "+"],
                   "zeros": [-2], "denominateur": false} ; un facteur affine
                   ecrit en x (« 2x − 4 », « 3 − x ») est controle sur son
                   expression, et ses signes et son zero se calculent s'ils
                   manquent ; un autre facteur (« x² + 1 ») doit tout donner
      resultat     ligne du produit ou du quotient {"nom": "f(x)", "signes":
                   [...], "zeros": [...], "interdites": [...]} (facultative) ;
                   ce qui manque se calcule a partir des facteurs
      nom_x        titre de la ligne des x (defaut « x »)
      distracteur  true : tableau faux voulu (proposition d'un QCM) ; seuls les
                   controles de forme restent

    Signes : "+", "-" (ecrit −), "?" (a completer) ou "" (case vide).
    Refus : nombre de signes incoherent, x non croissants, zero hors de la
    ligne des x, facteur affine dont le signe ou le zero est faux, signe qui
    change sans zero, valeur de x ou rien ne s'annule, ligne du resultat qui
    n'est pas le produit des signes, 0 du resultat sans facteur nul, double
    barre absente la ou un denominateur s'annule (ou mise ailleurs).
    """
    xs = _abscisses_tableau(p)
    n = len(xs)
    distracteur = p.get("distracteur", False)
    if not isinstance(distracteur, bool):
        raise FigureInvalide("distracteur : true ou false")
    nom_x = _nom_tableau(p, "nom_x", "x", 6)
    fb = p.get("facteurs")
    if not isinstance(fb, list) or not 1 <= len(fb) <= 4:
        raise FigureInvalide("facteurs : 1 à 4 lignes")
    facteurs = [_ligne_signes(b, xs, f"facteur {k + 1}", nom_x, False, distracteur) for k, b in enumerate(fb)]
    for f in facteurs:
        if f["zeros"] is None:
            f["zeros"] = set()
    res = None
    if p.get("resultat") is not None:
        res = _ligne_signes(p["resultat"], xs, "résultat", nom_x, True, distracteur)
        nul = {i for f in facteurs if not f["denominateur"] for i in f["zeros"]}
        barre = {i for f in facteurs if f["denominateur"] for i in f["zeros"]}
        attendus_s = []
        for k in range(n - 1):
            ss = [f["signes"][k] for f in facteurs]
            attendus_s.append(None if any(s not in ("+", "-") for s in ss)
                              else ("-" if sum(s == "-" for s in ss) % 2 else "+"))
        if res["signes"] is None:
            if None in attendus_s:
                raise FigureInvalide("résultat : signes à donner (un facteur a une case « ? » ou vide)")
            res["signes"] = attendus_s
        if res["interdites"] is None:
            res["interdites"] = barre
        if res["zeros"] is None:
            res["zeros"] = nul - barre
        if not distracteur:
            for k, (s, e) in enumerate(zip(res["signes"], attendus_s)):
                if s in ("+", "-") and e is not None and s != e:
                    raise FigureInvalide(f"résultat : sur {_intervalle_texte(xs, k)}, le produit des signes donne "
                                         f"{e.replace('-', MOINS)} (lu {s.replace('-', MOINS)})")
            for i in range(n):
                nomme = ", ".join(f"« {f['nom']} »" for f in facteurs if i in f["zeros"])
                if i in barre and i not in res["interdites"]:
                    raise FigureInvalide(f"résultat : double barre attendue en x = {xs[i][2]} "
                                         f"(le dénominateur {nomme} s'y annule)")
                if i in res["interdites"] and i not in barre:
                    raise FigureInvalide(f"résultat : double barre en x = {xs[i][2]}, où aucun dénominateur ne s'annule")
                if i in nul - barre and i not in res["zeros"]:
                    raise FigureInvalide(f"résultat : 0 attendu en x = {xs[i][2]} ({nomme} s'y annule)")
                if i in res["zeros"] and i not in nul - barre:
                    raise FigureInvalide(f"résultat : 0 en x = {xs[i][2]}" + (
                        ", où le dénominateur s'annule : double barre" if i in barre else ", où aucun facteur ne s'annule"))
        if res["zeros"] & res["interdites"]:
            raise FigureInvalide("résultat : une valeur à la fois 0 et double barre")
    elif any(f["denominateur"] for f in facteurs):
        raise FigureInvalide("facteur au dénominateur : la ligne du résultat (quotient) est à donner")
    lignes = facteurs + ([res] if res else [])
    for ln in lignes:
        ln["zeros"] = ln["zeros"] or set()
        ln["interdites"] = ln["interdites"] or set()
        if not distracteur:
            for k in range(n - 2):
                a, b = ln["signes"][k], ln["signes"][k + 1]
                if a in ("+", "-") and b in ("+", "-") and a != b and k + 1 not in ln["zeros"] | ln["interdites"]:
                    raise FigureInvalide(f"« {ln['nom']} » change de signe en x = {xs[k + 1][2]} sans s'y annuler")
    for i in range(1, n - 1):
        if not any(i in ln["zeros"] or i in ln["interdites"] for ln in lignes):
            raise FigureInvalide(f"x = {xs[i][2]} : aucune ligne ne s'y annule, valeur inutile dans le tableau")

    T = TAB_TAILLE
    lt = _largeur_texte
    w0 = max(46.0, max(lt(t, T) for t in [nom_x] + [ln["nom"] for ln in lignes]) + 18)
    if w0 > 170:
        raise _trop_serre("nom de ligne trop long, 14 caractères environ au plus")
    demi = [lt(x[2], T) / 2 for x in xs]
    L, pos, ecart = _grille_tableau(n, w0, demi)
    for i in range(n - 1):
        if demi[i] + demi[i + 1] + 8 > ecart or ecart < 34:
            raise _trop_serre(f"{xs[i][2]} et {xs[i + 1][2]}")
    hx, hl = 36, 36
    H = 1 + hx + hl * len(lignes) + 1
    separations = [(1 + hx, 1.5)] + [(1 + hx + hl * r, 2.4 if res and r == len(lignes) - 1 else 1)
                                     for r in range(1, len(lignes))]
    corps = _cadre_tableau(L, H, w0, separations)
    corps.append(_texte(w0 / 2, 1 + hx / 2 + 5, nom_x, T))
    for i, x in enumerate(xs):
        corps.append(_texte(pos[i], 1 + hx / 2 + 5, x[2], T))
    for r, ln in enumerate(lignes):
        haut = 1 + hx + hl * r
        bas = haut + hl
        corps.append(_texte(w0 / 2, haut + hl / 2 + 5, ln["nom"], T))
        for i in range(n):
            if i in ln["interdites"]:
                corps.append(_ligne(pos[i] - 2, haut, pos[i] - 2, bas, epaisseur=1.4))
                corps.append(_ligne(pos[i] + 2, haut, pos[i] + 2, bas, epaisseur=1.4))
            elif 0 < i < n - 1:
                corps.append(_ligne(pos[i], haut, pos[i], bas, couleur=DOUX, epaisseur=1))
            if i in ln["zeros"]:
                corps.append(_texte_detoure(pos[i], haut + hl / 2 + 5, "0", T, gras=True))
        for k, s in enumerate(ln["signes"]):
            if s:
                corps.append(_texte((pos[k] + pos[k + 1]) / 2, haut + hl / 2 + 6,
                                    MOINS if s == "-" else s, T + 2, gras=True))

    morceaux = []
    for ln in lignes:
        def repere_en(i):
            if i in ln["zeros"]:
                return [f"0 en {xs[i][2]}"]
            if i in ln["interdites"]:
                return [f"double barre en {xs[i][2]}"]
            return []
        seq = repere_en(0)
        for k in range(n - 1):
            seq.append({"+": "+", "-": MOINS, "?": "?", "": "vide"}[ln["signes"][k]])
            seq += repere_en(k + 1)
        morceaux.append(f"{ln['nom']} : " + ", ".join(seq))
    alt = f"Tableau de signes, {nom_x} de {xs[0][2]} à {xs[-1][2]} ; " + " ; ".join(morceaux)
    return _svg(round(L), round(H), corps, alt), alt


# ---------------------------------------------------------------------------
#  Statistiques et probabilites (etape 10)
# ---------------------------------------------------------------------------

def _largeur_texte(t: str, taille: int) -> float:
    """Largeur approchee d'un texte, la meme estimation que _placer."""
    return 7.2 * len(t) * taille / 13


def _se_touchent(a: tuple, b: tuple) -> bool:
    return not (a[2] < b[0] or b[2] < a[0] or a[3] < b[1] or b[3] < a[1])


def _diagramme_barres(p: dict) -> tuple[str, str]:
    """Diagramme en barres (ou en batons) d'une serie : une barre par modalite.

    params :
      barres        2 a 10 (12 en batons) : {"nom": "Lundi", "valeur": 12, "cherche": false,
                    "masquee": false} ; valeur positive ou nulle, multiple de la
                    demi-graduation ; "cherche" : valeur demandee, jamais ecrite
                    sur la figure ; "masquee" : barre absente, un « ? » a sa
                    place (diagramme a completer)
      pas           valeur d'une graduation de l'axe vertical (defaut 1)
      max           haut de l'axe, multiple du pas (defaut : le premier multiple
                    du pas qui atteint la plus haute barre) ; au plus 12
                    graduations
      etiquettes    "toutes" (defaut) ou "une_sur_deux"
      valeurs       true : la valeur est ecrite au-dessus de chaque barre non
                    cherchee (quand la lecture n'est pas l'objet de l'exercice)
      batons        true : barres fines (diagramme en batons d'une serie de
                    nombres)
      nom_x, nom_y  titres des axes (« jour », « nombre d'élèves »)
      trompeur      {"depart": 180} : l'axe vertical part de cette valeur
                    (multiple du pas, au plus la plus petite barre), pour un
                    exercice de presentation trompeuse (K043) seulement

    Sans "trompeur", l'axe vertical part de 0 : un axe tronque fausse la
    comparaison des hauteurs. Refus : valeur hors de la demi-graduation (elle ne se lirait
    qu'a peu pres) ; nom plus large que la place de sa barre.
    """
    barres = p.get("barres")
    plafond = 12 if p.get("batons") else 10
    if not isinstance(barres, list) or not 2 <= len(barres) <= plafond:
        raise FigureInvalide(f"barres : liste de 2 a {plafond} barres")
    pas = _nombre(p.get("pas", 1), "pas")
    if pas <= 0:
        raise FigureInvalide("pas : strictement positif")
    lues = []
    for i, b in enumerate(barres):
        if not isinstance(b, dict):
            raise FigureInvalide(f"barre {i + 1} : objet attendu")
        nom = b.get("nom")
        if not isinstance(nom, str) or not nom.strip():
            raise FigureInvalide(f"barre {i + 1} : nom attendu")
        v = _nombre(b.get("valeur"), f"barre « {nom} », valeur")
        if v < 0:
            raise FigureInvalide(f"barre « {nom} » : valeur positive ou nulle")
        if (v / (pas / 2)).denominator != 1:
            raise FigureInvalide(f"barre « {nom} » : {_texte_nombre(v)} n'est pas sur la demi-graduation "
                                 f"(pas {_texte_nombre(pas)}) ; la lecture serait approchee")
        lues.append((nom.strip(), v, bool(b.get("cherche")), bool(b.get("masquee"))))
    plus_haute = max(v for _, v, _, _ in lues)
    depart = Fraction(0)
    if "trompeur" in p:
        t = p["trompeur"]
        if not isinstance(t, dict) or "depart" not in t:
            raise FigureInvalide("trompeur : {\"depart\": valeur de bas de l'axe}")
        depart = _nombre(t["depart"], "trompeur, depart")
        if depart <= 0 or (depart / pas).denominator != 1 or depart > min(v for _, v, _, _ in lues):
            raise FigureInvalide("trompeur : depart positif, multiple du pas, au plus la plus petite barre")
    if "max" in p:
        haut = _nombre(p["max"], "max")
        if (haut / pas).denominator != 1 or haut < plus_haute:
            raise FigureInvalide("max : multiple du pas, au moins la plus haute barre")
    else:
        haut = max(depart + pas, -(-plus_haute // pas) * pas)
    k = int((haut - depart) / pas)
    if k > 12:
        raise FigureInvalide(f"axe vertical : {k} graduations, 12 au plus ; augmenter le pas")
    etiq = p.get("etiquettes", "toutes")
    if etiq not in ("toutes", "une_sur_deux"):
        raise FigureInvalide("etiquettes : \"toutes\" ou \"une_sur_deux\"")
    nom_x, nom_y = p.get("nom_x"), p.get("nom_y")
    for cle, t in (("nom_x", nom_x), ("nom_y", nom_y)):
        if t is not None and (not isinstance(t, str) or not 0 < len(t) <= 34):
            raise FigureInvalide(f"{cle} : texte de 34 caracteres au plus")

    L, Hp, taille = 360.0, 200.0, 12
    textes_y = [_texte_nombre(depart + pas * j) for j in range(k + 1)]
    g = 14 + max(_largeur_texte(t, taille) for t in textes_y) + 6
    haut_marge = 34 if nom_y else 18
    Wp = L - g - 14
    fente = Wp / len(lues)
    largeur_barre = 8.0 if p.get("batons") else min(0.6 * fente, 48)
    y0 = haut_marge + Hp

    def Y(v: Fraction) -> float:
        return y0 - float((v - depart) / (haut - depart)) * Hp

    corps: list[str] = []
    for j in range(k + 1):
        y = Y(depart + pas * j)
        corps.append(_ligne(g, y, g + Wp, y, couleur="#e2e8f0", epaisseur=1))
        if etiq == "toutes" or j % 2 == 0:
            corps.append(_ligne(g - 4, y, g, y))
            corps.append(_texte(g - 7, y + 4, textes_y[j], taille, ancre="end"))
    valeurs = bool(p.get("valeurs"))
    for i, (nom, v, cherche, masquee) in enumerate(lues):
        cx = g + fente * (i + 0.5)
        if _largeur_texte(nom, taille) > fente - 4:
            raise FigureInvalide(f"barre « {nom} » : nom trop long pour la largeur de sa barre "
                                 f"({len(nom)} caracteres) ; l'abreger")
        corps.append(_texte(cx, y0 + 17, nom, taille))
        if masquee:
            corps.append(_texte(cx, y0 - 10, "?", 16, couleur=ACCENT, gras=True))
            continue
        yt = Y(v)
        if v > depart:
            corps.append(f'<rect x="{cx - largeur_barre / 2:.1f}" y="{yt:.1f}" width="{largeur_barre:.1f}" '
                         f'height="{y0 - yt:.1f}" fill="{REMPLI_FORT if not p.get("batons") else ACCENT}" '
                         f'stroke="{TRAIT}" stroke-width="{1.2 if not p.get("batons") else 0}"/>')
        if valeurs and not cherche:
            corps.append(_texte_detoure(cx, yt - 5, _texte_nombre(v), taille))
    corps.append(_ligne(g, haut_marge - 6, g, y0, epaisseur=1.6))
    corps.append(_ligne(g, y0, g + Wp, y0, epaisseur=1.6))
    H = y0 + 26
    if nom_y:
        corps.append(_texte(g - 4, 14, nom_y, taille, ancre="start", gras=True))
    if nom_x:
        corps.append(_texte(g + Wp, H + 8, nom_x, taille, ancre="end", gras=True))
        H += 14
    alt = (f"Diagramme en {'bâtons' if p.get('batons') else 'barres'}"
           + (f" : {nom_y}" if nom_y else "") + (f" selon {nom_x}" if nom_x else "")
           + f" ({', '.join(n for n, _, _, _ in lues)})")
    return _svg(L, H + 6, corps, alt), alt


def _histogramme(p: dict) -> tuple[str, str]:
    """Histogramme d'une serie groupee en classes de meme amplitude (2nde, K049,
    etape 14) : rectangles contigus, axe des abscisses gradue aux bornes des
    classes (jamais au centre), axe des effectifs depuis 0.

    params :
      bornes        k + 1 nombres croissants regulierement espaces (3 a 8 classes) :
                    [20, 30, 40, 50] donne les classes [20 ; 30[, [30 ; 40[, [40 ; 50[
      classes       k objets {"effectif": 12, "cherche": false, "masquee": false} ;
                    effectif positif ou nul, sur la demi-graduation ; "cherche" :
                    effectif demande, jamais ecrit ; "masquee" : rectangle absent,
                    un « ? » a sa place
      pas, max      graduation et haut de l'axe vertical (comme diagramme_barres)
      valeurs       true : effectif ecrit au-dessus de chaque classe non cherchee
      nom_x, nom_y  titres des axes (« durée (min) », « effectif »)

    Le texte alternatif ne donne que les classes, jamais un effectif : la
    lecture est souvent l'objet de l'exercice. Refus : classes d'amplitudes
    differentes (l'aire et la hauteur ne diraient plus la meme chose), effectif
    hors de la demi-graduation, borne trop large pour sa place.
    """
    bornes = p.get("bornes")
    classes = p.get("classes")
    if not isinstance(bornes, list) or not 4 <= len(bornes) <= 9:
        raise FigureInvalide("bornes : liste de 4 a 9 nombres (3 a 8 classes)")
    bs = [_nombre(b, f"borne {i + 1}") for i, b in enumerate(bornes)]
    amplitude = bs[1] - bs[0]
    if amplitude <= 0 or any(bs[i + 1] - bs[i] != amplitude for i in range(len(bs) - 1)):
        raise FigureInvalide("bornes : croissantes et regulierement espacees (classes de meme amplitude)")
    if not isinstance(classes, list) or len(classes) != len(bs) - 1:
        raise FigureInvalide(f"classes : {len(bs) - 1} objets attendus, un par classe")
    pas = _nombre(p.get("pas", 1), "pas")
    if pas <= 0:
        raise FigureInvalide("pas : strictement positif")
    lues = []
    for i, c in enumerate(classes):
        if not isinstance(c, dict):
            raise FigureInvalide(f"classe {i + 1} : objet attendu")
        v = _nombre(c.get("effectif"), f"classe {i + 1}, effectif")
        if v < 0:
            raise FigureInvalide(f"classe {i + 1} : effectif positif ou nul")
        if (v / (pas / 2)).denominator != 1:
            raise FigureInvalide(f"classe {i + 1} : {_texte_nombre(v)} n'est pas sur la demi-graduation "
                                 f"(pas {_texte_nombre(pas)}) ; la lecture serait approchee")
        lues.append((v, bool(c.get("cherche")), bool(c.get("masquee"))))
    plus_haute = max(v for v, _, _ in lues)
    if "max" in p:
        haut = _nombre(p["max"], "max")
        if (haut / pas).denominator != 1 or haut < plus_haute:
            raise FigureInvalide("max : multiple du pas, au moins la plus haute classe")
    else:
        haut = max(pas, -(-plus_haute // pas) * pas)
    k = int(haut / pas)
    if k > 12:
        raise FigureInvalide(f"axe vertical : {k} graduations, 12 au plus ; augmenter le pas")
    nom_x, nom_y = p.get("nom_x"), p.get("nom_y")
    for cle, t in (("nom_x", nom_x), ("nom_y", nom_y)):
        if t is not None and (not isinstance(t, str) or not 0 < len(t) <= 34):
            raise FigureInvalide(f"{cle} : texte de 34 caracteres au plus")

    L, Hp, taille = 360.0, 200.0, 12
    textes_y = [_texte_nombre(pas * j) for j in range(k + 1)]
    g = 14 + max(_largeur_texte(t, taille) for t in textes_y) + 6
    haut_marge = 34 if nom_y else 18
    Wp = L - g - 22
    n = len(lues)
    fente = Wp / n
    y0 = haut_marge + Hp

    def Y(v: Fraction) -> float:
        return y0 - float(v / haut) * Hp

    corps: list[str] = []
    for j in range(k + 1):
        y = Y(pas * j)
        corps.append(_ligne(g, y, g + Wp, y, couleur="#e2e8f0", epaisseur=1))
        corps.append(_ligne(g - 4, y, g, y))
        corps.append(_texte(g - 7, y + 4, textes_y[j], taille, ancre="end"))
    valeurs = bool(p.get("valeurs"))
    for i, (v, cherche, masquee) in enumerate(lues):
        x = g + fente * i
        if masquee:
            corps.append(_texte(x + fente / 2, y0 - 10, "?", 16, couleur=ACCENT, gras=True))
            continue
        yt = Y(v)
        if v > 0:
            corps.append(f'<rect x="{x:.1f}" y="{yt:.1f}" width="{fente:.1f}" height="{y0 - yt:.1f}" '
                         f'fill="{REMPLI_FORT}" stroke="{TRAIT}" stroke-width="1.2"/>')
        if valeurs and not cherche:
            corps.append(_texte_detoure(x + fente / 2, yt - 5, _texte_nombre(v), taille))
    # Bornes sous l'axe, aux limites des classes : un histogramme se lit par
    # ses bornes, jamais par un centre de classe ecrit sous le rectangle.
    for i, b in enumerate(bs):
        x = g + fente * i
        t = _texte_nombre(b)
        if _largeur_texte(t, taille) > fente - 2:
            raise FigureInvalide(f"borne {t} : trop large pour la place d'une classe ; moins de classes")
        corps.append(_ligne(x, y0, x, y0 + 4))
        corps.append(_texte(x, y0 + 17, t, taille))
    corps.append(_ligne(g, haut_marge - 6, g, y0, epaisseur=1.6))
    corps.append(_ligne(g, y0, g + Wp + 8, y0, epaisseur=1.6))
    H = y0 + 26
    if nom_y:
        corps.append(_texte(g - 4, 14, nom_y, taille, ancre="start", gras=True))
    if nom_x:
        corps.append(_texte(g + Wp + 8, H + 8, nom_x, taille, ancre="end", gras=True))
        H += 14
    alt = (f"Histogramme" + (f" : {nom_y}" if nom_y else "") + (f" selon {nom_x}" if nom_x else "")
           + f", {n} classes de même amplitude, de {_texte_nombre(bs[0])} à {_texte_nombre(bs[-1])}")
    return _svg(L, H + 6, corps, alt), alt


PARTS_SIMPLES = (2, 3, 4, 6, 8)


def _diagramme_circulaire(p: dict) -> tuple[str, str]:
    """Diagramme circulaire : un disque partage en secteurs proportionnels aux valeurs.

    params :
      secteurs     2 a 8 : {"nom": "Bus", "valeur": 12, "cherche": false} ;
                   valeur strictement positive (effectif, pourcentage ou angle :
                   seule la proportion compte) ; les secteurs partent de midi et
                   tournent dans le sens des aiguilles d'une montre
      ecrire       "noms" (defaut), "effectifs", "pourcentages" ou "angles" : ce
                   qui s'ecrit sous le nom de chaque secteur non cherche
      graduation   0 (defaut) ou nombre de graduations du tour (4 a 72, diviseur
                   de 360) : des traits sur le cercle pour lire un angle

    Refus : secteur de moins de 10 degres ; pourcentage ou angle ecrit qui ne
    tombe pas juste au dixieme ; avec une graduation, un bord de secteur hors
    d'un trait. Quand seuls les noms s'ecrivent (tout se lit a l'oeil) : un
    secteur cherche est une part simple du disque (1/2, 1/3, 1/4, 1/6, 1/8 et
    leurs multiples) ou se lit sur la graduation, et deux valeurs differentes
    ont des angles distants d'au moins 5 degres (sinon l'oeil les croirait
    egales). Noms qui se chevauchent : secteurs trop etroits, l'auteur regroupe.
    """
    secteurs = p.get("secteurs")
    if not isinstance(secteurs, list) or not 2 <= len(secteurs) <= 8:
        raise FigureInvalide("secteurs : liste de 2 a 8 secteurs")
    ecrire = p.get("ecrire", "noms")
    if ecrire not in ("noms", "effectifs", "pourcentages", "angles"):
        raise FigureInvalide("ecrire : \"noms\", \"effectifs\", \"pourcentages\" ou \"angles\"")
    grad = p.get("graduation", 0)
    if grad != 0 and (not isinstance(grad, int) or isinstance(grad, bool)
                      or not 4 <= grad <= 72 or 360 % grad):
        raise FigureInvalide("graduation : 0, ou diviseur de 360 entre 4 et 72")
    lus = []
    for i, s in enumerate(secteurs):
        if not isinstance(s, dict):
            raise FigureInvalide(f"secteur {i + 1} : objet attendu")
        nom = s.get("nom")
        if not isinstance(nom, str) or not nom.strip():
            raise FigureInvalide(f"secteur {i + 1} : nom attendu")
        v = _nombre(s.get("valeur"), f"secteur « {nom} », valeur")
        if v <= 0:
            raise FigureInvalide(f"secteur « {nom} » : valeur strictement positive")
        lus.append((nom.strip(), v, bool(s.get("cherche"))))
    total = sum(v for _, v, _ in lus)
    parts = [v / total for _, v, _ in lus]
    for (nom, v, cherche), part in zip(lus, parts):
        if part * 360 < 10:
            raise FigureInvalide(f"secteur « {nom} » : moins de 10 degres, illisible ; regrouper")
        if ecrire == "noms" and cherche and not grad and not any((part * d).denominator == 1 for d in PARTS_SIMPLES):
            raise FigureInvalide(f"secteur « {nom} » : cherche sans nombre ecrit, il doit etre une part simple "
                                 f"du disque (1/2, 1/3, 1/4, 1/6, 1/8...) ou se lire sur une graduation")
    if grad:
        cumul = Fraction(0)
        for (nom, _, _), part in zip(lus, parts):
            cumul += part
            if (cumul * grad).denominator != 1:
                raise FigureInvalide(f"secteur « {nom} » : son bord ne tombe pas sur la graduation ({grad} traits)")
    if ecrire == "noms":
        for i in range(len(lus)):
            for j in range(i + 1, len(lus)):
                if lus[i][1] != lus[j][1] and abs(parts[i] - parts[j]) * 360 < 5:
                    raise FigureInvalide(f"secteurs « {lus[i][0]} » et « {lus[j][0]} » : valeurs differentes, "
                                         f"angles a moins de 5 degres, l'oeil les croirait egales")

    def nombre_ecrit(v: Fraction, part: Fraction) -> str:
        if ecrire == "effectifs":
            return _texte_nombre(v)
        x = part * (100 if ecrire == "pourcentages" else 360)
        if (x * 10).denominator != 1:
            raise FigureInvalide(f"{'pourcentage' if ecrire == 'pourcentages' else 'angle'} "
                                 f"{_coord(x)} : ne tombe pas juste au dixieme")
        return _texte_nombre(x) + (ESPACE_MILLIERS + "%" if ecrire == "pourcentages" else "°")

    L, r, taille = 360.0, 80.0, 12
    cx, cy = L / 2, r + 46
    H = 2 * cy
    remplis = [REMPLI_FORT, "#ffffff", REMPLI, "#e2e8f0"]
    corps: list[str] = []
    boites: list[tuple] = []
    debut = Fraction(0)
    n = len(lus)
    for i, ((nom, v, cherche), part) in enumerate(zip(lus, parts)):
        a1, a2 = 2 * math.pi * float(debut), 2 * math.pi * float(debut + part)
        debut += part
        couleur = remplis[2] if (i == n - 1 and n > 1 and i % 4 == 0) else remplis[i % 4]
        if part == 1:
            corps.append(f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="{couleur}" stroke="{TRAIT}" stroke-width="1.6"/>')
        else:
            x1, y1 = cx + r * math.sin(a1), cy - r * math.cos(a1)
            x2, y2 = cx + r * math.sin(a2), cy - r * math.cos(a2)
            grand = 1 if (a2 - a1) > math.pi else 0
            corps.append(f'<path d="M{cx},{cy} L{x1:.2f},{y1:.2f} A{r},{r} 0 {grand} 1 {x2:.2f},{y2:.2f} Z" '
                         f'fill="{couleur}" stroke="{TRAIT}" stroke-width="1.6" stroke-linejoin="round"/>')
        am = (a1 + a2) / 2
        sx, sy = math.sin(am), -math.cos(am)
        corps.append(_ligne(cx + r * sx, cy + r * sy, cx + (r + 8) * sx, cy + (r + 8) * sy, couleur=DOUX, epaisseur=1))
        lignes = [nom] + ([nombre_ecrit(v, part)] if ecrire != "noms" and not cherche else [])
        w = max(_largeur_texte(t, taille + (1 if k == 0 else 0)) for k, t in enumerate(lignes))
        h = 15 * len(lignes)
        ax, ay = cx + (r + 12) * sx, cy + (r + 12) * sy
        ancre = "start" if sx > 0.25 else "end" if sx < -0.25 else "middle"
        x0 = ax if ancre == "start" else ax - w if ancre == "end" else ax - w / 2
        # Le bloc de texte s'ecarte du cercle par le haut ou par le bas selon le cote.
        ytop = ay - h / 2 if abs(sy) < 0.6 else (ay - h + 4 if sy < 0 else ay + 2)
        boite = (x0, ytop, x0 + w, ytop + h)
        if boite[0] < 2 or boite[2] > L - 2 or boite[1] < 2 or boite[3] > H - 2:
            raise FigureInvalide(f"secteur « {nom} » : nom trop long, il sort du cadre ; l'abreger")
        for autre_nom, autre in boites:
            if _se_touchent(boite, autre):
                raise FigureInvalide(f"secteurs « {autre_nom} » et « {nom} » : noms qui se chevauchent "
                                     f"(secteurs trop etroits) ; regrouper ou abreger")
        boites.append((nom, boite))
        tx = x0 if ancre == "start" else x0 + w if ancre == "end" else x0 + w / 2
        for k2, t in enumerate(lignes):
            corps.append(_texte(tx, ytop + 12 + 15 * k2, t, taille + (1 if k2 == 0 else 0), ancre=ancre, gras=k2 == 0))
    if grad:
        for j in range(grad):
            a = 2 * math.pi * j / grad
            corps.append(_ligne(cx + (r - 5) * math.sin(a), cy - (r - 5) * math.cos(a),
                                cx + r * math.sin(a), cy - r * math.cos(a), epaisseur=1.2))
    alt = f"Diagramme circulaire en {n} secteurs ({', '.join(nom for nom, _, _ in lus)})"
    return _svg(L, H, corps, alt), alt


def _proba_branche(v, ou: str):
    """Probabilite ecrite sur une branche : (valeur exacte ou None si « ? », texte)."""
    if isinstance(v, str) and v.strip() == "?":
        return None, "?"
    texte = str(v).strip().replace(".", ",") if isinstance(v, str) else _texte_nombre(_nombre(v, ou))
    if isinstance(v, str) and v.strip().endswith("%"):
        x = _nombre(v.strip()[:-1].strip(), ou) / 100
        texte = _texte_nombre(x * 100) + ESPACE_MILLIERS + "%"
    else:
        x = _nombre(v, ou)
    if not 0 <= x <= 1:
        raise FigureInvalide(f"{ou} : probabilite entre 0 et 1")
    return x, texte


def _arbre(p: dict) -> tuple[str, str]:
    """Arbre d'une experience aleatoire en une, deux ou trois epreuves, couche a gauche.

    params :
      branches   2 a 6 branches issues de la racine : {"nom": "P", "proba": "1/2",
                 "branches": [...], "chemin": false} ; sous une branche, 1 a 6
                 branches (un tirage sans remise peut epuiser une couleur) ;
                 "nom" de 6 caracteres au plus ; "proba" facultative : fraction
                 « 3/5 », decimal « 0,6 », pourcentage « 60 % », ou « ? » (la
                 probabilite demandee) ; "chemin" : branche en couleur, pour
                 suivre une issue dans un corrige
      issues     true : chaque feuille ecrit son issue, noms accoles (« PF »)
      titres     ["1er tirage", "2e tirage"] : un titre par epreuve (facultatif)
      grand_texte  true : noms en 15 px, probabilites, issues et titres en 14 px,
                 branches plus espacees (lycee, cartes lues au telephone)

    Refus : plus de 3 epreuves ou de 12 feuilles (illisible a 360 px) ; branches
    soeurs dont les probabilites, toutes donnees, ne font pas 1, ou dont les
    probabilites connues depassent 1 ; probabilite hors de [0 ; 1] ; une feuille
    a une profondeur differente des autres (les epreuves sont en colonnes).
    """
    racine = p.get("branches")
    if not isinstance(racine, list) or not 2 <= len(racine) <= 6:
        raise FigureInvalide("branches : 2 a 6 branches issues de la racine")
    noeuds = []      # (profondeur, nom, texte de la proba, chemin, indice du parent)
    feuilles = []    # indices des feuilles, de haut en bas

    def lire(liste, prof: int, parent: int, chemin_noms: str) -> None:
        if prof > 3:
            raise FigureInvalide("arbre : 3 epreuves au plus")
        connues, inconnues = Fraction(0), 0
        for b in liste:
            if not isinstance(b, dict):
                raise FigureInvalide("branche : objet attendu")
            nom = b.get("nom")
            if not isinstance(nom, str) or not 0 < len(nom.strip()) <= 6:
                raise FigureInvalide("branche : nom de 1 a 6 caracteres")
            nom = nom.strip()
            texte = None
            if "proba" in b:
                x, texte = _proba_branche(b["proba"], f"branche « {chemin_noms + nom} », proba")
                if x is None:
                    inconnues += 1
                else:
                    connues += x
            else:
                inconnues += 1
            noeuds.append((prof, nom, texte, bool(b.get("chemin")), parent))
            ici = len(noeuds) - 1
            enfants = b.get("branches")
            if enfants is None:
                feuilles.append(ici)
            else:
                if not isinstance(enfants, list) or not 1 <= len(enfants) <= 6:
                    raise FigureInvalide(f"branche « {chemin_noms + nom} » : 1 a 6 branches dessous")
                lire(enfants, prof + 1, ici, chemin_noms + nom)
        quoi = f"branches sous « {chemin_noms} »" if chemin_noms else "branches de la racine"
        if connues > 1 or (inconnues == 0 and connues != 1 and any("proba" in b for b in liste)):
            raise FigureInvalide(f"{quoi} : probabilites dont la somme fait {_coord(connues)}, pas 1")

    lire(racine, 1, -1, "")
    profondeurs = {noeuds[f][0] for f in feuilles}
    if len(profondeurs) != 1:
        raise FigureInvalide("arbre : toutes les feuilles a la meme epreuve (meme profondeur)")
    D = profondeurs.pop()
    if len(feuilles) > 12:
        raise FigureInvalide(f"arbre : {len(feuilles)} issues, 12 au plus ; utiliser un tableau")
    titres = p.get("titres")
    if titres is not None and (not isinstance(titres, list) or len(titres) != D
                               or not all(isinstance(t, str) and 0 < len(t) <= 16 for t in titres)):
        raise FigureInvalide(f"titres : un texte de 16 caracteres au plus par epreuve ({D})")
    issues = bool(p.get("issues"))
    grand = p.get("grand_texte", False)
    if not isinstance(grand, bool):
        raise FigureInvalide("grand_texte : true ou false")

    # grand_texte etait accepte sans effet (relecture de MM-L-04, 2 decembre 2026).
    L = 360.0
    taille, tp, pas_v = (15, 14, 36.0) if grand else (13, 12, 30.0)
    haut = (34 if grand else 30) if titres else 12
    x_racine = 14.0
    w_issues = 0.0
    marge = 18.0
    if issues:
        w_issues = max(_largeur_texte("".join(noeuds[i][1] for i in _chemin_vers(noeuds, f)), tp)
                       for f in feuilles) + 14
    else:
        # Sans colonne d'issues, la derniere epreuve est centree pres du bord : un nom
        # de 6 caracteres (« Yaourt ») y depassait les 360 px sans refus.
        marge = max(marge, max(_largeur_texte(noeuds[f][1], taille) for f in feuilles) / 2 + 4)
    col = (L - x_racine - marge - w_issues) / D
    X = {}
    Ypos = {}
    for rang, f in enumerate(feuilles):
        Ypos[f] = haut + pas_v * (rang + 0.5)
    for i in sorted(range(len(noeuds)), key=lambda k: -noeuds[k][0]):
        enfants = [k for k in range(len(noeuds)) if noeuds[k][4] == i]
        if enfants:
            Ypos[i] = sum(Ypos[k] for k in enfants) / len(enfants)
    for i, (prof, *_r) in enumerate(noeuds):
        X[i] = x_racine + col * prof
    racine_enfants = [k for k in range(len(noeuds)) if noeuds[k][4] == -1]
    y_racine = sum(Ypos[k] for k in racine_enfants) / len(racine_enfants)
    H = haut + pas_v * len(feuilles) + 8

    corps: list[str] = []
    boites: list[tuple] = []
    for i, (prof, nom, texte, chemin, parent) in enumerate(noeuds):
        w = _largeur_texte(nom, taille)
        boites.append((X[i] - w / 2 - 1, Ypos[i] + 5 - 15 * taille / 13, X[i] + w / 2 + 1, Ypos[i] + 4))
    corps.append(f'<circle cx="{x_racine}" cy="{y_racine:.1f}" r="3" fill="{TRAIT}"/>')
    for i, (prof, nom, texte, chemin, parent) in enumerate(noeuds):
        if parent == -1:
            xa, ya = x_racine + 4, y_racine
        else:
            xa, ya = X[parent] + _largeur_texte(noeuds[parent][1], taille) / 2 + 5, Ypos[parent]
        xb, yb = X[i] - _largeur_texte(nom, taille) / 2 - 5, Ypos[i]
        corps.append(_ligne(xa, ya, xb, yb, couleur=ACCENT if chemin else TRAIT, epaisseur=2.6 if chemin else 1.4))
        corps.append(_texte(X[i], Ypos[i] + 5, nom, taille, couleur=ACCENT if chemin else TRAIT, gras=True))
        if texte:
            # Au deux tiers de la branche, cote exterieur : loin des probabilites soeurs.
            t = 0.62
            mx, my = xa + t * (xb - xa), ya + t * (yb - ya)
            dessus = yb <= ya
            ty = my - 5 if dessus else my + tp + 2
            wt = _largeur_texte(texte, tp)
            boite = (mx - wt / 2 - 1, ty - 0.83 * tp, mx + wt / 2 + 1, ty + 3)
            for autre in boites:
                if _se_touchent(boite, autre):
                    raise FigureInvalide(f"probabilite « {texte} » : chevauche un autre texte ; "
                                         f"noms ou probabilites trop longs")
            boites.append(boite)
            corps.append(_texte_detoure(mx, ty, texte, tp, couleur=ACCENT if texte == "?" else TRAIT,
                                        gras=texte == "?"))
    if issues:
        xi = X[feuilles[0]] + max(_largeur_texte(noeuds[f][1], taille) for f in feuilles) / 2 + 14
        for f in feuilles:
            nom_issue = "".join(noeuds[k][1] for k in _chemin_vers(noeuds, f))
            corps.append(_texte(xi, Ypos[f] + 5, nom_issue, tp, ancre="start", couleur=DOUX))
    if titres:
        for d, t in enumerate(titres, start=1):
            demi = _largeur_texte(t, tp) / 2
            corps.append(_texte(min(max(x_racine + col * d, demi + 2), L - demi - 2), 18 if grand else 16, t, tp, couleur=DOUX))
    # Le nombre d'issues n'est pas dit : c'est souvent la question (L016).
    alt = f"Arbre de {D} épreuve{'s' if D > 1 else ''}"
    return _svg(L, H, corps, alt), alt


CLES_BOITE = ("min", "q1", "mediane", "q3", "max")


def _boite_moustaches(p: dict) -> tuple[str, str]:
    """Une ou deux boites a moustaches sur un axe gradue horizontal (K013, 3e).

    params :
      debut, fin, pas  graduation de l'axe (au plus 16 graduations)
      etiquettes       "toutes" (defaut) ou "une_sur_deux"
      boites           1 ou 2 : {"nom": "Classe A", "min": 4, "q1": 8,
                       "mediane": 11, "q3": 14, "max": 19, "cherche": ["q3"]} ;
                       valeurs dans l'ordre, dans l'axe ; une valeur non ecrite
                       (sans "valeurs", ou cherchee) est sur la demi-graduation ;
                       "nom" obligatoire pour deux boites
      valeurs          true : les cinq valeurs s'ecrivent sous chaque boite, sauf
                       celles de "cherche"
      unite            ecrite au bout de l'axe (« cm », « points »)

    Refus : valeurs dans le desordre, hors de l'axe ; valeur a lire sur l'axe
    hors de la demi-graduation (la lecture serait approchee) ; valeurs ecrites
    qui se chevauchent.
    """
    debut = _nombre(p.get("debut", 0), "debut")
    fin = _nombre(p.get("fin"), "fin")
    pas = _nombre(p.get("pas", 1), "pas")
    if pas <= 0 or fin <= debut or ((fin - debut) / pas).denominator != 1:
        raise FigureInvalide("debut, fin, pas : fin apres debut, un nombre entier de pas entre les deux")
    k = int((fin - debut) / pas)
    if not 2 <= k <= 16:
        raise FigureInvalide(f"axe : {k} graduations, entre 2 et 16")
    etiq = p.get("etiquettes", "toutes")
    if etiq not in ("toutes", "une_sur_deux"):
        raise FigureInvalide("etiquettes : \"toutes\" ou \"une_sur_deux\"")
    boites = p.get("boites")
    if not isinstance(boites, list) or not 1 <= len(boites) <= 2:
        raise FigureInvalide("boites : 1 ou 2 boites")
    lues = []
    for i, b in enumerate(boites):
        if not isinstance(b, dict):
            raise FigureInvalide(f"boite {i + 1} : objet attendu")
        nom = b.get("nom")
        if len(boites) == 2 and not (isinstance(nom, str) and nom.strip()):
            raise FigureInvalide(f"boite {i + 1} : nom obligatoire quand il y a deux boites")
        if nom is not None and (not isinstance(nom, str) or len(nom) > 24):
            raise FigureInvalide(f"boite {i + 1} : nom de 24 caracteres au plus")
        quoi = f"boite « {nom} »" if nom else f"boite {i + 1}"
        cherche = b.get("cherche", [])
        if not isinstance(cherche, list) or any(c not in CLES_BOITE for c in cherche):
            raise FigureInvalide(f"{quoi} : cherche, liste parmi {', '.join(CLES_BOITE)}")
        vals = []
        for cle in CLES_BOITE:
            v = _nombre(b.get(cle), f"{quoi}, {cle}")
            if not debut <= v <= fin:
                raise FigureInvalide(f"{quoi} : {cle} = {_texte_nombre(v)} hors de l'axe")
            # Une valeur ecrite sous la boite ne se lit pas sur l'axe.
            ecrite = p.get("valeurs") and cle not in cherche
            if not ecrite and ((v - debut) / (pas / 2)).denominator != 1:
                raise FigureInvalide(f"{quoi} : {cle} = {_texte_nombre(v)} n'est pas sur la demi-graduation ; "
                                     f"la lecture serait approchee")
            vals.append(v)
        if vals != sorted(vals):
            raise FigureInvalide(f"{quoi} : min, q1, mediane, q3, max doivent etre dans cet ordre")
        lues.append((nom, vals, set(cherche)))
    unite = p.get("unite")
    if unite is not None and (not isinstance(unite, str) or len(unite) > 10):
        raise FigureInvalide("unite : texte de 10 caracteres au plus")
    valeurs = bool(p.get("valeurs"))

    L, taille = 360.0, 12
    g, d = 22.0, L - 22 - (_largeur_texte(unite, taille) + 6 if unite else 0)

    def X(v: Fraction) -> float:
        return g + float((v - debut) / (fin - debut)) * (d - g)

    corps: list[str] = []
    y = 8.0
    for nom, vals, cherche in lues:
        if nom:
            corps.append(_texte(g, y + 12, nom, taille, ancre="start", gras=True))
            y += 18
        yc, h = y + 16, 28
        mn, q1, me, q3, mx = (X(v) for v in vals)
        corps.append(_ligne(mn, yc, q1, yc, epaisseur=1.6))
        corps.append(_ligne(q3, yc, mx, yc, epaisseur=1.6))
        corps.append(_ligne(mn, yc - 8, mn, yc + 8, epaisseur=1.6))
        corps.append(_ligne(mx, yc - 8, mx, yc + 8, epaisseur=1.6))
        corps.append(f'<rect x="{q1:.1f}" y="{yc - h / 2:.1f}" width="{q3 - q1:.1f}" height="{h}" '
                     f'fill="{REMPLI}" stroke="{TRAIT}" stroke-width="1.6"/>')
        corps.append(_ligne(me, yc - h / 2, me, yc + h / 2, couleur=ACCENT, epaisseur=2.6))
        y = yc + h / 2 + 6
        if valeurs:
            boites_txt: list[tuple] = []
            for cle, v, x in zip(CLES_BOITE, vals, (mn, q1, me, q3, mx)):
                if cle in cherche:
                    continue
                t = _texte_nombre(v)
                w = _largeur_texte(t, taille)
                boite = (x - w / 2, y, x + w / 2, y + 14)
                if any(_se_touchent(boite, autre) for autre in boites_txt):
                    raise FigureInvalide(f"valeurs ecrites qui se chevauchent ({t}) ; agrandir l'axe ou ne pas les ecrire")
                boites_txt.append(boite)
                corps.append(_texte(x, y + 11, t, taille))
            y += 18
        y += 10
    ya = y + 6
    corps.append(_ligne(g, ya, d + 4, ya, epaisseur=1.6))
    for j in range(k + 1):
        x = X(debut + pas * j)
        corps.append(_ligne(x, ya - 4, x, ya + 4))
        if etiq == "toutes" or j % 2 == 0:
            corps.append(_texte(x, ya + 18, _texte_nombre(debut + pas * j), taille))
    if unite:
        corps.append(_texte(d + 10, ya + 4, unite, taille, ancre="start"))
    noms = [n for n, _, _ in lues if n]
    alt = (f"{'Deux boîtes' if len(lues) == 2 else 'Boîte'} à moustaches sur un axe gradué"
           + (f" ({', '.join(noms)})" if noms else ""))
    return _svg(L, ya + 28, corps, alt), alt


def _chemin_vers(noeuds: list, i: int) -> list[int]:
    """Indices des noeuds de la racine a i (exclue la racine elle-meme)."""
    chemin = []
    while i != -1:
        chemin.insert(0, i)
        i = noeuds[i][4]
    return chemin


def _planisphere(p: dict) -> tuple[str, str]:
    """Portion de planisphere quadrillee, pour lire une latitude et une
    longitude (sujets du brevet sur l'ancien programme, A12).

    params :
      lon_min, lon_max   longitudes des bords, en degres (Ouest negatif, -180 a 180)
      lat_min, lat_max   latitudes des bords (Sud negatif, -90 a 90)
      pas_meridiens      ecart des meridiens traces (defaut 20)
      pas_paralleles     ecart des paralleles traces (defaut 20)
      equateur           true : l'equateur en trait fort, nomme (s'il est dans le cadre)
      greenwich          true : le meridien de Greenwich en trait fort, nomme
      etiquettes_degres  true (defaut) : « 20° N », « 40° O »... sur les bords
      contours_continents  accepte, non dessine : le quadrillage suffit a la
                         lecture demandee, et aucun trace de cotes n'est embarque
      points             [{"nom": "Rio", "lat": -22.9, "lon": -43.2}], dans le cadre

    Refus : bords dans le desordre ou hors des bornes, pas qui ne divise pas
    l'etendue, plus de 9 meridiens ou paralleles, point hors du cadre.
    """
    def lire(champ, mini, maxi):
        v = p.get(champ)
        if isinstance(v, bool) or not isinstance(v, (int, float)) or not mini <= v <= maxi:
            raise FigureInvalide(f"{champ} : nombre entre {mini} et {maxi} attendu (recu {v!r})")
        return float(v)

    lon_min, lon_max = lire("lon_min", -180, 180), lire("lon_max", -180, 180)
    lat_min, lat_max = lire("lat_min", -90, 90), lire("lat_max", -90, 90)
    if lon_max <= lon_min or lat_max <= lat_min:
        raise FigureInvalide("bords : lon_min < lon_max et lat_min < lat_max")
    pas_m = _entier(p, "pas_meridiens", 5, 90, 20)
    pas_p = _entier(p, "pas_paralleles", 5, 90, 20)
    # Calees sur 0 : l'equateur et Greenwich sont toujours des lignes du quadrillage.
    meridiens = [x for x in range(-180 // pas_m * pas_m, 181, pas_m) if lon_min <= x <= lon_max and -180 <= x]
    paralleles = [y for y in range(-90 // pas_p * pas_p, 91, pas_p) if lat_min <= y <= lat_max and -90 <= y]
    if not 2 <= len(meridiens) <= 9 or not 2 <= len(paralleles) <= 9:
        raise FigureInvalide("quadrillage : de 2 a 9 meridiens et de 2 a 9 paralleles")
    etiq = p.get("etiquettes_degres", True) is not False

    gauche, haut, largeur = 46.0, 14.0, 294.0
    hauteur = largeur * (lat_max - lat_min) / (lon_max - lon_min)
    if hauteur > 320:
        largeur = largeur * 320 / hauteur
        hauteur = 320.0

    def X(lon):
        return gauche + (lon - lon_min) / (lon_max - lon_min) * largeur

    def Y(lat):
        return haut + (lat_max - lat) / (lat_max - lat_min) * hauteur

    def deg_lon(v):
        return "0°" if v == 0 else f"{abs(v)}° {'E' if v > 0 else 'O'}"

    def deg_lat(v):
        return "0°" if v == 0 else f"{abs(v)}° {'N' if v > 0 else 'S'}"

    corps = [f'<rect x="{gauche:.1f}" y="{haut:.1f}" width="{largeur:.1f}" height="{hauteur:.1f}" '
             f'fill="#eef6fb" stroke="{TRAIT}" stroke-width="1.5"/>']
    for x in meridiens:
        fort = x == 0 and p.get("greenwich")
        corps.append(_ligne(X(x), haut, X(x), haut + hauteur, TRAIT if fort else "#9fb3c8", 2.2 if fort else 1))
        if etiq:
            corps.append(_texte(X(x), haut + hauteur + 16, deg_lon(x), 12))
    for y in paralleles:
        fort = y == 0 and p.get("equateur")
        corps.append(_ligne(gauche, Y(y), gauche + largeur, Y(y), TRAIT if fort else "#9fb3c8", 2.2 if fort else 1))
        if etiq:
            corps.append(_texte(gauche - 5, Y(y) + 4, deg_lat(y), 12, ancre="end"))
    if p.get("equateur") and lat_min < 0 < lat_max:
        corps.append(_texte(gauche + largeur - 4, Y(0) - 5, "Équateur", 12, ancre="end", gras=True))
    if p.get("greenwich") and lon_min < 0 < lon_max:
        corps.append(_texte(X(0) + 4, haut + 13, "Greenwich", 12, ancre="start", gras=True))

    points = p.get("points", [])
    if not isinstance(points, list) or len(points) > 6:
        raise FigureInvalide("points : liste de 6 points au plus")
    noms = []
    for i, pt in enumerate(points):
        if not isinstance(pt, dict) or not isinstance(pt.get("nom"), str) or not pt["nom"].strip():
            raise FigureInvalide(f"point {i + 1} : nom attendu")
        lat, lon = pt.get("lat"), pt.get("lon")
        if not all(isinstance(v, (int, float)) and not isinstance(v, bool) for v in (lat, lon)):
            raise FigureInvalide(f"point {pt['nom']} : lat et lon numeriques attendus")
        if not (lat_min <= lat <= lat_max and lon_min <= lon <= lon_max):
            raise FigureInvalide(f"point {pt['nom']} : hors du cadre")
        cx, cy = X(lon), Y(lat)
        corps.append(f'<circle cx="{cx:.1f}" cy="{cy:.1f}" r="4.5" fill="{ACCENT}" stroke="#ffffff" stroke-width="1.5"/>')
        a_droite = cx < gauche + largeur * 0.6
        corps.append(_texte(cx + (8 if a_droite else -8), cy - 7, pt["nom"], 13,
                            ancre="start" if a_droite else "end", gras=True))
        noms.append(pt["nom"])

    titre = "Carte quadrillée par méridiens et parallèles"
    if noms:
        titre += ", avec " + ", ".join(noms)
    return _svg(360, haut + hauteur + 26, corps, titre), titre


# ---------------------------------------------------------------------------
#  Programme Scratch (domaine Q « Programmation », A12)
# ---------------------------------------------------------------------------

# Couleurs de Scratch 3 : (remplissage, bordure). Le texte d'un bloc est blanc
# s'il contraste d'au moins 4,5 avec le remplissage, noir sinon (comme le mode
# contraste eleve de Scratch) ; avec ces remplissages, c'est toujours le noir.
SCRATCH_CATEGORIES = {
    "mouvement": ("#4C97FF", "#3373CC"),
    "apparence": ("#9966FF", "#774DCB"),
    "son": ("#CF63CF", "#BD42BD"),
    "evenement": ("#FFBF00", "#CC9900"),
    "controle": ("#FFAB19", "#CF8B17"),
    "capteurs": ("#5CB1D6", "#2E8EB8"),
    "operateurs": ("#59C059", "#389438"),
    "variables": ("#FF8C1A", "#DB6E00"),
    "listes": ("#FF661A", "#E64D00"),
    "stylo": ("#0FBD8C", "#0B8E69"),
    "mes_blocs": ("#FF6680", "#E64D6A"),
}
SCRATCH_CHAMP_TEXTE = "#575E75"   # texte des cases blanches (contraste 6,4 sur blanc)
SCRATCH_LARGEUR_MAX = 340         # largeur du programme, marges exclues (360 px de telephone)
SCRATCH_PROFONDEUR_MAX = 3        # blocs en C imbriques
SCRATCH_BLOCS_MAX = 40

# Geometrie (px) : police, hauteur mini d'un bloc, cases, mur du C, encoche.
_SC_POLICE = 13
_SC_H_BLOC = 32
_SC_H_CHAMP = 20
_SC_PAD = 8          # marge interieure gauche et droite d'un bloc
_SC_ECART = 4        # entre deux elements d'une ligne
_SC_MUR = 14         # mur gauche d'un bloc en C
_SC_BOUCHE = 20      # bouche vide d'un bloc en C
_SC_BAS = 18         # bras du bas d'un bloc en C
_SC_SINON = 28       # bras du milieu (« sinon »)
_SC_R = 4            # rayon des coins
_SC_NX = 12          # debut de l'encoche (largeur 18, profondeur 4)
_SC_CHAPEAU = 14     # bosse d'un chapeau
_SC_MARGE = 8


def _luminance(hexa: str) -> float:
    def lin(c: float) -> float:
        return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
    r, g, b = (int(hexa[i:i + 2], 16) / 255 for i in (1, 3, 5))
    return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b)


def _contraste(a: str, b: str) -> float:
    """Rapport de contraste WCAG entre deux couleurs « #rrggbb »."""
    la, lb = sorted((_luminance(a), _luminance(b)), reverse=True)
    return (la + 0.05) / (lb + 0.05)


def _scratch_texte_bloc(fond: str) -> str:
    return "#FFFFFF" if _contraste("#FFFFFF", fond) >= 4.5 else "#000000"


# Chasses de l'Helvetica (millièmes de corps) ; une lettre accentuee prend la
# chasse de sa lettre de base, majoree de 2 %. Mesure sous Chromium (Segoe UI) :
# le texte reel fait 83 a 96 % de l'estimation ; Roboto, sur telephone, a des
# chasses voisines de l'Helvetica (_travail/A12_scratch/figure/outils).
_CHASSES = dict(zip("ABCDEFGHIJKLMNOPQRSTUVWXYZ",
                    (667, 667, 722, 722, 667, 611, 778, 722, 278, 500, 667, 556, 833,
                     722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611)))
_CHASSES.update(zip("abcdefghijklmnopqrstuvwxyz",
                    (556, 556, 500, 556, 556, 278, 556, 556, 222, 222, 500, 222, 833,
                     556, 556, 556, 556, 333, 500, 278, 556, 500, 722, 500, 500, 500)))
_CHASSES.update({c: 556 for c in "0123456789"})
_CHASSES.update({" ": 278, "!": 278, '"': 355, "#": 556, "%": 889, "&": 667, "'": 191, "’": 222,
                 "(": 333, ")": 333, "*": 389, "+": 584, ",": 278, "-": 333, ".": 278, "/": 278,
                 ":": 278, ";": 278, "<": 584, "=": 584, ">": 584, "?": 556, "[": 278, "]": 278,
                 "_": 556, "«": 556, "»": 556, "°": 400, "×": 584, "÷": 584, "−": 584, "…": 1000})


def _largeur_police(t: str, taille: float) -> float:
    total = 0
    for c in t:
        w = _CHASSES.get(c)
        if w is None:
            w = _CHASSES.get(unicodedata.normalize("NFD", c)[0], 600)
        total += w
    return total * taille / 1000 * 1.02


# --- Lecture du texte d'un bloc -------------------------------------------

_SC_NOMBRE = re.compile(r"^[-−]?\d+(?:[.,]\d+)?$")
_SC_COULEUR = re.compile(r"^#[0-9a-fA-F]{6}$")
_SC_SURCHARGE = re.compile(r"\s*::\s*([a-z_]+)\s*$")


def _scratch_analyser(s: str, ou: str) -> list:
    """Texte d'un bloc -> noeuds : ("texte", t), ("icone", "drapeau"|"droite"|"gauche"),
    ("rond", [noeuds]), ("hexa", [noeuds]), ("carre", t, menu), ("couleur", "#rrggbb").

    « < » et « > » entoures d'espaces sont des comparaisons ecrites, pas des
    bords d'hexagone : <(x) > (3)> est un hexagone contenant (x), « > » et (3)."""

    def litteral(i: int) -> bool:
        return 0 < i < len(s) - 1 and s[i - 1] == " " and s[i + 1] == " "

    def suite(i: int, fin: str | None, prof: int):
        if prof > 3:
            raise FigureInvalide(f"{ou} : champs imbriques sur plus de 3 niveaux")
        noeuds, tampon = [], []

        def vider():
            t = "".join(tampon)
            tampon.clear()
            for morceau in re.split(r"([↻↺])", t):
                m = morceau.strip()
                if m == "↻":
                    noeuds.append(("icone", "droite"))
                elif m == "↺":
                    noeuds.append(("icone", "gauche"))
                elif m:
                    noeuds.append(("texte", m))

        while i < len(s):
            c = s[i]
            if c == "(" or (c == "<" and not litteral(i)):
                vider()
                enfants, i = suite(i + 1, ")" if c == "(" else ">", prof + 1)
                noeuds.append(("rond" if c == "(" else "hexa", enfants))
                continue
            if c == "[":
                j = s.find("]", i + 1)
                if j < 0 or "[" in s[i + 1:j]:
                    raise FigureInvalide(f"{ou} : « [ » non ferme")
                vider()
                noeuds.append(_scratch_carre(s[i + 1:j].strip()))
                i = j + 1
                continue
            if c in ")]" or (c == ">" and not litteral(i)):
                if c == fin:
                    vider()
                    return noeuds, i + 1
                raise FigureInvalide(f"{ou} : « {c} » sans ouverture correspondante")
            tampon.append(c)
            i += 1
        if fin:
            raise FigureInvalide(f"{ou} : « {'(' if fin == ')' else '<'} » non ferme")
        vider()
        return noeuds, i

    return suite(0, None, 0)[0]


def _scratch_carre(t: str) -> tuple:
    if t == "drapeau":
        return ("icone", "drapeau")
    if _SC_COULEUR.match(t):
        return ("couleur", t.lower())
    if t.endswith("▾"):
        return ("carre", t[:-1].rstrip(), True)
    if t.endswith(" v"):
        return ("carre", t[:-2].rstrip(), True)
    return ("carre", t, False)


def _scratch_surcharge(enfants: list, ou: str):
    """Retire un « :: categorie » final : (enfants, categorie ou None)."""
    if enfants and enfants[-1][0] == "texte":
        m = _SC_SURCHARGE.search(enfants[-1][1])
        if m:
            cat = m.group(1)
            if cat not in SCRATCH_CATEGORIES:
                raise FigureInvalide(f"{ou} : categorie « {cat} » inconnue")
            reste = enfants[-1][1][:m.start()].strip()
            return enfants[:-1] + ([("texte", reste)] if reste else []), cat
    return enfants, None


def _scratch_mots(enfants: list) -> str:
    return " ".join(n[1] for n in enfants if n[0] == "texte").strip()


_SC_OPERATEURS = {"+", "-", "−", "*", "×", "/", "÷", "mod", "=", "<", ">", "et", "ou", "non",
                  "aléatoire", "arrondi", "regroupe", "lettre", "contient", "longueur"}
_SC_REPORTEURS = (("mouvement", ("abscisse x", "ordonnée y")),
                  ("apparence", ("numéro de costume", "nom de costume", "arrière-plan")),
                  ("capteurs", ("réponse", "chronomètre", "souris x", "souris y", "distance de")))


def _scratch_cat_rond(enfants: list, ctx: dict) -> str:
    """Categorie d'un reporteur rond, devinee a defaut de « :: categorie »."""
    mots = _scratch_mots(enfants)
    if any(n[0] not in ("texte", "icone") for n in enfants):
        return "operateurs"
    if any(m in _SC_OPERATEURS for m in mots.split()) and len(mots.split()) > 1:
        return "operateurs"
    if mots in ctx["parametres"]:
        return "mes_blocs"
    for cat, debuts in _SC_REPORTEURS:
        if mots.lower().startswith(debuts):
            return cat
    return "variables"


def _scratch_cat_hexa(enfants: list) -> str:
    mots = _scratch_mots(enfants)
    if "contient" in mots:
        return "operateurs"
    return "capteurs" if mots.endswith("?") else "operateurs"


# --- Mesure et dessin des elements d'une ligne ------------------------------

def _f(v: float) -> str:
    return f"{v:.1f}".rstrip("0").rstrip(".")


def _scratch_texte(x: float, yc: float, t: str, couleur: str) -> str:
    return (f'<text x="{_f(x)}" y="{_f(yc + _SC_POLICE * 0.35)}" font-size="{_SC_POLICE}" '
            f'fill="{couleur}">{_echapper(t)}</text>')


def _scratch_icone(sorte: str, x: float, yc: float, couleur: str) -> str:
    if sorte == "drapeau":
        return (f'<path d="M {_f(x + 2)} {_f(yc + 8)} V {_f(yc - 8)}" stroke="#45993D" stroke-width="2" '
                f'stroke-linecap="round"/>'
                f'<path d="M {_f(x + 3)} {_f(yc - 7)} c 3 -2 6 2 9 0 c 1.5 -1 3 -1 4 0 V {_f(yc + 1)} '
                f'c -1.5 -1 -2.5 -1 -4 0 c -3 2 -6 -2 -9 0 Z" fill="#4CBF56" stroke="#45993D" '
                f'stroke-width="1" stroke-linejoin="round"/>')
    # Fleche en arc de cercle : ↻ (droite, sens des aiguilles d'une montre) ou ↺.
    # Demi-cercle par le haut, pointe du cote ou l'on tourne : un cercle presque
    # entier ne se distinguait de son miroir que par la pointe, illisible a
    # 360 px (constate par le redacteur du lot pilote Q).
    cx, r = x + 7, 5.5
    sens = 1 if sorte == "droite" else -1
    a0, a1 = math.radians(180), math.radians(385)

    def point(a, d=0.0, n=0.0):
        px = cx + r * math.cos(a) - d * math.sin(a) + n * math.cos(a)
        py = yc + r * math.sin(a) + d * math.cos(a) + n * math.sin(a)
        return (cx + sens * (px - cx), py)

    p0, p1 = point(a0), point(a1)
    pointe, b1, b2 = point(a1, 3.5), point(a1, -1, 3), point(a1, -1, -3)
    return (f'<path d="M {_f(p0[0])} {_f(p0[1])} A {_f(r)} {_f(r)} 0 1 {1 if sens == 1 else 0} '
            f'{_f(p1[0])} {_f(p1[1])}" fill="none" stroke="{couleur}" stroke-width="1.8"/>'
            f'<path d="M {_f(pointe[0])} {_f(pointe[1])} L {_f(b1[0])} {_f(b1[1])} L {_f(b2[0])} {_f(b2[1])} Z" '
            f'fill="{couleur}"/>')


def _scratch_suite(noeuds: list, hote: str, couleur: str, ctx: dict):
    """Elements cote a cote : (largeur, hauteur, dessin(x, yc) -> [svg])."""
    mesures = [_scratch_mesurer(n, hote, couleur, ctx) for n in noeuds]
    w = sum(m[0] for m in mesures) + _SC_ECART * max(0, len(mesures) - 1)
    h = max((m[1] for m in mesures), default=0)

    def dessin(x, yc):
        sortie = []
        for m in mesures:
            sortie += m[2](x, yc)
            x += m[0] + _SC_ECART
        return sortie
    return w, h, dessin


def _scratch_mesurer(n: tuple, hote: str, couleur: str, ctx: dict):
    bord_hote = SCRATCH_CATEGORIES[hote][1]
    sorte = n[0]
    if sorte == "texte":
        return _largeur_police(n[1], _SC_POLICE), 14, lambda x, yc: [_scratch_texte(x, yc, n[1], couleur)]
    if sorte == "icone":
        w = 17 if n[1] == "drapeau" else 14
        return w, 18, lambda x, yc: [_scratch_icone(n[1], x, yc, couleur)]
    if sorte == "couleur":
        def d_couleur(x, yc):
            return [f'<rect x="{_f(x)}" y="{_f(yc - 10)}" width="30" height="20" rx="3" fill="#FFFFFF" '
                    f'stroke="{bord_hote}"/><rect x="{_f(x + 3)}" y="{_f(yc - 7)}" width="24" height="14" '
                    f'rx="2" fill="{n[1]}"/>']
        return 30, _SC_H_CHAMP, d_couleur
    if sorte == "carre":
        tw = _largeur_police(n[1], _SC_POLICE)
        w = max(22, tw + 12) + (12 if n[2] else 0)

        def d_carre(x, yc):
            s = [f'<rect x="{_f(x)}" y="{_f(yc - 10)}" width="{_f(w)}" height="20" rx="3" fill="#FFFFFF" '
                 f'stroke="{bord_hote}"/>', _scratch_texte(x + 6, yc, n[1], SCRATCH_CHAMP_TEXTE)]
            if n[2]:
                s.append(f'<path d="M {_f(x + w - 13)} {_f(yc - 2)} l 4 4 l 4 -4" fill="none" '
                         f'stroke="{SCRATCH_CHAMP_TEXTE}" stroke-width="1.5" stroke-linecap="round"/>')
            return s
        return w, _SC_H_CHAMP, d_carre

    enfants, cat = _scratch_surcharge(n[1], ctx["ou"])
    compose = any(e[0] not in ("texte", "icone") for e in enfants)
    if sorte == "rond":
        mots = _scratch_mots(enfants)
        if not compose and cat is None and (not enfants or _SC_NOMBRE.match(mots)):
            fond, bord, txt = "#FFFFFF", bord_hote, SCRATCH_CHAMP_TEXTE      # case a remplir
        else:
            cat = cat or _scratch_cat_rond(enfants, ctx)
            fond, bord = SCRATCH_CATEGORIES[cat]
            txt = _scratch_texte_bloc(fond)
        iw, ih, idessin = _scratch_suite(enfants, cat or hote, txt, ctx)
        h = _SC_H_CHAMP if not compose else ih + 6
        pg = 6 if not enfants or enfants[0][0] != "rond" and enfants[0][0] != "hexa" else 4
        pd = 6 if not enfants or enfants[-1][0] != "rond" and enfants[-1][0] != "hexa" else 4
        w = max(24, iw + pg + pd)

        def d_rond(x, yc):
            return ([f'<rect x="{_f(x)}" y="{_f(yc - h / 2)}" width="{_f(w)}" height="{_f(h)}" rx="{_f(h / 2)}" '
                     f'fill="{fond}" stroke="{bord}"/>'] + idessin(x + (w - iw) / 2 if not compose else x + pg, yc))
        return w, h, d_rond

    # hexagone (booleen)
    if not enfants:
        def d_vide(x, yc):
            return [_scratch_hexagone(x, yc, 34, _SC_H_CHAMP, bord_hote, bord_hote)]
        return 34, _SC_H_CHAMP, d_vide
    cat = cat or _scratch_cat_hexa(enfants)
    fond, bord = SCRATCH_CATEGORIES[cat]
    txt = _scratch_texte_bloc(fond)
    iw, ih, idessin = _scratch_suite(enfants, cat, txt, ctx)
    h = max(_SC_H_CHAMP, ih + 6)
    pg = h / 2 + 3 if enfants[0][0] in ("texte", "icone") else 7
    pd = h / 2 + 3 if enfants[-1][0] in ("texte", "icone") else 7
    w = iw + pg + pd

    def d_hexa(x, yc):
        return [_scratch_hexagone(x, yc, w, h, fond, bord)] + idessin(x + pg, yc)
    return w, h, d_hexa


def _scratch_hexagone(x, yc, w, h, fond, bord) -> str:
    m = h / 2
    pts = [(x, yc), (x + m, yc - m), (x + w - m, yc - m), (x + w, yc), (x + w - m, yc + m), (x + m, yc + m)]
    return (f'<polygon points="{" ".join(f"{_f(a)},{_f(b)}" for a, b in pts)}" fill="{fond}" '
            f'stroke="{bord}" stroke-linejoin="round"/>')


# --- Formes des blocs -------------------------------------------------------

def _sc_haut(x: float, y: float, w: float) -> str:
    """Bord du haut avec l'encoche, coin gauche compris, jusqu'au coin droit."""
    R = _SC_R
    return (f"M {_f(x)} {_f(y + R)} a {R} {R} 0 0 1 {R} {-R} H {_f(x + _SC_NX)} l 4 4 h 10 l 4 -4 "
            f"H {_f(x + w - R)} a {R} {R} 0 0 1 {R} {R} ")


def _sc_bas(x: float, y: float, fin: bool) -> str:
    """De la droite du bord du bas jusqu'au depart : ergot (sauf bloc de fin), coin, retour."""
    R = _SC_R
    ergot = "" if fin else f"H {_f(x + _SC_NX + 18)} l -4 4 h -10 l -4 -4 "
    return f"a {R} {R} 0 0 1 {-R} {R} {ergot}H {_f(x + R)} a {R} {R} 0 0 1 {-R} {-R} Z"


def _sc_chemin(d: str, cat: str) -> str:
    fond, bord = SCRATCH_CATEGORIES[cat]
    return f'<path d="{d}" fill="{fond}" stroke="{bord}" stroke-width="1" stroke-linejoin="round"/>'


# --- Lecture et controle des blocs ------------------------------------------

_SC_CLES_BLOC = {"cat", "texte", "corps", "sinon", "forme"}


def _scratch_lire(blocs, prof: int, tete: bool, ctx: dict, ou: str) -> list:
    if not isinstance(blocs, list):
        raise FigureInvalide(f"{ou} : liste de blocs attendue")
    lus, fin_vue = [], None
    for k, b in enumerate(blocs):
        ctx["nb"] += 1
        if ctx["nb"] > SCRATCH_BLOCS_MAX:
            raise FigureInvalide(f"programme : {SCRATCH_BLOCS_MAX} blocs au plus")
        if not isinstance(b, dict):
            raise FigureInvalide(f"{ou}, bloc {k + 1} : objet attendu")
        inconnues = set(b) - _SC_CLES_BLOC
        if inconnues:
            raise FigureInvalide(f"{ou}, bloc {k + 1} : cle(s) inconnue(s) {', '.join(sorted(inconnues))}")
        texte = b.get("texte")
        if not isinstance(texte, str) or not 1 <= len(texte.strip()) <= 80:
            raise FigureInvalide(f"{ou}, bloc {k + 1} : texte de 1 a 80 caracteres attendu")
        ici = f"{ou}, bloc « {texte} »"
        cat = b.get("cat")
        if cat not in SCRATCH_CATEGORIES:
            raise FigureInvalide(f"{ici} : categorie « {cat} » inconnue ; categories : "
                                 f"{', '.join(SCRATCH_CATEGORIES)}")
        forme = b.get("forme")
        if forme not in (None, "chapeau", "pile", "fin"):
            raise FigureInvalide(f"{ici} : forme \"chapeau\", \"pile\" ou \"fin\"")
        if fin_vue is not None:
            raise FigureInvalide(f"{ici} : aucun bloc ne peut suivre « {fin_vue} » (bloc de fin)")
        t = texte.strip().lower()
        en_tete = tete and k == 0
        definir = t.startswith("définir ")
        chapeau = forme == "chapeau" or (forme is None and (
            t.startswith("quand ") or definir or (en_tete and cat == "evenement")))
        if chapeau and not en_tete:
            raise FigureInvalide(f"{ici} : un chapeau ne se place qu'en tete d'un script")
        if "sinon" in b and "corps" not in b:
            raise FigureInvalide(f"{ici} : « sinon » sans « corps »")
        bloc = {"cat": cat, "texte": texte.strip(), "noeuds": _scratch_analyser(texte.strip(), ici)}
        if chapeau:
            if "corps" in b:
                raise FigureInvalide(f"{ici} : un chapeau n'a pas de corps")
            bloc["forme"] = "definir" if definir else "chapeau"
        elif "corps" in b:
            if prof + 1 > SCRATCH_PROFONDEUR_MAX:
                raise FigureInvalide(f"{ici} : plus de {SCRATCH_PROFONDEUR_MAX} blocs en C imbriques")
            bloc["forme"] = "c"
            bloc["fin"] = forme == "fin" or (forme is None and "indéfiniment" in t)
            bloc["corps"] = _scratch_lire(b["corps"], prof + 1, False, ctx, ici)
            if "sinon" in b:
                bloc["sinon"] = _scratch_lire(b["sinon"], prof + 1, False, ctx, ici + ", sinon")
        else:
            if forme is None and re.match(r"(si |répéter|pour )", t):
                raise FigureInvalide(f"{ici} : bloc en C sans « corps » (\"corps\": [] pour une bouche vide)")
            bloc["forme"] = "pile"
            bloc["fin"] = forme == "fin" or (forme is None and (
                (t.startswith("stop ") and "autres" not in t) or t.startswith("supprimer ce clone")))
        if bloc.get("fin"):
            fin_vue = texte.strip()
        lus.append(bloc)
    return lus


def _scratch_parametres(noeuds: list) -> set:
    """Noms des parametres d'un « définir » : ses reporteurs ronds simples."""
    return {_scratch_mots(n[1]) for n in noeuds
            if n[0] == "rond" and n[1] and not _SC_NOMBRE.match(_scratch_mots(n[1]))}


# --- Mise en page des blocs -------------------------------------------------

def _scratch_pile(blocs: list, x: float, y: float, ctx: dict) -> float:
    y0 = y
    for b in blocs:
        y += _scratch_bloc(b, x, y, ctx)
    return y - y0


def _scratch_bloc(b: dict, x: float, y: float, ctx: dict) -> float:
    cat, R = b["cat"], _SC_R
    txt = _scratch_texte_bloc(SCRATCH_CATEGORIES[cat][0])
    lw, lh, ldessin = _scratch_suite(b["noeuds"], cat, txt, ctx)
    hl = max(_SC_H_BLOC, lh + 10)
    corps = ctx["corps"]
    forme = b["forme"]
    if forme in ("chapeau", "definir"):
        bosse = _SC_CHAPEAU if forme == "chapeau" else 6
        w = max(lw + 2 * _SC_PAD, 100 if forme == "chapeau" else 70)
        h = bosse + hl
        if forme == "chapeau":
            k = bosse / 0.75
            d = (f"M {_f(x)} {_f(y + bosse)} c 20 {_f(-k)} 60 {_f(-k)} 80 0 H {_f(x + w - R)} "
                 f"a {R} {R} 0 0 1 {R} {R} ")
        else:
            Rd = 14
            d = (f"M {_f(x)} {_f(y + Rd)} a {Rd} {Rd} 0 0 1 {Rd} {-Rd} H {_f(x + w - Rd)} "
                 f"a {Rd} {Rd} 0 0 1 {Rd} {Rd} ")
        d += f"V {_f(y + h - R)} " + _sc_bas(x, y + h, False)
        corps.append(_sc_chemin(d, cat))
        _scratch_ligne(b, x, w, y + bosse + hl / 2, ldessin, ctx)
        return h
    if forme == "pile":
        w = max(lw + 2 * _SC_PAD, 46)
        corps.append(_sc_chemin(_sc_haut(x, y, w) + f"V {_f(y + hl - R)} " + _sc_bas(x, y + hl, b["fin"]), cat))
        _scratch_ligne(b, x, w, y + hl / 2, ldessin, ctx)
        return hl

    # bloc en C : le chemin passe sous les blocs interieurs, on le place d'abord
    w = max(lw + 2 * _SC_PAD, 80)
    rang = len(corps)
    corps.append("")
    _scratch_ligne(b, x, w, y + hl / 2, ldessin, ctx)
    xi = x + _SC_MUR
    d = _sc_haut(x, y, w)
    y1 = y + hl
    bouches = [b["corps"]] + ([b["sinon"]] if "sinon" in b else [])
    for i, interieur in enumerate(bouches):
        if i == 1:
            corps.append(_scratch_texte(x + _SC_PAD, y1 + _SC_SINON / 2, "sinon", txt))
            y1 += _SC_SINON
        hi = max(_SC_BOUCHE, _scratch_pile(interieur, xi, y1, ctx))
        y2 = y1 + hi
        d += (f"V {_f(y1 - R)} a {R} {R} 0 0 1 {-R} {R} H {_f(xi + _SC_NX + 18)} l -4 4 h -10 l -4 -4 "
              f"H {_f(xi + R)} a {R} {R} 0 0 0 {-R} {R} V {_f(y2 - R)} a {R} {R} 0 0 0 {R} {R} "
              f"H {_f(xi + _SC_NX)} l 4 4 h 10 l 4 -4 H {_f(x + w - R)} a {R} {R} 0 0 1 {R} {R} ")
        y1 = y2
    fin_y = y1 + _SC_BAS
    d += f"V {_f(fin_y - R)} " + _sc_bas(x, fin_y, b["fin"])
    corps[rang] = _sc_chemin(d, cat)
    ctx["droite"] = max(ctx["droite"], x + w)
    return fin_y - y


def _scratch_ligne(b: dict, x: float, w: float, yc: float, ldessin, ctx: dict) -> None:
    ctx["corps"].extend(ldessin(x + _SC_PAD, yc))
    ctx["numero"] += 1
    ctx["numeros"].append((ctx["numero"], yc, ctx["gouttiere_x"]))
    if x + w > ctx["droite"]:
        ctx["droite"] = x + w
    if x + w > ctx["plus_large"][0]:
        ctx["plus_large"] = (x + w, b["texte"])


# --- Texte alternatif -------------------------------------------------------

_SC_NOMS_COULEURS = {"noir": (0, 0, 0), "blanc": (255, 255, 255), "gris": (128, 128, 128),
                     "rouge": (230, 0, 0), "vert": (0, 160, 0), "bleu": (0, 70, 255),
                     "jaune": (255, 220, 0), "orange": (255, 140, 0), "violet": (140, 40, 200),
                     "rose": (255, 120, 190), "marron": (130, 70, 20), "bleu clair": (100, 200, 255)}


def _nom_couleur(hexa: str) -> str:
    r, g, b = (int(hexa[i:i + 2], 16) for i in (1, 3, 5))
    return min(_SC_NOMS_COULEURS, key=lambda n: sum((u - v) ** 2 for u, v in zip(_SC_NOMS_COULEURS[n], (r, g, b))))


def _scratch_dit(noeuds: list, dans_champ: bool = False) -> str:
    morceaux = []
    for n in noeuds:
        if n[0] == "texte":
            # « * » et « / » lus « astérisque » et « barre oblique » : on ecrit × et ÷.
            morceaux.append({"*": "×", "/": "÷"}.get(n[1], _SC_SURCHARGE.sub("", n[1])))
        elif n[0] == "icone":
            morceaux.append({"drapeau": "le drapeau vert", "droite": "à droite", "gauche": "à gauche"}[n[1]])
        elif n[0] == "carre":
            morceaux.append(n[1] or "…")
        elif n[0] == "couleur":
            morceaux.append(_nom_couleur(n[1]))
        else:
            t = _scratch_dit(n[1], True)
            if not t:
                t = "…"
            elif dans_champ and any(e[0] in ("rond", "hexa") for e in n[1]):
                t = f"({t})"
            morceaux.append(t)
    return " ".join(m for m in morceaux if m).strip()


def _scratch_alt(scripts: list, titres: list, numeros: bool) -> str:
    lignes, compteur = ["Programme Scratch."], [0]

    def ajouter(texte: str, marge: int, numero: bool) -> None:
        if numero:
            compteur[0] += 1
            if numeros:
                texte = f"ligne {compteur[0]} : {texte}"
        if not texte.endswith((":", "?", "!", ".", "…")):
            texte += "."
        lignes.append("  " * marge + texte)

    def pile(blocs: list, marge: int) -> None:
        for b in blocs:
            dit = _scratch_dit(b["noeuds"])
            if b["forme"] != "c":
                ajouter(dit, marge, True)
                continue
            ajouter(dit + " :", marge, True)
            pile(b["corps"], marge + 1)
            if "sinon" in b:
                ajouter("sinon :", marge, False)
                pile(b["sinon"], marge + 1)
            t = b["texte"].lower()
            ajouter("fin de la boucle" if t.startswith(("répéter", "pour")) else
                    "fin du si" if t.startswith("si ") else "fin du bloc", marge, False)

    for i, (s, titre) in enumerate(zip(scripts, titres)):
        if len(scripts) > 1 or titre:
            lignes.append(f"{titre or f'Script {i + 1}'} :")
        pile(s, 1 if (len(scripts) > 1 or titre) else 0)
    # Un nombre negatif s'ecrit avec le signe moins (lu « moins 2 »), pas avec le
    # trait d'union que Scratch affiche (lu « tiret 2 ») ; une soustraction
    # « a - 2 » garde son espace et n'est pas touchee (relecteur du lot C de Q).
    return re.sub(r"(?<![\w)])-(?=\d)", "−", "\n".join(lignes))


def _scratch(p: dict) -> tuple[str, str]:
    """Programme Scratch 3 en blocs empiles (domaine Q « Programmation »).

    params :
      scripts      liste de 1 a 4 scripts : {"blocs": [...], "titre": "Lutin"
                   (facultatif, 24 caracteres au plus, ecrit au-dessus)}
      disposition  "colonne" (defaut : scripts l'un sous l'autre) ou "ligne"
                   (cote a cote, si la largeur le permet)
      numeros      true : numerote les blocs a gauche, de haut en bas, a la
                   suite d'un script a l'autre (« quelle ligne modifier ? »)

    Un bloc : {"cat": categorie, "texte": "avancer de (10) pas",
               "corps": [blocs] (bloc en C), "sinon": [blocs] (deuxieme bouche),
               "forme": "chapeau" | "pile" | "fin" (facultatif, force la forme)}
      cat     mouvement, apparence, son, evenement, controle, capteurs,
              operateurs, variables, listes, stylo, mes_blocs (couleurs de Scratch 3)
      texte   champs ecrits comme dans scratchblocks :
                (50)            case nombre (ovale blanc) ; (x) reporteur colore ;
                                ((x) + (1)) reporteur operateur
                [Bonjour]       case texte (rectangle blanc) ; [espace v] menu
                <(x) > (3)>     booleen (hexagone) ; <> case booleenne vide ;
                                « < » et « > » entoures d'espaces sont du texte
                [drapeau]       drapeau vert ; [#ff0000] case couleur ;
                ↻ ↺             fleches de rotation dessinees
                (x :: variables) categorie forcee d'un reporteur ou d'un booleen
              La categorie d'un reporteur est devinee : nombre -> case blanche ;
              compose ou avec un operateur -> operateurs ; abscisse x, reponse...
              -> leur categorie ; parametre d'un « définir » -> mes_blocs ;
              sinon variables. Un booleen finissant par « ? » -> capteurs.

    Formes : chapeau pour le premier bloc d'un script s'il est de categorie
    evenement ou commence par « quand » ; chapeau arrondi pour « définir » ;
    bloc en C si "corps" ; bloc de fin (rien dessous) pour « stop tout »,
    « stop ce script », « supprimer ce clone », « répéter indéfiniment ».

    Refus : categorie inconnue ; plus de 3 blocs en C imbriques ; chapeau
    ailleurs qu'en tete ; bloc apres un bloc de fin ; parenthese, crochet ou
    chevron mal ferme ; « si », « répéter », « pour » sans "corps" ; plus de
    40 blocs ; programme plus large que 340 px (illisible a 360 px).
    """
    scripts = p.get("scripts")
    if not isinstance(scripts, list) or not 1 <= len(scripts) <= 4:
        raise FigureInvalide("scripts : liste de 1 a 4 scripts")
    inconnues = set(p) - {"scripts", "disposition", "numeros"}
    if inconnues:
        raise FigureInvalide(f"params : cle(s) inconnue(s) {', '.join(sorted(inconnues))}")
    disposition = p.get("disposition", "colonne")
    if disposition not in ("colonne", "ligne"):
        raise FigureInvalide("disposition : \"colonne\" ou \"ligne\"")
    numeros = p.get("numeros", False)
    if not isinstance(numeros, bool):
        raise FigureInvalide("numeros : true ou false")

    ctx = {"nb": 0, "parametres": set(), "corps": [], "numeros": [], "numero": 0,
           "droite": 0.0, "plus_large": (0.0, ""), "gouttiere_x": 0.0, "ou": "programme"}
    lus, titres = [], []
    for i, s in enumerate(scripts):
        ou = f"script {i + 1}"
        if not isinstance(s, dict) or set(s) - {"blocs", "titre"}:
            raise FigureInvalide(f"{ou} : objet {{\"blocs\": [...], \"titre\": ...}} attendu")
        titre = s.get("titre")
        if titre is not None and (not isinstance(titre, str) or not 1 <= len(titre) <= 24):
            raise FigureInvalide(f"{ou} : titre de 1 a 24 caracteres")
        if not isinstance(s.get("blocs"), list) or not s["blocs"]:
            raise FigureInvalide(f"{ou} : au moins un bloc")
        blocs = _scratch_lire(s["blocs"], 0, True, ctx, ou)
        if blocs[0]["forme"] == "definir":
            ctx["parametres"] |= _scratch_parametres(blocs[0]["noeuds"])
        lus.append(blocs)
        titres.append(titre)

    total = sum(1 for _ in _scratch_tous(lus))
    gouttiere = _largeur_police(str(total), 12) + 10 if numeros else 0
    M = _SC_MARGE
    x, y, bas = M, M, M
    for blocs, titre in zip(lus, titres):
        haut = y
        if titre:
            ctx["corps"].append(_texte(x, y + 13, titre, 13, ancre="start", gras=True))
            ctx["droite"] = max(ctx["droite"], x + _largeur_police(titre, 13) * 1.05)
            haut += 20
        ctx["gouttiere_x"] = x + gouttiere - 6
        h = _scratch_pile(blocs, x + gouttiere, haut, ctx) + 4
        bas = max(bas, haut + h)
        if disposition == "colonne":
            y = haut + h + 16
        else:
            x = ctx["droite"] + 20
    if numeros:
        for n, yc, xg in ctx["numeros"]:
            ctx["corps"].append(_texte(xg, yc + 4, str(n), 12, ancre="end"))
    largeur = ctx["droite"] - M
    if largeur > SCRATCH_LARGEUR_MAX:
        raise FigureInvalide(f"programme trop large : {largeur:.0f} px ({SCRATCH_LARGEUR_MAX} au plus) ; "
                             f"bloc le plus large : « {ctx['plus_large'][1]} »")
    alt = _scratch_alt(lus, titres, numeros)
    return _svg(round(ctx["droite"] + M), round(bas + M), ctx["corps"], alt), alt


def _scratch_tous(scripts: list):
    for blocs in scripts:
        yield from _scratch_tous_pile(blocs)


def _scratch_tous_pile(blocs: list):
    for b in blocs:
        yield b
        if b["forme"] == "c":
            yield from _scratch_tous_pile(b["corps"])
            yield from _scratch_tous_pile(b.get("sinon", []))


# ---------------------------------------------------------------------------
#  Cercle trigonometrique (1re, etape 15 : I003, I004, I007, I021)
# ---------------------------------------------------------------------------
# Programme de 1re : « Cercle trigonométrique. Longueur d'arc. Radian. Enroulement
# de la droite sur le cercle trigonométrique. Image d'un réel. » Le cartographe
# (rapport §8, figure 1) : points images des multiples de π/6 et π/4, pointillés
# vers les axes en decouverte et corrige seulement, jamais de coordonnee ni de
# valeur demandee ecrite, texte alternatif compris.

CT_DENOMINATEURS = (1, 2, 3, 4, 6)
CT_NOM = re.compile(r"^[A-HK-NP-Z][A-Za-z0-9'′]{0,2}$")
CT_TAILLE = 15


def _angle_pi(v, quoi: str) -> Fraction:
    """Angle en multiple de π : 1/3 pour π/3, "-5/6" pour −5π/6."""
    if isinstance(v, bool) or not isinstance(v, (int, str)):
        raise FigureInvalide(f"{quoi} : angle en fraction de π (\"1/3\" pour π/3, \"-5/6\", 2)")
    try:
        f = Fraction(str(v).replace(chr(0x2212), "-").replace(" ", ""))
    except (ValueError, ZeroDivisionError):
        raise FigureInvalide(f"{quoi} : angle « {v} » illisible (\"1/3\" pour π/3)")
    if f.denominator not in CT_DENOMINATEURS:
        raise FigureInvalide(f"{quoi} : multiple de π/6 ou de π/4 seulement (dénominateur 1, 2, 3, 4 ou 6)")
    if abs(f) > 4:
        raise FigureInvalide(f"{quoi} : angle entre −4π et 4π")
    return f


def _angle_texte(f: Fraction) -> str:
    if f == 0:
        return "0"
    n, d = abs(f.numerator), f.denominator
    t = ("π" if n == 1 else f"{n}π") + ("" if d == 1 else f"/{d}")
    return (chr(0x2212) if f < 0 else "") + t


def _cercle_trigo(p: dict) -> tuple[str, str]:
    """Cercle trigonometrique dans un repere orthonorme.

    params :
      points        [{"nom": "M", "angle": "1/3", "angle_ecrit": false}, ...]
                    (8 au plus ; angle en fraction de π, multiple de π/6 ou
                    π/4 ; "angle_ecrit" ecrit l'angle pres du point, seulement
                    quand c'est une donnee)
      projections   noms des points dont on trace les pointilles vers les axes
                    (decouverte et corrige ; aucune valeur ecrite)
      rayons        noms des points relies a O
      arcs          noms des points : arc oriente de I vers le point (un tour
                    au plus), sans valeur
      graduations   "aucune" (defaut), "pi_sur_4", "pi_sur_6" ou "toutes" :
                    petits traits sur le cercle, sans texte
    """
    c_x, c_y, R = 164.0, 150.0, 110.0
    W, H = LARGEUR_UTILE, 300

    def pos(theta: float, r: float = R) -> tuple[float, float]:
        return c_x + r * math.cos(theta), c_y - r * math.sin(theta)

    brutes = p.get("points", [])
    if not isinstance(brutes, list) or not 1 <= len(brutes) <= 8:
        raise FigureInvalide("points : liste de 1 à 8 points")
    pts, vus, positions = {}, set(), {}
    for k, q in enumerate(brutes):
        if not isinstance(q, dict):
            raise FigureInvalide("points : {\"nom\": \"M\", \"angle\": \"1/3\"}")
        nom = str(q.get("nom", ""))
        if not CT_NOM.match(nom):
            raise FigureInvalide(f"point {k + 1} : nom « {nom} » (une capitale, sauf O, I et J, puis 2 caractères au plus)")
        if nom in vus:
            raise FigureInvalide(f"point {nom} : nom en double")
        vus.add(nom)
        f = _angle_pi(q.get("angle"), f"point {nom}")
        reduit = f % 2
        if reduit == 0:
            raise FigureInvalide(f"point {nom} : c'est le point I, déjà nommé")
        if reduit == Fraction(1, 2):
            raise FigureInvalide(f"point {nom} : c'est le point J, déjà nommé")
        if reduit in positions:
            raise FigureInvalide(f"points {positions[reduit]} et {nom} : même point du cercle")
        positions[reduit] = nom
        pts[nom] = {"angle": f, "theta": float(f) * math.pi, "ecrit": bool(q.get("angle_ecrit"))}

    def noms_de(cle: str) -> list[str]:
        v = p.get(cle, [])
        if not isinstance(v, list) or any(n not in pts for n in v):
            raise FigureInvalide(f"{cle} : liste de noms de points de la figure")
        return v
    projections, rayons, arcs = noms_de("projections"), noms_de("rayons"), noms_de("arcs")
    if len(arcs) > 3:
        raise FigureInvalide("arcs : 3 au plus")
    for n in arcs:
        if abs(pts[n]["angle"]) > 2:
            raise FigureInvalide(f"arc vers {n} : un tour au plus (angle entre −2π et 2π)")
    grad = p.get("graduations", "aucune")
    pas_grad = {"aucune": [], "pi_sur_4": [4], "pi_sur_6": [6], "toutes": [4, 6]}
    if grad not in pas_grad:
        raise FigureInvalide("graduations : \"aucune\", \"pi_sur_4\", \"pi_sur_6\" ou \"toutes\"")

    corps = []
    # Axes, fleches, cercle.
    m = R + 26
    corps.append(_ligne(c_x - m, c_y, c_x + m, c_y, epaisseur=1.3))
    corps.append(_ligne(c_x, c_y + m, c_x, c_y - m, epaisseur=1.3))
    corps.append(f'<path d="M{c_x + m + 6:.1f},{c_y:.1f} l-9,-4.5 v9 z" fill="{TRAIT}"/>')
    corps.append(f'<path d="M{c_x:.1f},{c_y - m - 6:.1f} l-4.5,9 h9 z" fill="{TRAIT}"/>')
    corps.append(f'<circle cx="{c_x}" cy="{c_y}" r="{R}" fill="none" stroke="{TRAIT}" stroke-width="2"/>')
    graduees = set()
    for d in pas_grad[grad]:
        for i in range(2 * d):
            graduees.add(Fraction(i, d))
    for g in sorted(graduees):
        th = float(g) * math.pi
        (xa, ya), (xb, yb) = pos(th, R - 5), pos(th, R + 5)
        corps.append(_ligne(xa, ya, xb, yb, epaisseur=1.3))
    # Pointilles vers les axes, rayons, arcs.
    for n in projections:
        x, y = pos(pts[n]["theta"])
        for xb, yb in ((x, c_y), (c_x, y)):
            if abs(xb - x) + abs(yb - y) > 1:
                corps.append(f'<line x1="{x:.1f}" y1="{y:.1f}" x2="{xb:.1f}" y2="{yb:.1f}" stroke="{ACCENT}" '
                             f'stroke-width="1.4" stroke-dasharray="4 3"/>')
    for n in rayons:
        x, y = pos(pts[n]["theta"])
        corps.append(_ligne(c_x, c_y, x, y, couleur=ACCENT, epaisseur=1.6))
    for i, n in enumerate(arcs):
        th = pts[n]["theta"]
        ra = 42 + 12 * i          # au-dela du nom de O (a 31 px du centre au plus)
        pas = 48
        chemin = " ".join(f"{'M' if k == 0 else 'L'}{pos(th * k / pas, ra)[0]:.1f},{pos(th * k / pas, ra)[1]:.1f}"
                          for k in range(pas + 1))
        corps.append(f'<path d="{chemin}" fill="none" stroke="#c2410c" stroke-width="1.6"/>')
        # Pointe tangente a l'arc, dans le sens de parcours.
        xe, ye = pos(th, ra)
        sens = 1 if th > 0 else -1
        tx, ty = -math.sin(th) * sens, -math.cos(th) * sens
        nx, ny = -ty, tx
        corps.append(f'<path d="M{xe + 2 * tx:.1f},{ye + 2 * ty:.1f} L{xe - 7 * tx + 3.5 * nx:.1f},'
                     f'{ye - 7 * ty + 3.5 * ny:.1f} L{xe - 7 * tx - 3.5 * nx:.1f},{ye - 7 * ty - 3.5 * ny:.1f} z" '
                     f'fill="#c2410c"/>')
    # O, I, J puis les points et leurs noms, places hors du cercle.
    # Le nom de O va dans le premier quart qu'aucun rayon ne traverse.
    quarts = [(-3, c_x - 9, c_y + 19, "end"), (-1, c_x + 9, c_y + 19, "start"),
              (3, c_x - 9, c_y - 7, "end"), (1, c_x + 9, c_y - 7, "start")]
    libres = [q for q in quarts
              if all(abs((pts[n]["theta"] - q[0] * math.pi / 4 + math.pi) % (2 * math.pi) - math.pi) >= math.pi / 6
                     for n in rayons)]
    if not libres:
        raise FigureInvalide("rayons : chaque quart est traversé par un rayon, le nom de O ne se place plus")
    _, ox, oy, oa = libres[0]
    etiquettes = [("O", ox, oy, oa), ("I", c_x + R + 5, c_y + 19, "start"),
                  ("J", c_x - 9, c_y - R - 5, "end")]
    for t, x, y, a in etiquettes:
        corps.append(_texte_detoure(x, y, t, CT_TAILLE, a))
    for xp, yp in (pos(0), pos(math.pi / 2)):
        corps.append(f'<circle cx="{xp:.1f}" cy="{yp:.1f}" r="3.5" fill="{TRAIT}"/>')
    boites = [(x - (12 if a == "end" else 0), y - 15, 12, 18) for _, x, y, a in etiquettes]

    def placer(t: str, x: float, y: float, quoi: str):
        w = _largeur_texte(t, CT_TAILLE)
        b = (x - w / 2, y - 15, w, 18)
        if b[0] < 2 or b[0] + w > W - 2 or b[1] < 2 or b[1] + 18 > H - 2:
            raise FigureInvalide(f"{quoi} : sort de la figure")
        for o in boites:
            if b[0] < o[0] + o[2] + 2 and o[0] < b[0] + w + 2 and b[1] < o[1] + o[3] and o[1] < b[1] + 18:
                raise FigureInvalide(f"{quoi} : texte trop proche d'un autre ; écarter les points")
        boites.append(b)
        corps.append(_texte_detoure(x, y, t, CT_TAILLE))
    for n, q in pts.items():
        x, y = pos(q["theta"])
        corps.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="4" fill="{ACCENT}"/>')
        reduit = q["angle"] % 2
        w = _largeur_texte(n, CT_TAILLE)
        # Sur un axe, le nom se met a cote, comme I et J, pour que l'axe ne le
        # traverse pas.
        if reduit == 1:
            xn, yn = c_x - R - 5 - w / 2, c_y + 19
        elif reduit == Fraction(3, 2):
            xn, yn = c_x - 9 - w / 2, c_y + R + 19
        else:
            xn, yn = pos(q["theta"], R + 17)
            yn += 5
        placer(n, xn, yn, f"nom de {n}")
    for n, q in pts.items():
        if q["ecrit"]:
            xa, ya = pos(q["theta"], R - 30)
            placer(_angle_texte(q["angle"]), xa, ya + 5, f"angle de {n}")
    alt = "Cercle trigonométrique de centre O, avec les points I et J sur les axes ; "
    alt += ("point " if len(pts) == 1 else "points ") + ", ".join(pts) + " sur le cercle"
    ecrits = [f"{n} ({_angle_texte(q['angle'])})" for n, q in pts.items() if q["ecrit"]]
    if ecrits:
        alt += " ; angle écrit pour " + ", ".join(ecrits)
    if projections:
        alt += " ; pointillés de " + ", ".join(projections) + " vers les deux axes"
    if arcs:
        alt += " ; arc orienté de I vers " + ", ".join(arcs)
    return _svg(W, H, corps, alt), alt


GENERATEURS = {
    "cercle_trigo": _cercle_trigo,
    "demi_droite": _demi_droite,
    "droite_graduee": _droite_graduee,
    "repere": _repere,
    "tableau_variations": _tableau_variations,
    "tableau_signes": _tableau_signes,
    "regle": _regle,
    "horloge": _horloge,
    "quadrillage": _quadrillage,
    "partage": _partage,
    "bandes": _bandes,
    "modele_barres": _modele_barres,
    "monnaie": _monnaie,
    "geometrie": _geometrie,
    "rapporteur": _rapporteur,
    "solide": _solide,
    "cubes": _cubes,
    "diagramme_barres": _diagramme_barres,
    "histogramme": _histogramme,
    "diagramme_circulaire": _diagramme_circulaire,
    "arbre": _arbre,
    "boite_moustaches": _boite_moustaches,
    "planisphere": _planisphere,
    "scratch": _scratch,
}


# ---------------------------------------------------------------------------
#  API
# ---------------------------------------------------------------------------

def rendre(spec: dict) -> str:
    """SVG d'une description. Leve FigureInvalide si elle ne peut pas etre dessinee."""
    if not isinstance(spec, dict):
        raise FigureInvalide("description : objet JSON attendu")
    t = spec.get("type")
    if t not in GENERATEURS:
        raise FigureInvalide(f"type « {t} » inconnu ; types : {', '.join(GENERATEURS)}")
    params = spec.get("params", {})
    if not isinstance(params, dict):
        raise FigureInvalide("params : objet attendu")
    svg, alt_auto = GENERATEURS[t](params)
    alt = spec.get("alt")
    if alt:
        # re.S : le titre automatique d'un programme `scratch` tient sur plusieurs
        # lignes, et sans lui le texte alternatif pose a la main n'etait jamais
        # applique (constate au lot C du domaine Q). La fonction de remplacement
        # evite qu'un antislash du texte soit lu comme une reference de groupe.
        titre = f"<title>{_echapper(str(alt))}</title>"
        svg = re.sub(r"<title>.*?</title>", lambda _m: titre, svg, count=1, flags=re.S)
    return svg


def dossiers_figures(racine_contenu: Path) -> list[Path]:
    """Dossiers ou chercher les descriptions : celui du contenu, plus ceux de
    MATH_EDU_FIGURES_EXTRA (separes par os.pathsep), pour valider un lot.
    Ceux du lot passent d'abord : un exercice repris (merge_lot --remplacer)
    est valide avec sa nouvelle figure, pas avec l'ancienne de la banque."""
    import os
    dossiers = [Path(d) for d in os.environ.get("MATH_EDU_FIGURES_EXTRA", "").split(os.pathsep) if d]
    return dossiers + [Path(racine_contenu) / "figures"]


def trouver(ref: str, dossiers: list[Path]) -> Path:
    """Fichier de description d'une reference "figures/<nom>"."""
    if not isinstance(ref, str) or not ref.startswith("figures/"):
        raise FigureInvalide(f"image « {ref} » : la reference doit etre \"figures/<nom>\"")
    nom = ref[len("figures/"):]
    if not NOM_FIGURE.match(nom):
        raise FigureInvalide(f"image « {ref} » : nom de figure invalide (lettres, chiffres, - et _)")
    for d in dossiers:
        f = d / f"{nom}.json"
        if f.is_file():
            return f
    raise FigureInvalide(f"image « {ref} » : description introuvable ({nom}.json)")


def svg_de_reference(ref: str, dossiers: list[Path]) -> str:
    spec = json.loads(trouver(ref, dossiers).read_text(encoding="utf-8"))
    return rendre(spec)


def main() -> int:
    if len(sys.argv) >= 3 and sys.argv[1] == "rendre":
        spec = json.loads(Path(sys.argv[2]).read_text(encoding="utf-8"))
        svg = rendre(spec)
        if "-o" in sys.argv:
            Path(sys.argv[sys.argv.index("-o") + 1]).write_text(svg, encoding="utf-8")
        else:
            print(svg)
        return 0
    if len(sys.argv) == 4 and sys.argv[1] == "apercu":
        src, dst = Path(sys.argv[2]), Path(sys.argv[3])
        dst.mkdir(parents=True, exist_ok=True)
        erreurs = 0
        for f in sorted(src.glob("*.json")):
            try:
                (dst / f"{f.stem}.svg").write_text(rendre(json.loads(f.read_text(encoding="utf-8"))), encoding="utf-8")
            except (FigureInvalide, json.JSONDecodeError) as exc:
                erreurs += 1
                print(f"{f.name} : {exc}")
        print(f"{len(list(src.glob('*.json'))) - erreurs} figure(s) rendue(s) dans {dst}, {erreurs} erreur(s)")
        return 1 if erreurs else 0
    print(__doc__)
    return 1


if __name__ == "__main__":
    raise SystemExit(main())
