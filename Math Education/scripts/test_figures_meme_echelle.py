"""Echelle commune des solides d'une figure, sur demande (`meme_echelle`)."""

from __future__ import annotations

import re
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import figures  # noqa: E402


def svg(params: dict) -> str:
    rendu = figures.rendre({"type": "solide", "params": params})
    return rendu[0] if isinstance(rendu, tuple) else rendu


def rayons_x(texte: str) -> list[float]:
    """Les demi-axes horizontaux des ellipses dessinees (bases des cylindres)."""
    return sorted(float(x) for x in re.findall(r'<ellipse[^>]*rx="([0-9.]+)"', texte))


CYLINDRES = [
    {"type": "cylindre", "nom": "1", "dimensions": {"rayon": 2, "hauteur": 2}},
    {"type": "cylindre", "nom": "2", "dimensions": {"rayon": 4, "hauteur": 4}},
]


class MemeEchelle(unittest.TestCase):
    def test_sans_option_chacun_remplit_sa_case(self):
        # Deux cylindres semblables : chacun a l'echelle de sa case, dessines pareils.
        r = rayons_x(svg({"solides": CYLINDRES}))
        self.assertAlmostEqual(r[0], r[-1], delta=0.2)

    def test_avec_option_les_rayons_sont_proportionnels(self):
        r = rayons_x(svg({"solides": CYLINDRES, "meme_echelle": True}))
        self.assertAlmostEqual(r[-1] / r[0], 2, delta=0.05)

    def test_refus(self):
        with self.assertRaises(figures.FigureInvalide):
            svg({"solides": CYLINDRES, "meme_echelle": "oui"})
        with self.assertRaises(figures.FigureInvalide):
            svg({"solides": [CYLINDRES[0], {"type": "cube"}], "meme_echelle": True})
        with self.assertRaises(figures.FigureInvalide):
            svg({"solides": [CYLINDRES[0], {**CYLINDRES[1], "unite": "m"}], "meme_echelle": True})

    def test_l_echelle_imposee_ne_fuit_pas_vers_la_figure_suivante(self):
        svg({"solides": CYLINDRES, "meme_echelle": True})
        self.assertIsNone(figures._ECHELLE["imposee"])


if __name__ == "__main__":
    unittest.main()
