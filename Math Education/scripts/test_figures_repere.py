"""Courbes du second degre dans un repere (figure `repere`, banque d'annales).

    .venv\\Scripts\\python.exe -m unittest discover -s scripts -p "test_figures_repere.py"
"""
import unittest

import figures


def repere(courbes, **autres):
    params = {"xmin": -5, "xmax": 4, "ymin": -5, "ymax": 6, "courbes": courbes}
    params.update(autres)
    return figures.rendre({"type": "repere", "params": params})


class SecondDegre(unittest.TestCase):
    def test_trinome_annale_se_trace(self):
        # f(x) = (x - 1)(x + 3) = x² + 2x - 3 : sommet (-1 ; -4), sur un noeud.
        svg = repere([{"sorte": "second_degre", "a": 1, "b": 2, "c": -3, "nom": "Cf"}])
        self.assertIn("<path", svg)

    def test_sommet_hors_noeud_refuse(self):
        # x² + x : sommet (-0,5 ; -0,25), pas un noeud.
        with self.assertRaises(figures.FigureInvalide):
            repere([{"sorte": "second_degre", "a": 1, "b": 1, "c": 0}])

    def test_a_nul_refuse(self):
        with self.assertRaises(figures.FigureInvalide):
            repere([{"sorte": "second_degre", "a": 0, "b": 1, "c": 0}])

    def test_intersection_avec_une_droite_sur_la_grille(self):
        # x² + 2x - 3 = x - 1 : x² + x - 2 = 0, x = 1 ou -2 ; points (1 ; 0) et (-2 ; -3).
        repere([{"sorte": "second_degre", "a": 1, "b": 2, "c": -3, "nom": "f"},
                {"sorte": "affine", "a": 1, "b": -1, "nom": "d"}])

    def test_intersection_hors_grille_refusee(self):
        # x² + 2x - 3 = 1 : x² + 2x - 4 = 0, racines irrationnelles.
        with self.assertRaises(figures.FigureInvalide):
            repere([{"sorte": "second_degre", "a": 1, "b": 2, "c": -3},
                    {"sorte": "affine", "a": 0, "b": 1}])

    def test_deux_paraboles_quelconques(self):
        # x² + 2x - 3 et -x² + 1 : 2x² + 2x - 4 = 0, x = 1 ou -2 ; (1 ; 0) et (-2 ; -3).
        repere([{"sorte": "second_degre", "a": 1, "b": 2, "c": -3},
                {"sorte": "carre", "a": -1, "b": 1}])

    def test_fonction_carre_inchangee(self):
        repere([{"sorte": "carre", "a": 1, "b": -4}, {"sorte": "affine", "a": 0, "b": 0}])


if __name__ == "__main__":
    unittest.main()
