"""Figures des sujets d'examen (A12) : le planisphere quadrille."""
import unittest

import figures

BASE = {"lon_min": -100, "lon_max": 0, "lat_min": -60, "lat_max": 20, "equateur": True, "greenwich": True,
        "points": [{"nom": "Rio de Janeiro", "lat": -22.9, "lon": -43.2}]}


class Planisphere(unittest.TestCase):
    def test_quadrillage_cale_sur_zero(self):
        svg = figures.rendre({"type": "planisphere", "params": BASE})
        self.assertIn("0°", svg)
        self.assertIn("20° S", svg)
        self.assertIn("40° O", svg)
        self.assertNotIn("10° S", svg)
        self.assertIn("Rio de Janeiro", svg)

    def test_point_hors_du_cadre_refuse(self):
        p = dict(BASE, points=[{"nom": "Tokyo", "lat": 35.7, "lon": 139.7}])
        with self.assertRaises(figures.FigureInvalide):
            figures.rendre({"type": "planisphere", "params": p})

    def test_bords_dans_le_desordre_refuses(self):
        with self.assertRaises(figures.FigureInvalide):
            figures.rendre({"type": "planisphere", "params": dict(BASE, lon_min=10, lon_max=-10)})


if __name__ == "__main__":
    unittest.main()
