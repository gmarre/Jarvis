"""Figure arbre : grand_texte et barre des contraires (relecture de MM-L-04, 2 decembre 2026)."""
import re
import unittest

from figures import GENERATEURS, FigureInvalide


def dessiner(params):
    return GENERATEURS["arbre"](params)


T_BARRE = "T" + chr(0x304)
BASE = {"branches": [
    {"nom": "C", "proba": "0,2", "branches": [{"nom": "T", "proba": "0,9"}, {"nom": T_BARRE, "proba": "0,1"}]},
    {"nom": "C" + chr(0x304), "proba": "0,8", "branches": [{"nom": "T", "proba": "0,3"}, {"nom": T_BARRE, "proba": "0,7"}]},
]}


def tailles(svg: str) -> set[int]:
    return {int(t) for t in re.findall(r'font-size="(\d+)"', svg)}


class TestArbre(unittest.TestCase):
    def test_sans_grand_texte_inchange(self):
        svg, _ = dessiner(BASE)
        self.assertEqual(tailles(svg), {12, 13})
        self.assertIn('viewBox="0 0 360 ', svg)

    def test_grand_texte_agrandit_noms_et_probabilites(self):
        petit, _ = dessiner(BASE)
        grand, _ = dessiner(dict(BASE, grand_texte=True))
        self.assertEqual(tailles(grand), {14, 15})
        hauteur = lambda svg: float(re.search(r'viewBox="0 0 360 ([\d.]+)"', svg).group(1))
        self.assertGreater(hauteur(grand), hauteur(petit))

    def test_grand_texte_booleen(self):
        with self.assertRaises(FigureInvalide):
            dessiner(dict(BASE, grand_texte="oui"))

    def test_barre_au_dessus_des_capitales(self):
        """La barre de T̄ laisse un blanc au-dessus du haut plat de T (0,72 de la taille environ)."""
        svg, _ = dessiner(BASE)
        for x1, y1, x2, y2 in re.findall(r'<line x1="([\d.]+)" y1="([\d.]+)" x2="([\d.]+)" y2="([\d.]+)" stroke="[^"]+" stroke-width="1.4"/>', svg):
            self.assertEqual(y1, y2)
        texte = re.search(r'<text x="[\d.]+" y="([\d.]+)" font-size="13"[^>]*>T</text><line x1="[\d.]+" y1="([\d.]+)"', svg)
        self.assertIsNotNone(texte, "T barre : lettre puis barre tracee")
        base, barre = float(texte.group(1)), float(texte.group(2))
        self.assertGreaterEqual(base - barre, 0.95 * 13)


if __name__ == "__main__":
    unittest.main()
