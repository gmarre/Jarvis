r"""
Tests des controles ajoutes au validateur en L0a (lycee) :
  - toute formule compile sous KaTeX (check_formules_katex, verif_katex.mjs) ;
  - notations du lycee (NOTATIONS_LYCEE : plancher de classe, puis DAG).
Et ceux de l'etape A7 (_travail/A7_pedagogies/format.md, §4) : « Voir autrement »
des cartes (check_autrement), etiquette methode (check_methodes), figure
modele_barres, figures des explications a la publication (cartes_avec_figures).

Chaque controle est essaye sur un piege ET sur un texte sain : un controle
qui refuse tout est aussi inutile qu'un controle qui laisse tout passer.

Lancer depuis « Math Education » (Node et `npm install` de l'application
sont necessaires au controle KaTeX) :
    .venv\Scripts\python.exe -m unittest discover -s scripts -p "test_*.py"
"""

from __future__ import annotations

import sys
import unittest
from pathlib import Path
from unittest import mock

sys.path.insert(0, str(Path(__file__).resolve().parent))
import validate_content as v  # noqa: E402


def zone(texte: str, rendu: str = "bloc", lieu: str = "Z") -> dict:
    return {"lieu": lieu, "texte": texte, "rendu": rendu}


class FormulesKatex(unittest.TestCase):
    def cassees(self, *zones: dict) -> list[str]:
        return [c["formule"] for c in v.verifier_formules(list(zones))[1]]

    def test_formules_saines(self):
        n, cassees = v.verifier_formules([zone(
            r"$P_A(B) = \dfrac{P(A \cap B)}{P(A)}$, $\mathbb{R}$, $\|\vec u\|$, $n!$, $u_{n+1}$, "
            r"$f'(x)$, $\lim_{x \to +\infty} \mathrm{e}^{-x} = 0$, $\binom{5}{2}$, $\ln(x)$, "
            r"$\sum_{k=1}^{n} k$, $$\int_0^1 x\,\mathrm{d}x = \frac{1}{2}$$")])
        self.assertEqual(n, 11)
        self.assertEqual(cassees, [])

    def test_formules_cassees(self):
        self.assertEqual(self.cassees(zone(r"Calcule $\frac{1}{2$.")), [r"\frac{1}{2"])
        self.assertEqual(self.cassees(zone(r"$\limite_{x}$ et $x^2$")), [r"\limite_{x}"])
        self.assertEqual(self.cassees(zone(r"$\left( x$", "ligne")), [r"\left( x"])
        self.assertEqual(self.cassees(zone(r"$$\sum_{k=1}^{n$$")), [r"\sum_{k=1}^{n"])

    def test_formule_en_gras(self):
        # RichText rend le gras recursivement : la formule qu'il contient compte.
        self.assertEqual(self.cassees(zone(r"**$\sqrt{$**")), [r"\sqrt{"])

    def test_bloc_de_code_ignore(self):
        # Un programme Python a lire n'est pas du KaTeX (blocsDeCode.ts).
        texte = "Lis :\n```python\nprint('$\\frac{$')\n```\nFin $x$."
        n, cassees = v.verifier_formules([zone(texte)])
        self.assertEqual((n, cassees), (1, []))

    def test_dollar_isole(self):
        # Un $ sans partenaire dans son paragraphe s'affiche tel quel.
        self.assertEqual(len(self.cassees(zone("Un $x\n\nsur deux$ paragraphes."))), 2)
        self.assertEqual(len(self.cassees(zone("Il coûte 5 $."))), 1)

    def test_carte_mentale(self):
        # Une carte se lit ligne par ligne, sans formule $$...$$ (mindmapTree.ts).
        self.assertEqual(self.cassees(zone("# Titre\n## $\\ln(x)$ et $\\frac{1}$", "carte")), [r"\frac{1}"])
        self.assertTrue(self.cassees(zone("## $$x$$", "carte")))
        self.assertFalse(self.cassees(zone("## $$x$$", "bloc")))

    def test_zones_lues(self):
        ex = {"id": "EX-1", "statement": "a", "hint": "b", "solution_steps": ["c"],
              "choices": [{"key": "A", "text": "d", "misconception": "e"}], "answer": {"value": "f"}}
        cartes = {"mindmaps": [{"id": "MM-1", "title": "g", "markdown": "# h"}]}
        defis = {"flashcards": [{"id": "FC-1", "recto": "i", "verso": "j"}]}
        sup = {"super": [{"id": "SX-1", "contexte": "k", "questions": [
            {"key": "q1", "statement": "l", "solution_steps": [], "answer": {"value": 3}}]}]}
        textes = {z["texte"]: z["rendu"] for z in v.zones_katex({"exercises": [ex]}, cartes, defis, sup)}
        self.assertEqual(textes, {"a": "bloc", "b": "bloc", "c": "bloc", "d": "ligne", "e": "bloc",
                                  "f": "ligne", "g": "carte", "# h": "carte", "i": "bloc", "j": "bloc",
                                  "k": "bloc", "l": "bloc"})

    def test_sans_node_le_controle_echoue(self):
        # Jamais d'echec silencieux : sans Node, le validateur le dit.
        v.errors.clear()
        with mock.patch.object(v, "_node", return_value=None):
            v.check_formules_katex({"exercises": []}, None, None, None)
        self.assertEqual(len(v.errors), 1)
        self.assertIn("controle impossible", v.errors[0])
        v.errors.clear()


class MotifsLycee(unittest.TestCase):
    """Chaque motif reconnait la notation et laisse passer ses sosies du college."""

    CAS = {
        "reels": ([r"$x \in \mathbb{R}$", "ℝ", r"$\mathbb R$", r"$\R$", r"$\reals$"],
                  ["R est un point", r"$\Rightarrow$", "la droite (RS)", "ℤ", r"$\mathbb{Q}$"]),
        "entiers_decimaux": ([r"$\N$", "ℤ", "𝔻", r"$\mathbb{N}$", r"$\mathbb Z$"],
                             ["ℝ", "N est un point", r"$\Nu$", "la droite (NZ)"]),
        "rationnels": (["ℚ", r"$\mathbb{Q}$", r"$\Q$"], ["ℝ", "Q est un point", r"$\Qquad$"]),
        "infini": ([r"$]2 ; +\infty[$", "+∞"], [r"$\int_0^1$", "infiniment"]),
        "intervalle_numerique": (["[2 ; 5[", r"$]-\infty ; 1]$", "]−3,5 ; 4]", r"$\left[ \frac{1}{2} ; 3 \right]$",
                                  "[−√5 ; √5]", r"$[0 ; \pi]$", "]1;+∞["],
                                 ["le segment [AB]", "[2, 3]", "(2 ; 3)", "A(1 ; 2)", "[AB] ; [CD]",
                                  "S = {2 ; 5}"]),
        "valeur_absolue": (["|−6,5|", "$|x - 3|$", "|a − b|", r"$\lvert x \rvert$", r"$\left| x \right|$",
                            "$|x|$", r"$|\sqrt{2} - 2|$"],
                           [r"$\|\vec u\|$", "‖u‖", r"$\begin{array}{c|c|c}$", "u|v", "x | y"]),
        "appartenance": ([r"$x \in I$", "x ∈ ℝ", r"$A \subset B$", r"$3 \notin E$"],
                         [r"$\infty$", r"$\int$", r"$\sin x$", "dans"]),
        "norme": ([r"$\|\vec u\|$", "‖u‖", r"$\lVert u \rVert$"], ["|x|", r"$\vert$"]),
        "determinant": ([r"$\det(\vec u, \vec v)$", "det(u⃗, v⃗) = 0", "det (AB, AC)"],
                        ["le déterminant", "en détail", r"$\detokenize$", "codet(x)", "Det"]),
        "proba_cond": ([r"$P_A(B)$", r"$P_{B}(A)$", r"$P_{\overline{A}}(B)$"], ["P(A)", r"$P(A \cap B)$", "$x_A$"]),
        # Etape 14 (2nde) : Card(A), Python, ses boucles et le hasard.
        "cardinal": (["Card(A)", r"$\mathrm{Card}(\Omega)$", "Card (B)"], ["une carte", "Cardinal", "Cardiff (A)"]),
        "python": (["```python\nx = 3\n```", "print(x)", "def f(x):"], ["imprimer", "le défi", "un programme"]),
        "boucle_for": (["for i in range(5):", "for k in range(1, n + 1)"], ["for i in L", "pour i allant de 1 à 5"]),
        "boucle_while": (["while x < 10:", "while n > 0 :"], ["tant que", "awhile"]),
        "aleatoire": (["randint(1, 6)", "from random import randint", "random()"], ["au hasard", "aléatoire"]),
        "suite": ([r"$u_n$", r"$u_{n+1}$", r"$v_0 = 3$", "uₙ"], ["$x_1$", "$y_A$", "un nombre"]),
        "derivee": (["$f'(x)$", "$g'(2)$", r"$f^{\prime}$", "$F'(x) = f(x)$", "f′(a)"],
                    ["l'aire", "qu'il", "d'un", "$A'B'$", "[G'H']", "G' est l'image de G"]),
        "limite": ([r"$\lim_{x \to 0}$", "lim f"], ["la limite", "limité", "illimité"]),
        "exponentielle": ([r"$e^{x}$", r"$\mathrm{e}^{2x}$", "$e^{-x}$", "exp(x)", r"$\exp(1)$", "e^x"],
                          ["$e^{2}$", "$e^2$", "une exponentielle ?", "$de^2$"]),
        "factorielle": (["$n!$", "$5!$", "$(n+1)!$", "k!"],
                        ["Bravo !", "Gagné 3 !", "if x != 3:", "Super!"]),
        "logarithme": ([r"$\ln(x)$", "ln 2", "ln(x)"], ["un lnombre", "kiln"]),
        "integrale": ([r"$\int_0^1 f$", "∫", r"$\iint$"], [r"$\infty$", r"$\in$", "intégrer"]),
        "somme": ([r"$\sum_{k=1}^n$", "∑", "Σ"], ["σ", "la somme"]),
        "binomial": ([r"$\binom{5}{2}$", r"$\dbinom{n}{k}$"], ["binomiale", "loi binomiale"]),
        # Etape 15 (1re) : produit scalaire, variables aleatoires, exposants reels, listes Python.
        "produit_scalaire": (["u⃗ · v⃗", "AB⃗ ⋅ AC⃗", r"$\vec u \cdot \vec v$"], ["3 · 4", "A · B", "le produit"]),
        "esperance": (["E(X)", "E(Y)²", "E(X) = 2"], ["E(A)", "P_E(B)", "E est un point"]),
        "variance": (["V(X)", "σ(X)", "V (Y)"], ["V(A)", "σ", "le volume V"]),
        "variable_aleatoire": (["P(X = 3)", "P(X ⩽ 2)", "{X = k}"], ["P(A)", "P(A ∩ B)", "X = 3"]),
        "exposant_reel": (["1,03^{0,5}", "a^{1/n}", "2^{1/3}"], ["x^{2}", "e^{x}", "10^{-3}"]),
        "liste_python": (["L.append(3)", "L.remove(2)", "del L[0]"], ["len(L)", "L[0]", "ajouter"]),
        "comprehension": (["[x for x in L if x > 0]", "[k ** 2 for k in range(5)]"],
                          ["for x in L:", "[1, 2, 3]", "pour chaque x"]),
    }

    def test_motifs(self):
        self.assertEqual(set(self.CAS), set(v.NOTATIONS_LYCEE), "un motif du lycee sans cas de test")
        for cle, (oui, non) in self.CAS.items():
            motif = v.NOTATIONS_LYCEE[cle][0]
            for t in oui:
                self.assertTrue(motif.search(t), f"{cle} devrait reconnaitre {t!r}")
            for t in non:
                self.assertFalse(motif.search(t), f"{cle} ne devrait pas reconnaitre {t!r}")

    def test_planchers_dans_le_cursus(self):
        for cle, (_, _, premiere, sources) in v.NOTATIONS_LYCEE.items():
            self.assertIn(premiere, ("2nde", "1ere", "Terminale"), cle)
            self.assertIsInstance(sources, tuple, cle)

    def test_competences_de_l_etape_12(self):
        # Arbitrage 17 du cartographe de l'etape 12 (26 novembre 2026).
        attendu = {"reels": ("A041",), "entiers_decimaux": ("A042",), "rationnels": ("A043",),
                   "appartenance": ("A042",), "infini": ("F034",), "intervalle_numerique": ("F034",),
                   "valeur_absolue": ("A046",)}
        for cle, sources in attendu.items():
            self.assertEqual(v.NOTATIONS_LYCEE[cle][3], sources, cle)

    def test_competences_de_l_etape_13(self):
        # Arbitrage 19 du cartographe de l'etape 13 (26 novembre 2026).
        self.assertEqual(v.NOTATIONS_LYCEE["norme"][3], ("H006",))
        self.assertEqual(v.NOTATIONS_LYCEE["determinant"][3], ("H026",))
        self.assertEqual(v.NOTATIONS_LYCEE["determinant"][2], "2nde")


class VocabulaireEtape13(unittest.TestCase):
    """Vocabulaire de l'etape 13 reserve par noeud (rapport du cartographe §9) ;
    les mots qui servent deja ailleurs restent libres."""

    CAS = {
        "H007": (["u⃗ et v⃗ sont colinéaires", "la colinéarité", "Colinéaire"], ["les points sont alignés"]),
        "H008": (["un vecteur directeur de d", "les vecteurs directeurs", "une équation cartésienne"],
                 ["le vecteur u⃗", "le coefficient directeur", "une équation de droite"]),
        "H009": (["l'équation réduite de d", "la pente de la droite", "la pente d'une droite",
                  "la pente d’une droite", "les pentes des droites", "la pente de (AB)", "la pente de $d$",
                  "la pente de d."],
                 ["une pente de 12 %", "la pente du toit", "la pente de la route", "pente de deux mètres",
                  "la pente de la rampe", "la pente de Dax"]),
        "H023": (["dans une base orthonormée", "Base orthonormée"], ["un repère orthonormé", "la base du triangle"]),
        "H006": (["la norme d'un vecteur", "la norme du vecteur u⃗", "normes des vecteurs"],
                 ["la norme", "aux normes", "la norme européenne"]),
        "H026": (["le déterminant de u⃗ et v⃗", "Déterminants"], ["déterminer", "on détermine"]),
        "F028": (["une équation quotient", "Équation quotient", "les équations quotients"],
                 ["une inéquation quotient", "l'inéquation quotient", "une équation produit"]),
    }

    def test_motifs(self):
        for cle, (oui, non) in self.CAS.items():
            motif = v.NOTATIONS[cle][0]
            for t in oui:
                self.assertTrue(motif.search(t), f"{cle} devrait reconnaitre {t!r}")
            for t in non:
                self.assertFalse(motif.search(t), f"{cle} ne devrait pas reconnaitre {t!r}")

    def test_controle_par_le_dag(self):
        # H024 descend de H023, pas de H007 ni de H006 : « colinéaires » et
        # ‖u‖ y sont refuses ; H026 (apres H007) peut dire « colinéaires ».
        dag = {"skills": [
            {"id": "H021", "school_level": "2nde", "prerequisites": []},
            {"id": "H007", "school_level": "2nde", "prerequisites": ["H021"]},
            {"id": "H023", "school_level": "2nde", "prerequisites": ["H021"]},
            {"id": "H024", "school_level": "2nde", "prerequisites": ["H023"]},
            {"id": "H006", "school_level": "2nde", "prerequisites": ["H024"]},
            {"id": "H026", "school_level": "2nde", "prerequisites": ["H024", "H007"]},
        ]}
        exos = {"exercises": [
            exercice("EX-H024-D-01", "H024", "Les vecteurs AB⃗ et CD⃗ sont-ils colinéaires ?"),
            exercice("EX-H024-D-02", "H024", r"Calcule $\|\vec{AB}\|$."),
            exercice("EX-H026-D-01", "H026", r"Les vecteurs sont-ils colinéaires ? Calcule $\det(\vec u, \vec v)$."),
            exercice("EX-H006-D-01", "H006", r"Calcule $\|\vec u\|$, la norme du vecteur $\vec u$."),
            exercice("EX-H023-D-01", "H023", "Calcule le déterminant de u⃗ et v⃗."),
        ]}
        v.errors.clear()
        v.check_notations(dag, exos)
        fautifs = sorted(e.split()[2] for e in v.errors)
        self.assertEqual(fautifs, ["EX-H023-D-01", "EX-H024-D-01", "EX-H024-D-02"])
        v.errors.clear()


class VocabulaireEtape12(unittest.TestCase):
    """Vocabulaire de la seconde reserve par noeud (NOTATIONS, rapport du cartographe §8)."""

    CAS = {
        "J046": (["l'ensemble de définition de f", "la valeur interdite"], ["l'ensemble des solutions"]),
        "J012": (["f est croissante sur [0 ; 2]", "décroissante sur", "une fonction croissante", "monotone"],
                 ["dans l'ordre croissant", "range par ordre décroissant", "le sens de variation"]),
        "J018": (["le tableau de variations", "Tableaux de variation"], ["le tableau de valeurs"]),
        "J013": (["un extremum", "les extrémums"], ["la valeur extrême", "le maximum"]),
        ("J049", "J051"): (["dresse le tableau de signes"], ["la règle des signes"]),
        "J050": (["le taux d'accroissement", "taux d’accroissement"], ["le taux d'évolution"]),
        "J054": (["la fonction inverse", "une hyperbole"], ["l'inverse de 5"]),
        "J011": (["la fonction racine carrée"], ["la racine carrée de 9"]),
        "J055": (["la fonction cube"], ["le cube de 2", "un cube de 3 cm"]),
        "J031": (["la fonction valeur absolue"], ["la valeur absolue de −3"]),
        "A043": (["√2 est irrationnel", "les irrationnels"], ["un nombre rationnel"]),
        "A045": (["trois chiffres significatifs"], ["le chiffre des unités"]),
    }

    def test_motifs(self):
        for cle, (oui, non) in self.CAS.items():
            motif = v.NOTATIONS[cle][0]
            for t in oui:
                self.assertTrue(motif.search(t), f"{cle} devrait reconnaitre {t!r}")
            for t in non:
                self.assertFalse(motif.search(t), f"{cle} ne devrait pas reconnaitre {t!r}")

    def test_controle_par_le_dag(self):
        # Une fois J018 au DAG, un exercice hors de sa descendance est refuse.
        dag = {"skills": [
            {"id": "J012", "school_level": "2nde", "prerequisites": []},
            {"id": "J018", "school_level": "2nde", "prerequisites": ["J012"]},
            {"id": "J019", "school_level": "2nde", "prerequisites": ["J018"]},
            {"id": "J046", "school_level": "2nde", "prerequisites": []},
        ]}
        exos = {"exercises": [
            exercice("EX-J019-D-01", "J019", "Lis le tableau de variations."),
            exercice("EX-J046-D-01", "J046", "Complète le tableau de variations."),
        ]}
        v.errors.clear()
        v.check_notations(dag, exos)
        self.assertEqual(len(v.errors), 1)
        self.assertIn("EX-J046-D-01", v.errors[0])
        v.errors.clear()


def exercice(id_: str, skill: str, enonce: str, **autres) -> dict:
    return {"id": id_, "skill_id": skill, "statement": enonce, "answer": {"value": 1},
            "solution_steps": autres.pop("corrige", ["."]), **autres}


DAG = {"skills": [
    {"id": "F040", "school_level": "3e", "prerequisites": []},
    {"id": "N001", "school_level": "1ere", "prerequisites": ["F040"]},
    {"id": "N002", "school_level": "Terminale", "prerequisites": ["N001"]},
    {"id": "N003", "school_level": "Terminale", "prerequisites": ["F040"]},
]}


class NotationsLycee(unittest.TestCase):
    def setUp(self):
        v.errors.clear()

    def tearDown(self):
        v.errors.clear()

    def test_plancher_de_classe(self):
        exos = {"exercises": [
            exercice("EX-F040-D-01", "F040", r"Résous $\ln(x) = 0$."),
            exercice("EX-F040-D-02", "F040", "Calcule.", corrige=[r"On a $f'(x) = 2x$."]),
            exercice("EX-N001-D-01", "N001", r"Calcule $f'(x)$ pour $x \in \mathbb{R}$."),
            exercice("EX-N001-D-02", "N001", r"Calcule $\ln(2)$."),
            exercice("EX-N002-D-01", "N002", r"Calcule $\int_0^1 \ln(x)\,dx$."),
        ]}
        v.check_notations(DAG, exos)
        fautifs = sorted({e.split()[2] for e in v.errors})
        self.assertEqual(fautifs, ["EX-F040-D-01", "EX-F040-D-02", "EX-N001-D-02"])
        self.assertTrue(any("corrige etape 1" in e and "1ere" in e for e in v.errors))

    def test_cartes_defi_et_super_exercices(self):
        defis = {"flashcards": [{"id": "FC-F040-01", "skill_id": "F040", "recto": r"$\binom{4}{2}$ ?", "verso": "6"}]}
        v.check_notations(DAG, v._defis_comme_exercices(defis))
        self.assertEqual(len(v.errors), 1)
        v.errors.clear()
        sup = {"super": [{"id": "SX-F040-01", "skill_id": "F040", "contexte": "On joue.", "questions": [
            {"key": "q1", "statement": "$5!$ ?", "answer": {"value": 120}, "solution_steps": ["."]}]}]}
        v.check_notations(DAG, v._super_comme_exercices(sup))
        self.assertEqual(len(v.errors), 1)

    def test_cartes_mentales(self):
        cartes = {"mindmaps": [
            {"id": "MM-F-09", "title": "Équations", "school_levels": ["3e"], "markdown": "# $x \\in \\mathbb{R}$"},
            {"id": "MM-N-01", "title": "Logarithme", "school_levels": ["Terminale"], "markdown": "# $\\ln(x)$"},
        ]}
        v.check_notations_lycee_classe(DAG, None, cartes)
        # Deux notations de 2nde dans la carte de 3e : ∈ et ℝ ; rien en Terminale.
        self.assertEqual(len(v.errors), 2)
        self.assertTrue(all("MM-F-09" in e for e in v.errors))

    def test_competence_nommee_par_le_cartographe(self):
        # Une fois N001 inscrite comme competence introductrice de ln, une
        # Terminale hors de sa descendance (N003) est refusee, comme au college.
        motif, libelle, premiere, _ = v.NOTATIONS_LYCEE["logarithme"]
        nommee = {**v.NOTATIONS_LYCEE, "logarithme": (motif, libelle, premiere, ("N001",))}
        exos = {"exercises": [
            exercice("EX-N002-D-01", "N002", r"Calcule $\ln(1)$."),
            exercice("EX-N003-D-01", "N003", r"Calcule $\ln(1)$."),
        ]}
        with mock.patch.object(v, "NOTATIONS_LYCEE", nommee):
            v.check_notations(DAG, exos)
        self.assertEqual(len(v.errors), 1)
        self.assertIn("EX-N003-D-01", v.errors[0])
        self.assertIn("introduits par N001", v.errors[0])

    def test_ensembles_scindes_etape_12(self):
        # ℝ est permis des A041, ℚ seulement des A043 ; ∞ et [a ; b[ des F034 ;
        # |x| des A046. Un noeud de seconde hors de la descendance est refuse.
        dag = {"skills": [
            {"id": "A041", "school_level": "2nde", "prerequisites": []},
            {"id": "A042", "school_level": "2nde", "prerequisites": ["A041"]},
            {"id": "A043", "school_level": "2nde", "prerequisites": ["A042"]},
            {"id": "A046", "school_level": "2nde", "prerequisites": ["A041"]},
            {"id": "F034", "school_level": "2nde", "prerequisites": ["A042"]},
        ]}
        exos = {"exercises": [
            exercice("EX-A042-D-01", "A042", r"Vrai ou faux : $-4 \in \mathbb{Z}$ et $\mathbb{Z} \subset \mathbb{R}$."),
            exercice("EX-A042-D-02", "A042", "Vrai ou faux : 1/3 ∈ ℚ."),
            exercice("EX-A043-D-01", "A043", "Vrai ou faux : √2 ∈ ℚ."),
            exercice("EX-A046-D-01", "A046", "Calcule |−7| pour x ∈ ℝ."),
            exercice("EX-A046-D-02", "A046", "Écris l'intervalle [2 ; 5[."),
            exercice("EX-F034-D-01", "F034", "Écris ]−∞ ; 3] ; calcule |x − 1|."),
        ]}
        v.check_notations(dag, exos)
        fautes = sorted((e.split()[2], e.split(" emploie ")[1].split(" dans ")[0]) for e in v.errors)
        self.assertEqual(fautes, [
            ("EX-A042-D-02", "l'ensemble ℚ des rationnels"),
            ("EX-A046-D-01", "les symboles ∈ et ⊂"),
            ("EX-A046-D-02", "la notation d'un intervalle ([a ; b[)"),
            ("EX-F034-D-01", "la notation |x| de la valeur absolue"),
        ])


# ---------------------------------------------------------------------------
#  Etape A7 : « Voir autrement », etiquette methode, figure modele_barres
# ---------------------------------------------------------------------------

import json  # noqa: E402
import re  # noqa: E402
import shutil  # noqa: E402
import tempfile  # noqa: E402

import contenu  # noqa: E402
import figures  # noqa: E402

CARTE_MD = "\n".join([
    "# Fractions",
    "",
    "## Des fractions égales (CE2)",
    "### Deux fractions sont **égales** quand elles désignent la même part",
    "### Erreur à éviter : ajouter le même nombre en haut et en bas",
    "",
    "## Additionner des fractions (5e)",
    "### Même dénominateur : on additionne les numérateurs",
    "### Même dénominateur, erreur : additionner aussi les dénominateurs",
])

DAG_A7 = {"skills": [
    {"id": "C006", "school_level": "CE2", "prerequisites": [], "validation_test": "Compare 1/3 et 2/6."},
    {"id": "C013", "school_level": "5e", "prerequisites": ["C006"], "validation_test": "Calcule 1/5 + 2/5."},
]}

FIG_BANDES = {"type": "bandes", "params": {"bandes": [{"parts": 2, "coloriees": 1}, {"parts": 4, "coloriees": 2}]}}
FIG_BARRES = {"type": "modele_barres", "params": {"barres": [{"parts": 5, "coloriees": 1}],
                                                   "accolades": [{"texte": "35 billes"}]}}
FIG_HORLOGE = {"type": "horloge", "params": {"heures": 3, "minutes": 0}}


def explication(rang: int, idee: str, methode: str = "mots", **autres) -> dict:
    return {"id": f"MM-C-09-A{rang:02d}", "idee": idee, "methode": methode, "titre": "Un titre",
            "texte": autres.pop("texte", "Un texte qui explique autrement."), "review_status": "brouillon", **autres}


def explications_saines() -> list[dict]:
    return [
        explication(1, "Deux fractions sont **égales**", "image", image="figures/T-BANDES",
                    texte=r"En haut $\frac{1}{2}$, en bas $\frac{2}{4}$ : la même part, $\frac{1}{2} = \frac{2}{4}$."),
        explication(2, "Erreur à éviter : ajouter le même", "autocontrole"),
        explication(3, "Même dénominateur : on additionne", "barres", image="figures/T-BARRES",
                    texte=r"Une barre : $35 \div 5 = 7$ billes par morceau."),
    ]


class VoirAutrement(unittest.TestCase):
    def setUp(self):
        v.errors.clear()
        v.warnings.clear()
        self.tmp = Path(tempfile.mkdtemp())
        (self.tmp / "figures").mkdir()
        for nom, spec in (("T-BANDES", FIG_BANDES), ("T-BARRES", FIG_BARRES), ("T-HORLOGE", FIG_HORLOGE)):
            (self.tmp / "figures" / f"{nom}.json").write_text(json.dumps(spec), encoding="utf-8")
        self.patch = mock.patch.object(v, "CONTENT_DIR", self.tmp)
        self.patch.start()

    def tearDown(self):
        self.patch.stop()
        shutil.rmtree(self.tmp, ignore_errors=True)
        v.errors.clear()
        v.warnings.clear()

    def verifier(self, autrement: list[dict], exercices: list[dict] | None = None) -> list[str]:
        carte = {"id": "MM-C-09", "skill_ids": ["C006", "C013"], "school_levels": ["CE2", "5e"],
                 "markdown": CARTE_MD, "autrement": autrement}
        v.check_autrement(DAG_A7, {"exercises": exercices or []}, {"mindmaps": [carte]}, {"flashcards": []})
        return list(v.errors)

    def test_carte_saine(self):
        self.assertEqual(self.verifier(explications_saines()), [])

    def test_carte_sans_explication(self):
        self.assertEqual(self.verifier([]), [])
        self.assertEqual(v.warnings, [])

    def test_identifiants_dans_l_ordre(self):
        a = explications_saines()
        a[1]["id"], a[2]["id"] = a[2]["id"], a[1]["id"]
        self.assertEqual(len([e for e in self.verifier(a) if "identifiant attendu" in e]), 2)

    def test_ancre(self):
        a = explications_saines()
        a[1]["idee"] = "Même dénominateur"  # touche deux lignes
        self.assertTrue(any("touche 2 ligne(s)" in e for e in self.verifier(a)))
        v.errors.clear()
        a = explications_saines()
        a[1]["idee"] = "Deux fractions sont"  # meme ligne que A01
        self.assertTrue(any("deuxieme explication" in e for e in self.verifier(a)))

    def test_partie_sans_explication(self):
        erreurs = self.verifier(explications_saines()[:2])
        self.assertTrue(any("aucune explication pour la partie « Additionner" in e for e in erreurs), erreurs)

    def test_deux_methodes_au_moins(self):
        a = [explication(1, "Deux fractions sont **égales**"), explication(2, "Erreur à éviter : ajouter"),
             explication(3, "Même dénominateur : on additionne")]
        self.assertTrue(any("une seule methode" in e for e in self.verifier(a)))

    def test_methode_majoritaire_avertie(self):
        a = explications_saines() + [explication(4, "Même dénominateur, erreur", "autocontrole")]
        a[0]["methode"] = "autocontrole"
        self.assertEqual(self.verifier(a), [])
        self.assertTrue(any("prend 3 explications sur 4" in w for w in v.warnings))

    def test_figures(self):
        a = explications_saines()
        a[0]["image"] = None
        a[2]["image"] = "figures/T-HORLOGE"
        erreurs = self.verifier(a)
        self.assertTrue(any("A01 : la methode image demande une figure" in e for e in erreurs), erreurs)
        self.assertTrue(any("A03 : figure de type horloge" in e for e in erreurs), erreurs)
        v.errors.clear()
        a[2]["image"] = "figures/INCONNUE"
        self.assertTrue(any("A03 : figure" in e and "introuvable" in e for e in self.verifier(a)))

    def test_probleme_ouvert(self):
        a = explications_saines() + [
            explication(4, "Additionner des fractions (5e)", "probleme_ouvert", reponse="Trois quarts."),
            explication(5, "Des fractions égales (CE2)", "probleme_ouvert", reponse="Oui."),
            explication(6, "Même dénominateur, erreur", "probleme_ouvert"),
        ]
        a[1]["reponse"] = "Non."
        erreurs = self.verifier(a)
        self.assertFalse(any("A04" in e for e in erreurs), erreurs)
        self.assertTrue(any("A05 : probleme_ouvert seulement en 6e" in e for e in erreurs))
        self.assertTrue(any("A06 : probleme_ouvert s'ancre sur un titre" in e for e in erreurs))
        self.assertTrue(any("A06 : probleme_ouvert sans reponse" in e for e in erreurs))
        self.assertTrue(any("A02 : `reponse` reservee" in e for e in erreurs))

    def test_forme(self):
        a = explications_saines()
        a[0]["texte"] = "x" * 400 + r" $\frac{1}{2}$ et $\frac{3}{4}$"  # 400 + 13 affiches : passe
        a[1]["texte"] = "Un tiret " + chr(0x2014) + " long et un **gras."
        a[2]["texte"] = "x" * 421
        erreurs = self.verifier(a)
        self.assertFalse(any("A01" in e for e in erreurs), erreurs)
        self.assertTrue(any("A02 : tiret long" in e for e in erreurs))
        self.assertTrue(any("A02 : $ ou ** non apparies" in e for e in erreurs))
        self.assertTrue(any("A03 : texte de 421 caracteres affiches" in e for e in erreurs))

    def test_classe_de_la_partie(self):
        a = explications_saines()
        a[1]["texte"] = r"Avec $\frac{1}{15}$ et 20 000 billes, le produit en croix ne sert pas ; $\frac{5}{3}$."
        a[2]["texte"] = r"En 5e, $\frac{1}{7} + \frac{3}{7} = \frac{4}{7}$ et 20 000 billes."
        erreurs = self.verifier(a)
        a2 = [e for e in erreurs if "MM-C-09-A02" in e]
        self.assertTrue(any("denominateur 15" in e for e in a2), a2)
        self.assertTrue(any("plafond 10000" in e for e in a2))
        self.assertTrue(any("superieure a 1" in e for e in a2))
        self.assertTrue(any("produit en croix" in e for e in a2))
        self.assertFalse(any("MM-C-09-A03" in e for e in erreurs), erreurs)

    def test_egalite_fausse(self):
        a = explications_saines()
        a[2]["texte"] = r"$35 \div 5 = 8$ et $x = 3$."
        erreurs = self.verifier(a)
        self.assertTrue(any("A03 : egalite ou comparaison fausse « 35 \\div 5 = 8 »" in e for e in erreurs), erreurs)
        self.assertTrue(any("A03 : formule non recalculee « x = 3 »" in w for w in v.warnings))

    def test_donnees_reprises(self):
        a = explications_saines()
        a[2]["texte"] = r"On prend $\frac{3}{8}$ de 64 billes."
        ex = {"id": "EX-C013-D-01", "skill_id": "C013", "statement": r"Calcule $\frac{6}{16}$ de 64.",
              "answer": {"value": 24}, "solution_steps": ["."]}
        self.assertEqual(self.verifier(a, [ex]), [])
        self.assertTrue(any("A03 : couple" in w and "EX-C013-D-01" in w for w in v.warnings), v.warnings)


class Egalites(unittest.TestCase):
    def test_calculs(self):
        fausses, illisibles = v.egalites(
            r"$\frac{1}{2} + \frac{1}{4} = \frac{3}{4}$, $\frac{1+1}{2+2} = \frac{2}{4}$, $0{,}5 = \frac{1}{2}$, "
            r"$6 \times \frac{7}{10} = \frac{42}{10}$, $\left(\frac{1}{2}\right)^2 < 1$, $4\,302 = 4302$, "
            r"$\frac{1}{3} \approx 0{,}33$, $\frac{2}{5}$")
        self.assertEqual((fausses, illisibles), ([], []))

    def test_fausses_et_illisibles(self):
        fausses, illisibles = v.egalites(r"$\frac{1}{2} + \frac{1}{2} = \frac{2}{4}$ ; $2 > 3$ ; $a = 3$ ; $1 \div 0 = 1$")
        self.assertEqual(fausses, [r"\frac{1}{2} + \frac{1}{2} = \frac{2}{4}", "2 > 3"])
        self.assertEqual(illisibles, ["a = 3", r"1 \div 0 = 1"])

    def test_affiche(self):
        self.assertEqual(v.affiche(r"**Un** $\frac{1}{7} + 0{,}5$"), "Un 1/7 + 0,5")


class Methodes(unittest.TestCase):
    def setUp(self):
        v.errors.clear()

    def tearDown(self):
        v.errors.clear()

    def test_exercices_et_defis(self):
        exos = {"exercises": [
            exercice("EX-C006-D-01", "C006", "a", level="decouverte", methode="barres"),
            exercice("EX-C006-D-02", "C006", "a", level="decouverte", methode="barres", image="figures/x"),
            exercice("EX-C006-D-03", "C006", "a", level="decouverte", methode="probleme_ouvert"),
            exercice("EX-C013-E-01", "C013", "a", level="entrainement", methode="probleme_ouvert"),
            exercice("EX-C013-D-01", "C013", "a", level="decouverte", methode="probleme_ouvert"),
            exercice("EX-C013-D-02", "C013", "a", level="decouverte"),
        ]}
        defis = {"flashcards": [
            {"id": "FC-C006-01", "skill_id": "C006", "methode": "image"},
            {"id": "FC-C006-02", "skill_id": "C006", "methode": "plusieurs_methodes"},
            {"id": "FC-C006-03", "skill_id": "C006", "methode": "autocontrole"},
        ]}
        v.check_methodes(DAG_A7, exos, defis)
        fautifs = sorted({m for e in v.errors for m in re.findall(r"(?:EX|FC)-C\d{3}-[\w-]+", e)})
        self.assertEqual(fautifs, ["EX-C006-D-01", "EX-C006-D-03", "EX-C013-E-01", "FC-C006-01", "FC-C006-02"])

    def test_compteur(self):
        cartes = {"mindmaps": [{"id": "MM-C-09", "autrement": [explication(1, "x" * 15, "mots")]}, {"id": "MM-C-10"}]}
        lignes = v.compteur_methodes({"exercises": [{"methode": "variation"}, {}]}, cartes,
                                     {"flashcards": [{"methode": "mots"}]})
        self.assertIn("explications : 1 sur 1 carte(s) (MM-C-09 1)", lignes[0])
        self.assertIn("variation 1", lignes[2])
        self.assertIn("mots 1", lignes[3])

    def test_schemas(self):
        # Les trois schemas portent la meme liste fermee que le validateur.
        from jsonschema import Draft202012Validator
        for nom, objet in (("exercises", "exercise"), ("flashcards", "flashcard")):
            schema = json.loads((v.SCHEMA_DIR / f"{nom}.schema.json").read_text(encoding="utf-8"))
            self.assertEqual(tuple(schema["$defs"][objet]["properties"]["methode"]["enum"]), v.METHODES)
        schema = json.loads((v.SCHEMA_DIR / "mindmaps.schema.json").read_text(encoding="utf-8"))
        self.assertEqual(tuple(schema["$defs"]["methode"]["enum"]), v.METHODES)
        carte = {"id": "MM-C-09", "title": "t", "domain": "C", "skill_ids": ["C006"], "school_levels": ["CE2"],
                 "markdown": "# t", "review_status": "relu_agent", "autrement": explications_saines()}
        donnees = {"metadata": {"version": "1.0", "total_mindmaps": 1}, "mindmaps": [carte]}
        self.assertEqual(list(Draft202012Validator(schema).iter_errors(donnees)), [])
        carte["autrement"][0]["methode"] = "classique"
        carte["autrement"][1]["id"] = "MM-C-09-1"
        self.assertEqual(len(list(Draft202012Validator(schema).iter_errors(donnees))), 2)


class ModeleBarres(unittest.TestCase):
    def test_dessin(self):
        svg = figures.rendre({"type": "modele_barres", "params": {
            "barres": [{"nom": "Léa", "longueur": 5, "parts": 5, "textes": ["7", None, None, None, None]},
                       {"nom": "Tom", "longueur": 3, "parts": 3, "coloriees": 3}],
            "accolades": [{"barre": 0, "de": 3, "a": 5, "texte": "?"}, {"barre": 1, "texte": "18 €", "cote": "bas"}]}})
        self.assertIn("<title>Modèle en barres : Léa en 5 morceaux ; Tom en 3 morceaux", svg)
        self.assertIn(">18 €</text>", svg)
        self.assertIn('viewBox="0 0 360 ', svg)  # lisible a 360 px sans reduction
        # Longueurs 5 et 3 en 5 et 3 parts : tous les morceaux ont la meme largeur.
        largeurs = set(re.findall(r'<rect x="[^"]+" y="[^"]+" width="([^"]+)"', svg))
        self.assertEqual(len(largeurs), 1)

    def test_descriptions_refusees(self):
        cas = [
            {"barres": []},
            {"barres": [{"longueur": 0}]},
            {"barres": [{"parts": 21}]},
            {"barres": [{"parts": 2}], "accolades": [{"de": 1, "a": 1, "texte": "?"}]},
            {"barres": [{"parts": 2}], "accolades": [{"barre": 1, "texte": "?"}]},
            {"barres": [{"parts": 2}], "accolades": [{"texte": ""}]},
            {"barres": [{"parts": 4}], "accolades": [{"de": 0, "a": 3, "texte": "a"}, {"de": 2, "a": 4, "texte": "b"}]},
            {"barres": [{"parts": 2, "textes": ["?"]}]},
            {"barres": [{"longueur": 1, "parts": 1}, {"longueur": 30, "parts": 1}]},
        ]
        for params in cas:
            with self.assertRaises(figures.FigureInvalide, msg=json.dumps(params)):
                figures.rendre({"type": "modele_barres", "params": params})


class FiguresDesExplications(unittest.TestCase):
    def test_cartes_avec_figures(self):
        tmp = Path(tempfile.mkdtemp())
        try:
            (tmp / "figures").mkdir()
            (tmp / "figures" / "T-BARRES.json").write_text(json.dumps(FIG_BARRES), encoding="utf-8")
            sans = {"id": "MM-C-01", "markdown": "# a"}
            avec = {"id": "MM-C-02", "markdown": "# b", "autrement": [
                explication(1, "x" * 15, "barres", image="figures/T-BARRES"), explication(2, "y" * 15)]}
            sortie = contenu.cartes_avec_figures([sans, avec], tmp)
            self.assertIs(sortie[0], sans)
            self.assertTrue(sortie[1]["autrement"][0]["image"].startswith("<svg"))
            self.assertNotIn("image", sortie[1]["autrement"][1])
            self.assertEqual(avec["autrement"][0]["image"], "figures/T-BARRES")  # l'original n'est pas touche
        finally:
            shutil.rmtree(tmp, ignore_errors=True)

    def test_zones_katex_des_explications(self):
        a = explication(1, "x" * 15, "probleme_ouvert", reponse="r")
        zones = v.zones_katex(None, {"mindmaps": [{"id": "MM-C-09", "title": "t", "markdown": "# m",
                                                   "autrement": [a]}]}, None, None)
        self.assertEqual([z["lieu"] for z in zones][2:],
                         ["MM-C-09-A01 titre", "MM-C-09-A01 texte", "MM-C-09-A01 reponse"])


if __name__ == "__main__":
    unittest.main()


class ParcoursLycee(unittest.TestCase):
    """Parcours de 1re et de terminale (decision de Gauthier du 3 decembre 2026)."""

    @staticmethod
    def noeud(id_, niveau, prerequis=(), parcours=None):
        s = {"id": id_, "school_level": niveau, "prerequisites": list(prerequis)}
        if parcours is not None:
            s["parcours"] = parcours
        return s

    def controler(self, *noeuds):
        skills = list(noeuds)
        return v.controles_parcours(skills, {s["id"]: s for s in skills})

    def test_chaine_complete(self):
        self.assertEqual(self.controler(
            self.noeud("F080", "2nde"),
            self.noeud("N001", "1ere", ["F080"], ["specialite", "techno"]),
            self.noeud("N002", "1ere", ["N001"], ["techno"]),
        ), [])

    def test_premiere_sans_parcours(self):
        erreurs = self.controler(self.noeud("N001", "1ere"))
        self.assertTrue(any("n'a pas de parcours" in e for e in erreurs))

    def test_parcours_hors_lycee(self):
        erreurs = self.controler(self.noeud("F080", "2nde", parcours=["specialite"]))
        self.assertTrue(any("reserve a la 1re" in e for e in erreurs))

    def test_chaine_incomplete(self):
        erreurs = self.controler(
            self.noeud("N001", "1ere", parcours=["specialite"]),
            self.noeud("N002", "1ere", ["N001"], ["specialite", "integree"]),
        )
        self.assertTrue(any("N002 (parcours integree) depend de N001" in e for e in erreurs))

    def test_parcours_inconnu(self):
        erreurs = self.controler(self.noeud("N001", "1ere", parcours=["pro"]))
        self.assertTrue(any("parcours inconnu" in e for e in erreurs))


class VocabulairePremiere(unittest.TestCase):
    """Vocabulaire reserve de la 1re (lot R1 de l'etape 15, 4 decembre 2026)."""

    DAG = {"skills": [
        {"id": "M001", "school_level": "1ere", "prerequisites": []},
        {"id": "M006", "school_level": "1ere", "prerequisites": ["M001"]},
        {"id": "M007", "school_level": "1ere", "prerequisites": ["M006"]},
        {"id": "M010", "school_level": "1ere", "prerequisites": ["M001"]},
        {"id": "F030", "school_level": "2nde", "prerequisites": []},
    ]}

    def setUp(self):
        v.errors.clear()

    def tearDown(self):
        v.errors.clear()

    def test_chaque_mot_a_sa_competence(self):
        for cle, (_, _, premiere, sources) in v.VOCABULAIRE_PREMIERE.items():
            self.assertEqual(premiere, "1ere", cle)
            self.assertTrue(sources, cle)

    def test_mot_hors_de_la_chaine_refuse(self):
        exos = {"exercises": [
            exercice("EX-M006-D-01", "M006", "Cette suite arithmétique a pour raison 3."),
            exercice("EX-M007-D-01", "M007", "Somme des termes d'une suite arithmétique."),
            exercice("EX-M010-D-01", "M010", "Est-ce une suite arithmétique ?"),
            exercice("EX-M001-D-01", "M001", "Calcule u_2.", corrige=["C'est une suite géométrique."]),
        ]}
        v.check_notations(self.DAG, exos)
        fautifs = sorted({e.split()[2] for e in v.errors})
        self.assertEqual(fautifs, ["EX-M001-D-01", "EX-M010-D-01"])

    def test_plancher_de_classe_et_mots_libres(self):
        exos = {"exercises": [
            exercice("EX-F030-D-01", "F030", "Calcule le discriminant."),
            exercice("EX-F030-D-02", "F030", "Trace la parabole, son axe de symétrie et le nuage de points ; la limite est 3."),
        ]}
        v.check_notations_lycee_classe(self.DAG, exos, None)
        self.assertEqual(len(v.errors), 1)
        self.assertIn("EX-F030-D-01", v.errors[0])
