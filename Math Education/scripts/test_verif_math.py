r"""
Tests de scripts/verif_math.py (outil de calcul des scripts de lot, L0a).

Chaque fonction est essayee sur une reponse juste ET sur une reponse fausse :
un controle qui dit toujours oui ne verifie rien.

Lancer depuis « Math Education » :
    .venv\Scripts\python.exe -m unittest discover -s scripts -p "test_*.py"
"""

from __future__ import annotations

import sys
import unittest
from decimal import Decimal
from pathlib import Path

import sympy as sp

sys.path.insert(0, str(Path(__file__).resolve().parent))
import verif_math as vm  # noqa: E402

x = vm.symbole("x")
n = vm.symbole("n")


class Lecture(unittest.TestCase):
    def test_ecriture_a_la_main(self):
        self.assertEqual(vm.expr("2x e^x"), 2 * x * sp.exp(x))
        self.assertEqual(vm.expr("x(x+1)"), x * (x + 1))
        self.assertEqual(vm.expr("ln(x)/x"), sp.log(x) / x)
        self.assertEqual(vm.expr("√(x+1)"), sp.sqrt(x + 1))
        self.assertEqual(vm.expr("√2"), sp.sqrt(2))
        self.assertEqual(vm.expr("x² − 3×x ÷ 2"), x**2 - sp.Rational(3, 2) * x)
        self.assertEqual(vm.expr("(n+1)!"), sp.factorial(n + 1))
        self.assertEqual(vm.expr("2π"), 2 * sp.pi)

    def test_multiplication_implicite_garde_les_hypotheses(self):
        # « xe^x » est coupe en lettres par sympy : le x doit rester le x reel
        # du module et le e le nombre d'Euler.
        e = vm.expr("xe^x")
        self.assertEqual(e, x * sp.exp(x))
        self.assertTrue(all(s.is_real for s in e.free_symbols))

    def test_ecriture_katex(self):
        self.assertEqual(vm.expr(r"\frac{1}{x}"), 1 / x)
        self.assertEqual(vm.expr(r"\dfrac{\ln(x)}{x^{2}}"), sp.log(x) / x**2)
        self.assertEqual(vm.expr(r"\mathrm{e}^{2x}"), sp.exp(2 * x))
        self.assertEqual(vm.expr(r"\sqrt{x}"), sp.sqrt(x))
        self.assertEqual(vm.expr(r"\sqrt[3]{8}"), 2)
        self.assertEqual(vm.expr(r"\binom{5}{2}"), 10)
        self.assertEqual(vm.expr(r"\left(x+1\right)^2"), (x + 1) ** 2)
        self.assertEqual(vm.expr(r"$3 \times 4$"), 12)

    def test_commande_katex_inconnue_refusee(self):
        with self.assertRaises(ValueError):
            vm.expr(r"\overline{x}")

    def test_nombres_exacts(self):
        self.assertEqual(vm.expr("3{,}5"), sp.Rational(7, 2))
        self.assertEqual(vm.expr("0.1"), sp.Rational(1, 10))
        self.assertEqual(vm.nombre("0,25"), sp.Rational(1, 4))
        self.assertEqual(vm.nombre(0.1), sp.Rational(1, 10))
        self.assertEqual(vm.nombre("1/3"), sp.Rational(1, 3))
        with self.assertRaises(ValueError):
            vm.nombre("2x")

    def test_virgule_ambigue_refusee(self):
        # « 2,5 » serait lu comme le couple (2, 5).
        with self.assertRaises(ValueError):
            vm.expr("2,5")


class Egalite(unittest.TestCase):
    def test_formes_equivalentes(self):
        self.assertTrue(vm.egales("(x+1)^2", "x^2 + 2x + 1"))
        self.assertTrue(vm.egales("e^(ln(x))", "x"))
        self.assertTrue(vm.egales("1/2", "0.5"))
        self.assertTrue(vm.egales(r"\frac{2x+2}{2}", "x + 1"))

    def test_formes_differentes(self):
        self.assertFalse(vm.egales("(x+1)^2", "x^2 + 1"))
        self.assertFalse(vm.egales("sqrt(x^2)", "x"))
        self.assertFalse(vm.egales("1/3", "0.33"))

    def test_domaines_non_compares_mais_disponibles(self):
        # Piege connu : egales ne regarde que la ou les deux existent.
        self.assertTrue(vm.egales("ln(x^2)", "2 ln(x)"))
        self.assertNotEqual(vm.ensemble_de_definition("ln(x^2)"), vm.ensemble_de_definition("2 ln(x)"))
        self.assertEqual(vm.ensemble_de_definition("ln(x)"), vm.intervalle("]0 ; +∞["))
        self.assertEqual(vm.ensemble_de_definition("sqrt(x-1)"), vm.intervalle("[1 ; +∞["))

    def test_comparaison_sans_point_commun_refusee(self):
        with self.assertRaises(ValueError):
            vm.egales_numeriquement("ln(x - 100)", "ln(-x - 100)")

    def test_simplifier(self):
        self.assertEqual(vm.simplifier("(x^2 - 1)/(x - 1)"), x + 1)


class Analyse(unittest.TestCase):
    def test_derivee(self):
        self.assertEqual(vm.derivee("x^3"), 3 * x**2)
        self.assertTrue(vm.egales(vm.derivee("x^2 e^x"), "(x^2 + 2x) e^x"))
        self.assertEqual(vm.derivee("x^3", ordre=2), 6 * x)

    def test_est_derivee(self):
        self.assertTrue(vm.est_derivee("(x^2 + 2x) e^x", "x^2 e^x"))
        self.assertTrue(vm.est_derivee("1/x", "ln(x)"))
        self.assertTrue(vm.est_derivee("-sin(x)", "cos(x)"))
        self.assertTrue(vm.est_derivee(r"\frac{1 - \ln(x)}{x^{2}}", r"\frac{\ln(x)}{x}"))
        # Erreurs types : oubli du facteur de la composee, produit derive terme a terme.
        self.assertFalse(vm.est_derivee("e^(3x)", "e^(3x)"))
        self.assertFalse(vm.est_derivee("2x e^x", "x^2 e^x"))

    def test_primitive(self):
        self.assertEqual(vm.primitive("1/x"), sp.log(x))
        self.assertTrue(vm.est_primitive("x ln(x) - x", "ln(x)"))
        self.assertTrue(vm.est_primitive("-e^(-x)", "e^(-x)"))
        self.assertFalse(vm.est_primitive("e^(-x)", "e^(-x)"))

    def test_integrale(self):
        self.assertEqual(vm.integrale("x^2", 0, 3), 9)
        self.assertEqual(vm.integrale("e^x", 0, 1), sp.E - 1)
        self.assertEqual(vm.integrale("1/x", 1, "e"), 1)
        self.assertEqual(vm.integrale("2x + 1", -1, 2), 6)

    def test_limite(self):
        self.assertEqual(vm.limite("(e^x - 1)/x", 0), 1)
        self.assertEqual(vm.limite("e^x / x^3", "+∞"), sp.oo)
        self.assertEqual(vm.limite("x e^x", "-oo"), 0)
        self.assertEqual(vm.limite("x ln(x)", 0, cote="+"), 0)
        self.assertEqual(vm.limite("(1 + 1/x)^x", "+oo"), sp.E)
        self.assertEqual(vm.limite("(2x + 1)/(x - 3)", "+oo"), 2)

    def test_limite_a_gauche_et_a_droite(self):
        # sympy prend la limite a droite par defaut : ici, sans cote, il faut
        # que les deux coincident.
        self.assertIsNone(vm.limite("1/x", 0))
        self.assertEqual(vm.limite("1/x", 0, cote="+"), sp.oo)
        self.assertEqual(vm.limite("1/x", 0, cote="-"), -sp.oo)

    def test_pas_de_limite(self):
        self.assertIsNone(vm.limite("sin(x)", "+oo"))
        self.assertIsNone(vm.limite("(-1)^n", "+oo", var="n"))


class EquationsEtIntervalles(unittest.TestCase):
    def test_equations(self):
        self.assertEqual(vm.resoudre("x^2 = 4"), sp.FiniteSet(-2, 2))
        self.assertEqual(vm.resoudre("e^x = 2"), sp.FiniteSet(sp.log(2)))
        self.assertEqual(vm.resoudre("ln(x) = -1"), sp.FiniteSet(sp.exp(-1)))
        self.assertEqual(vm.resoudre("x^2 + 1"), sp.S.EmptySet)
        self.assertEqual(vm.resoudre("2x^2 - 3x - 2 = 0"), vm.intervalle("{-0,5 ; 2}"))

    def test_inequations(self):
        self.assertEqual(vm.resoudre_inequation("x^2 - 4 > 0"), vm.intervalle("]-∞ ; -2[ ∪ ]2 ; +∞["))
        self.assertEqual(vm.resoudre_inequation(r"\left(x-1\right)(x+3) \leqslant 0"), vm.intervalle("[-3 ; 1]"))
        self.assertEqual(vm.resoudre_inequation("e^x ⩾ 1"), vm.intervalle("[0 ; +∞["))
        self.assertEqual(vm.resoudre_inequation("ln(x) < 0"), vm.intervalle("]0 ; 1["))
        self.assertNotEqual(vm.resoudre_inequation("x^2 - 4 > 0"), vm.intervalle("[-∞ ; -2] ∪ [2 ; +∞]"))

    def test_lecture_des_intervalles(self):
        self.assertEqual(vm.intervalle(r"]-\infty ; 2{,}5]"), sp.Interval(-sp.oo, sp.Rational(5, 2)))
        self.assertEqual(vm.intervalle(r"\left]-1 ; 3\right[ \cup [4 ; 5]"),
                         sp.Union(sp.Interval.open(-1, 3), sp.Interval(4, 5)))
        self.assertEqual(vm.intervalle(r"ℝ \ {0}"), sp.Union(sp.Interval.open(-sp.oo, 0), sp.Interval.open(0, sp.oo)))
        self.assertEqual(vm.intervalle("∅"), sp.S.EmptySet)
        self.assertEqual(vm.intervalle("ℝ"), sp.S.Reals)
        self.assertEqual(vm.intervalle("]-√2 ; √2["), sp.Interval.open(-sp.sqrt(2), sp.sqrt(2)))
        with self.assertRaises(ValueError):
            vm.intervalle("entre 1 et 2")

    def test_ecriture_des_intervalles(self):
        self.assertEqual(vm.intervalle_en_texte(vm.intervalle("]-∞ ; -2[ ∪ ]2 ; +∞[")), "]−∞ ; −2[ ∪ ]2 ; +∞[")
        self.assertEqual(vm.intervalle_en_texte(vm.intervalle("[0,5 ; 3]")), "[1/2 ; 3]")
        self.assertEqual(vm.intervalle_en_texte(sp.FiniteSet(2, -1)), "{−1 ; 2}")
        self.assertEqual(vm.intervalle_en_texte(sp.S.EmptySet), "∅")


class Suites(unittest.TestCase):
    def test_explicite(self):
        self.assertEqual(vm.terme("3n + 2", 4), 14)
        self.assertEqual(vm.termes("2^n", 0, 4), [1, 2, 4, 8, 16])

    def test_recurrence(self):
        self.assertEqual(vm.termes_recurrence(2, "3u - 1", 4), [2, 5, 14, 41])
        # u_1 = 1, u_{n+1} = u_n + n : le rang entre dans la relation.
        self.assertEqual(vm.termes_recurrence(1, "u + n", 4, depart=1), [1, 2, 4, 7])

    def test_sommes(self):
        self.assertEqual(vm.somme("k", 1, 100), 5050)
        self.assertEqual(vm.somme("2^k", 0, 9), 1023)
        self.assertTrue(vm.egales(vm.somme("k", 1, "n"), "n(n+1)/2"))
        self.assertEqual(vm.somme("1/2^k", 1, "oo"), 1)


class Probabilites(unittest.TestCase):
    def test_conditionnement(self):
        self.assertEqual(vm.proba_conditionnelle("0.12", "0.4"), sp.Rational(3, 10))
        self.assertEqual(vm.probabilites_totales("0.3", "0.9", "0.2"), sp.Rational(41, 100))
        self.assertEqual(vm.bayes("0.3", "0.9", "0.2"), sp.Rational(27, 41))
        self.assertTrue(vm.independants("1/2", "1/3", "1/6"))
        self.assertFalse(vm.independants("1/2", "1/3", "1/5"))
        with self.assertRaises(ValueError):
            vm.proba_conditionnelle("0.1", "0")
        with self.assertRaises(ValueError):
            vm.probabilites_totales("1.2", "0.5", "0.5")

    def test_variable_aleatoire(self):
        self.assertEqual(vm.esperance([1, 2, 3], ["1/2", "1/4", "1/4"]), sp.Rational(7, 4))
        self.assertEqual(vm.variance([0, 1], ["1/2", "1/2"]), sp.Rational(1, 4))
        self.assertEqual(vm.ecart_type([0, 1], ["1/2", "1/2"]), sp.Rational(1, 2))
        with self.assertRaises(ValueError):
            vm.esperance([1, 2], ["1/2", "1/3"])

    def test_denombrement(self):
        self.assertEqual(vm.factorielle(5), 120)
        self.assertEqual(vm.coefficient_binomial(5, 2), 10)
        self.assertEqual(vm.coefficient_binomial(32, 5), 201376)

    def test_loi_binomiale(self):
        self.assertEqual(vm.binomiale(10, "1/2", 3), sp.Rational(15, 128))
        self.assertEqual(vm.binomiale(4, "1/2", 5), 0)
        self.assertEqual(vm.binomiale_cumulee(4, "1/2", 1), sp.Rational(5, 16))
        self.assertEqual(vm.binomiale_entre(4, "1/2", 1, 3), sp.Rational(7, 8))
        self.assertEqual(vm.binomiale_cumulee(6, "0.3", 6), 1)
        self.assertEqual(vm.esperance_binomiale(20, "0.3"), 6)
        self.assertEqual(vm.variance_binomiale(20, "0.3"), sp.Rational(21, 5))

    def test_arrondi_scolaire(self):
        self.assertEqual(vm.arrondi(vm.binomiale(10, "0.3", 2), 3), Decimal("0.233"))
        # 0,125 : round() de Python donnerait 0,12 (arrondi au pair).
        self.assertEqual(vm.arrondi("1/8", 2), Decimal("0.13"))
        self.assertEqual(vm.arrondi("sqrt(2)", 4), Decimal("1.4142"))


if __name__ == "__main__":
    unittest.main()
