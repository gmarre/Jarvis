"""Figure modele_barres (methode de Singapour) : morceaux inegaux et 20 parts (R8, 24 novembre 2026)."""
import re
import unittest

from figures import GENERATEURS, FigureInvalide


def dessiner(spec):
    return GENERATEURS[spec["type"]](spec["params"])


def _largeurs(svg: str) -> list[float]:
    return [float(w) for w in re.findall(r'<rect x="[^"]+" y="[^"]+" width="([^"]+)"', svg)]


class TestModeleBarres(unittest.TestCase):
    def test_morceaux_inegaux_proportionnels(self):
        # x + 14 = 39 : une barre de 39, en deux morceaux, 25 (inconnu) et 14.
        svg, alt = dessiner({"type": "modele_barres", "params": {
            "barres": [{"morceaux": [25, 14], "textes": ["?", "14"]}],
            "accolades": [{"texte": "39"}]}})
        a, b = _largeurs(svg)
        self.assertAlmostEqual(a / b, 25 / 14, places=1)
        self.assertIn("inégaux", alt)

    def test_longueur_par_defaut_somme_des_morceaux(self):
        # Une barre de 39 en [25, 14] et une barre de 25 : la seconde est aussi longue que le premier morceau.
        svg, _ = dessiner({"type": "modele_barres", "params": {
            "barres": [{"morceaux": [25, 14], "nom": "A"}, {"longueur": 25, "nom": "B"}]}})
        l = _largeurs(svg)
        self.assertAlmostEqual(l[0], l[2], places=0)

    def test_vingt_parts_et_pas_plus(self):
        dessiner({"type": "modele_barres", "params": {"barres": [{"parts": 20}]}})
        with self.assertRaises(FigureInvalide):
            dessiner({"type": "modele_barres", "params": {"barres": [{"parts": 21}]}})

    def test_parts_et_morceaux_exclusifs_et_morceau_trop_petit(self):
        with self.assertRaises(FigureInvalide):
            dessiner({"type": "modele_barres", "params": {"barres": [{"parts": 2, "morceaux": [1, 1]}]}})
        with self.assertRaises(FigureInvalide):
            dessiner({"type": "modele_barres", "params": {"barres": [{"morceaux": [100, 1]}]}})

    def test_accolade_sur_un_morceau_inegal(self):
        svg, _ = dessiner({"type": "modele_barres", "params": {
            "barres": [{"morceaux": [3, 1, 1]}],
            "accolades": [{"de": 1, "a": 3, "texte": "?"}]}})
        self.assertIn("<path", svg)


if __name__ == "__main__":
    unittest.main()
