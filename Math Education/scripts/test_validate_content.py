r"""
Tests des controles ajoutes au validateur en L0a (lycee) :
  - toute formule compile sous KaTeX (check_formules_katex, verif_katex.mjs) ;
  - notations du lycee (NOTATIONS_LYCEE : plancher de classe, puis DAG).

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
        "ensembles": ([r"$x \in \mathbb{R}$", "ℝ", r"$\mathbb R$", r"$\N$", "ℤ"],
                      ["R est un point", r"$\Rightarrow$", "la droite (RS)"]),
        "infini": ([r"$]2 ; +\infty[$", "+∞"], [r"$\int_0^1$", "infiniment"]),
        "appartenance": ([r"$x \in I$", "x ∈ ℝ", r"$A \subset B$", r"$3 \notin E$"],
                         [r"$\infty$", r"$\int$", r"$\sin x$", "dans"]),
        "norme": ([r"$\|\vec u\|$", "‖u‖", r"$\lVert u \rVert$"], ["|x|", r"$\vert$"]),
        "proba_cond": ([r"$P_A(B)$", r"$P_{B}(A)$", r"$P_{\overline{A}}(B)$"], ["P(A)", r"$P(A \cap B)$", "$x_A$"]),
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


if __name__ == "__main__":
    unittest.main()
