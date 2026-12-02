"""Figure histogramme (2nde, K049, etape 14, 2 decembre 2026)."""
import re
import unittest

from figures import GENERATEURS, FigureInvalide


def dessiner(params):
    return GENERATEURS["histogramme"](params)


def _rectangles(svg: str) -> list[tuple[float, float, float]]:
    """(x, largeur, hauteur) de chaque rectangle de classe."""
    return [(float(x), float(w), float(h)) for x, w, h in
            re.findall(r'<rect x="([^"]+)" y="[^"]+" width="([^"]+)" height="([^"]+)"', svg)]


BASE = {"bornes": [20, 30, 40, 50, 60], "pas": 2, "nom_x": "âge (ans)", "nom_y": "effectif",
        "classes": [{"effectif": 6}, {"effectif": 10}, {"effectif": 7}, {"effectif": 3}]}


class TestHistogramme(unittest.TestCase):
    def test_rectangles_contigus_de_meme_largeur(self):
        svg, _ = dessiner(BASE)
        r = _rectangles(svg)
        self.assertEqual(len(r), 4)
        self.assertEqual(len({round(w, 1) for _, w, _ in r}), 1)
        for (x1, w1, _), (x2, _, _) in zip(r, r[1:]):
            self.assertAlmostEqual(x1 + w1, x2, places=0)

    def test_hauteurs_proportionnelles_aux_effectifs(self):
        r = _rectangles(dessiner(BASE)[0])
        self.assertAlmostEqual(r[1][2] / r[0][2], 10 / 6, places=2)

    def test_bornes_ecrites_sous_l_axe(self):
        svg, _ = dessiner(BASE)
        for b in ("20", "30", "40", "50", "60"):
            self.assertIn(f">{b}<", svg)

    def test_effectif_cherche_jamais_ecrit(self):
        p = dict(BASE, valeurs=True, classes=[{"effectif": 6}, {"effectif": 13, "cherche": True},
                                             {"effectif": 7}, {"effectif": 3}])
        svg, alt = dessiner(p)
        self.assertNotIn(">13<", svg)
        self.assertIn(">7<", svg)
        self.assertNotIn("13", alt)

    def test_texte_alternatif_sans_effectif(self):
        _, alt = dessiner(BASE)
        self.assertIn("4 classes de même amplitude, de 20 à 60", alt)
        for v in ("6", "10", "7", "3"):
            self.assertNotRegex(alt, rf"\b{v}\b")

    def test_classe_masquee(self):
        p = dict(BASE, classes=[{"effectif": 6}, {"effectif": 10, "masquee": True}, {"effectif": 7}, {"effectif": 3}])
        svg, _ = dessiner(p)
        self.assertEqual(len(_rectangles(svg)), 3)
        self.assertIn(">?<", svg)

    def test_refus(self):
        cas = [
            dict(BASE, bornes=[20, 30, 45, 50, 60]),                     # amplitudes differentes
            dict(BASE, classes=BASE["classes"][:3]),                     # une classe manque
            dict(BASE, classes=[{"effectif": 6.5}] + BASE["classes"][1:]),  # hors demi-graduation (pas 2)
            dict(BASE, bornes=[20, 30, 40]),                             # moins de 3 classes
            dict(BASE, pas=0.5),                                         # plus de 12 graduations
        ]
        for p in cas:
            with self.assertRaises(FigureInvalide):
                dessiner(p)


class TestBarreCombinante(unittest.TestCase):
    """S̄ (lettre + barre combinante) : la barre est tracee, la lettre ecrite seule (lot R2, etape 14)."""

    def test_barre_tracee_au_dessus_de_la_lettre(self):
        from figures import _texte
        svg = _texte(100, 50, "S" + chr(0x304), 14)
        self.assertIn(">S</text>", svg)
        self.assertNotIn(chr(0x304), svg)
        self.assertEqual(svg.count("<line"), 1)

    def test_texte_sans_barre_inchange(self):
        from figures import _texte
        self.assertNotIn("<line", _texte(100, 50, "S", 14))


if __name__ == "__main__":
    unittest.main()
