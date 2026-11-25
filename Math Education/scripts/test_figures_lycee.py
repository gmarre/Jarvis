"""Figures du lycee (L0a) : courbes inverse, racine carree et cube dans `repere`,
`tableau_variations`, `tableau_signes`. Cas justes et refus attendus.

    .venv\\Scripts\\python.exe -m unittest discover -s scripts -p "test_figures_lycee.py"
"""
import re
import unittest
from fractions import Fraction

import figures
from figures import FigureInvalide

MOINS = chr(0x2212)


def repere(courbes, **autres):
    params = {"xmin": -5, "xmax": 5, "ymin": -5, "ymax": 5, "courbes": courbes}
    params.update(autres)
    return figures.rendre({"type": "repere", "params": params})


def courbes(courbes_, **autres):
    params = {"xmin": -5, "xmax": 5, "ymin": -5, "ymax": 5, "courbes": courbes_}
    params.update(autres)
    bornes = {k: params[k] for k in ("xmin", "xmax", "ymin", "ymax")}
    return figures._courbes_repere(params, bornes, Fraction(1), Fraction(1))


def tv(**params):
    return figures.rendre({"type": "tableau_variations", "params": params})


def ts(**params):
    return figures.rendre({"type": "tableau_signes", "params": params})


def tailles(svg):
    return [int(t) for t in re.findall('font-size="([0-9]+)"', svg)]


def largeur(svg):
    return float(re.search('viewBox="0 0 ([0-9.]+) ', svg).group(1))


class LisibleAuTelephone:
    """Texte de 14 px au moins, figure d'au plus 328 px : rien n'est reduit."""

    def assertLisible(self, svg):
        self.assertTrue(tailles(svg))
        self.assertGreaterEqual(min(tailles(svg)), 14)
        self.assertLessEqual(largeur(svg), figures.LARGEUR_UTILE)


class Inverse(unittest.TestCase, LisibleAuTelephone):
    def test_deux_branches_rien_autour_de_zero(self):
        cb = courbes([{"sorte": "inverse", "a": 4, "nom": "f"}])[0]
        self.assertEqual(len(cb["morceaux"]), 2)
        for morceau in cb["morceaux"]:
            self.assertTrue(all(x < 0 for x, _ in morceau) or all(x > 0 for x, _ in morceau))
            self.assertTrue(all(-5 <= y <= 5 for _, y in morceau))

    def test_lectures_justes(self):
        # 4/x : image de 2, antecedent de -2 ; 1/x : image de 2 sur la demi-graduation.
        repere([{"sorte": "inverse", "a": 4, "nom": "f"}],
               lectures=[{"courbe": "f", "x": 2}, {"courbe": "f", "y": -2}])
        repere([{"sorte": "inverse", "a": 1, "nom": "g"}], lectures=[{"courbe": "g", "x": 2}])

    def test_lecture_en_zero_refusee(self):
        with self.assertRaisesRegex(FigureInvalide, "ensemble de définition"):
            repere([{"sorte": "inverse", "a": 4, "nom": "f"}], lectures=[{"courbe": "f", "x": 0}])

    def test_lecture_hors_grille_refusee(self):
        # 1/3 ne se lit pas sur la demi-graduation.
        with self.assertRaisesRegex(FigureInvalide, "demi-graduation"):
            repere([{"sorte": "inverse", "a": 1, "nom": "f"}], lectures=[{"courbe": "f", "x": 3}])

    def test_valeur_de_l_asymptote_sans_antecedent(self):
        with self.assertRaisesRegex(FigureInvalide, "antécédent"):
            repere([{"sorte": "inverse", "a": 2, "b": 1, "nom": "f"}], lectures=[{"courbe": "f", "y": 1}])

    def test_asymptotes_hors_quadrillage_refusees(self):
        with self.assertRaisesRegex(FigureInvalide, "asymptote y"):
            repere([{"sorte": "inverse", "a": 1, "b": "1/2"}])
        with self.assertRaisesRegex(FigureInvalide, "asymptote x"):
            repere([{"sorte": "inverse", "a": 1, "c": "1/2"}])

    def test_moins_de_deux_noeuds_refuse(self):
        with self.assertRaisesRegex(FigureInvalide, "deux nœuds"):
            repere([{"sorte": "inverse", "a": 7}])

    def test_asymptotes_en_pointilles(self):
        svg = repere([{"sorte": "inverse", "a": 2, "b": 1, "c": 1, "asymptotes": True}], ymax=6)
        self.assertEqual(svg.count('stroke-dasharray="5 4"'), 2)
        # Sans decalage, les asymptotes sont les axes : rien de plus.
        svg = repere([{"sorte": "inverse", "a": 4, "asymptotes": True}])
        self.assertEqual(svg.count('stroke-dasharray="5 4"'), 0)

    def test_intersections_avec_une_droite(self):
        # 4/x = x : (2 ; 2) et (-2 ; -2) ; 1/x = 2 : (1/2 ; 2), sur la demi-graduation.
        repere([{"sorte": "inverse", "a": 4}, {"sorte": "affine", "a": 1, "b": 0}])
        repere([{"sorte": "inverse", "a": 1}, {"sorte": "affine", "a": 0, "b": 2}])
        with self.assertRaisesRegex(FigureInvalide, "se coupent"):
            repere([{"sorte": "inverse", "a": 1}, {"sorte": "affine", "a": 0, "b": 3}])

    def test_texte_lisible(self):
        self.assertLisible(repere([{"sorte": "inverse", "a": 4, "nom": "f"}], etiquettes="une_sur_deux"))


class Racine(unittest.TestCase, LisibleAuTelephone):
    def setUp(self):
        self.cadre = {"xmin": -1, "xmax": 9, "ymin": -1, "ymax": 4}

    def test_partie_x_positif(self):
        cb = courbes([{"sorte": "racine", "a": 1}], **self.cadre)[0]
        self.assertEqual(len(cb["morceaux"]), 1)
        self.assertTrue(all(x >= 0 for x, _ in cb["morceaux"][0]))
        self.assertEqual(cb["morceaux"][0][0], (0.0, 0.0))

    def test_lectures_justes(self):
        repere([{"sorte": "racine", "a": 1, "nom": "f"}],
               lectures=[{"courbe": "f", "x": 4}, {"courbe": "f", "y": 3}], **self.cadre)

    def test_image_irrationnelle_refusee(self):
        with self.assertRaisesRegex(FigureInvalide, "demi-graduation"):
            repere([{"sorte": "racine", "a": 1, "nom": "f"}], lectures=[{"courbe": "f", "x": 2}], **self.cadre)

    def test_x_negatif_refuse(self):
        with self.assertRaisesRegex(FigureInvalide, "ensemble de définition"):
            repere([{"sorte": "racine", "a": 1, "nom": "f"}], lectures=[{"courbe": "f", "x": -1}], **self.cadre)

    def test_valeur_sous_l_origine_sans_antecedent(self):
        with self.assertRaisesRegex(FigureInvalide, "antécédent"):
            repere([{"sorte": "racine", "a": 1, "nom": "f"}], lectures=[{"courbe": "f", "y": -1}], **self.cadre)

    def test_refus_de_forme(self):
        with self.assertRaisesRegex(FigureInvalide, "origine"):
            repere([{"sorte": "racine", "a": 1, "b": "1/2"}], **self.cadre)
        with self.assertRaisesRegex(FigureInvalide, "xmax"):
            repere([{"sorte": "racine", "a": 1}], xmin=-4, xmax=0)
        with self.assertRaisesRegex(FigureInvalide, '"c"'):
            repere([{"sorte": "racine", "a": 1, "c": 1}], **self.cadre)
        with self.assertRaisesRegex(FigureInvalide, "asymptotes"):
            repere([{"sorte": "racine", "a": 1, "asymptotes": True}], **self.cadre)

    def test_texte_lisible(self):
        self.assertLisible(repere([{"sorte": "racine", "a": 1, "nom": "f"}], **self.cadre))


class Cube(unittest.TestCase, LisibleAuTelephone):
    def test_lectures_justes(self):
        repere([{"sorte": "cube", "a": 1, "nom": "f"}],
               lectures=[{"courbe": "f", "x": 1}, {"courbe": "f", "y": -1}], ymin=-6, ymax=6)
        # a = 1/2 : (2 ; 4) est un noeud.
        repere([{"sorte": "cube", "a": "1/2", "nom": "g"}], lectures=[{"courbe": "g", "x": 2}])

    def test_antecedent_irrationnel_refuse(self):
        with self.assertRaisesRegex(FigureInvalide, "demi-graduation"):
            repere([{"sorte": "cube", "a": 1, "nom": "f"}], lectures=[{"courbe": "f", "y": 2}])

    def test_intersections(self):
        # x³ = x : -1, 0, 1, sur les noeuds ; x³ = 2 : racine cubique de 2, refusee.
        repere([{"sorte": "cube", "a": 1}, {"sorte": "affine", "a": 1, "b": 0}])
        with self.assertRaisesRegex(FigureInvalide, "se coupent"):
            repere([{"sorte": "cube", "a": 1}, {"sorte": "affine", "a": 0, "b": 2}])
        figures.rendre({"type": "repere", "params": {
            "courbes": [{"sorte": "cube", "a": 1}, {"sorte": "affine", "a": 0, "b": 2}],
            "intersection_libre": True}})

    def test_centre_hors_noeud_refuse(self):
        with self.assertRaisesRegex(FigureInvalide, "centre"):
            repere([{"sorte": "cube", "a": 1, "b": "0,5"}])

    def test_a_nul_refuse(self):
        with self.assertRaises(FigureInvalide):
            repere([{"sorte": "cube", "a": 0}])


class GrandTexte(unittest.TestCase, LisibleAuTelephone):
    def test_par_defaut_avec_une_courbe_du_lycee(self):
        self.assertLisible(repere([{"sorte": "cube", "a": 1}, {"sorte": "affine", "a": 1, "b": 0}]))

    def test_sur_demande_pour_une_droite(self):
        self.assertLisible(repere([{"sorte": "affine", "a": 1, "b": 1, "nom": "d"}], grand_texte=True,
                                  nom_x="temps (s)"))

    def test_graduations_trop_serrees_refusees(self):
        with self.assertRaisesRegex(FigureInvalide, "trop serrées"):
            repere([{"sorte": "affine", "a": 1, "b": 0}], xmin=-8, xmax=8, grand_texte=True)
        repere([{"sorte": "affine", "a": 1, "b": 0}], xmin=-8, xmax=8, grand_texte=True, etiquettes="une_sur_deux")

    def test_figures_existantes_sans_grand_texte(self):
        svg = repere([{"sorte": "affine", "a": 1, "b": 0}])
        self.assertIn('font-size="11"', svg)
        with self.assertRaises(FigureInvalide):
            repere([{"sorte": "affine", "a": 1, "b": 0}], grand_texte="oui")


class SecondDegreLectureAntecedent(unittest.TestCase):
    def test_antecedents_d_une_courbe_second_degre(self):
        # Le controle « infinite d'antecedents » plantait sur second_degre (TypeError).
        repere([{"sorte": "second_degre", "a": 1, "b": 2, "c": -3, "nom": "f"}],
               lectures=[{"courbe": "f", "y": 0}])


class TableauVariations(unittest.TestCase, LisibleAuTelephone):
    def test_cas_justes(self):
        self.assertLisible(tv(x=["-∞", 0, "+∞"], fleches=["descend", "monte"], f=[None, 0, None], nom_f="x²"))
        self.assertLisible(tv(x=[-3, "-1/2", 2, 5], fleches=["monte", "descend", "monte"],
                              f=[-4, "13/4", "-2,5", 6]))
        self.assertLisible(tv(x=["-∞", 0, "+∞"], fleches=["descend", "descend"], interdites=[0],
                              f=[0, ["-∞", "+∞"], 0], nom_f="1/x"))
        # En 2nde, sans limites : rien aux bornes, double barre seule.
        tv(x=["-∞", 0, "+∞"], fleches=["descend", "descend"], interdites=[0])

    def test_valeur_en_haut_apres_une_montee(self):
        svg = tv(x=[-1, 2, 4], fleches=["monte", "descend"], f=[-2, 5, 1])
        y = {t: float(v) for v, t in re.findall('y="([0-9.]+)"[^>]*>([^<]+)</text>', svg)}
        self.assertLess(y["5"], y[MOINS + "2"])
        self.assertLess(y["5"], y["1"])

    def test_valeur_entre_deux_montees_au_milieu(self):
        svg = tv(x=[0, 1, 2], fleches=["monte", "monte"], f=[0, 1, 8])
        y = {t: float(v) for v, t in re.findall('y="([0-9.]+)"[^>]*>([^<]+)</text>', svg)}
        self.assertLess(y["8"], y["1"])
        self.assertLess(y["1"], y["0"])

    def test_texte_ecrit_sans_katex(self):
        svg = tv(x=["-∞", "-3/2", "+∞"], fleches=["monte", "descend"], f=[None, "9/4", None])
        self.assertIn(MOINS + "∞", svg)
        self.assertIn(MOINS + "3/2", svg)
        self.assertNotIn("$", svg)

    def test_refus_de_forme(self):
        with self.assertRaisesRegex(FigureInvalide, "une flèche par intervalle"):
            tv(x=[0, 1, 2], fleches=["monte"])
        with self.assertRaisesRegex(FigureInvalide, "une case par valeur"):
            tv(x=[0, 1, 2], fleches=["monte", "descend"], f=[0, 1])
        with self.assertRaisesRegex(FigureInvalide, "strictement croissantes"):
            tv(x=[0, 2, 1], fleches=["monte", "descend"])
        with self.assertRaisesRegex(FigureInvalide, "première"):
            tv(x=[0, "-∞", 2], fleches=["monte", "descend"])
        with self.assertRaisesRegex(FigureInvalide, "monte"):
            tv(x=[0, 1], fleches=["croissante"])
        with self.assertRaisesRegex(FigureInvalide, "ligne des x"):
            tv(x=[0, 1, 2], fleches=["monte", "monte"], interdites=[3])
        with self.assertRaisesRegex(FigureInvalide, "paire"):
            tv(x=[0, 1, 2], fleches=["monte", "monte"], f=[0, [1, 2], 3])

    def test_refus_de_coherence(self):
        with self.assertRaisesRegex(FigureInvalide, "flèche montante"):
            tv(x=[0, 1, 2], fleches=["monte", "descend"], f=[3, 1, 0])
        with self.assertRaisesRegex(FigureInvalide, "flèche descendante"):
            tv(x=[0, 1, 2], fleches=["monte", "descend"], f=[0, 3, 5])
        with self.assertRaisesRegex(FigureInvalide, "impossible"):
            tv(x=["-∞", 0], fleches=["monte"], f=["+∞", 1])
        with self.assertRaisesRegex(FigureInvalide, "valeur infinie"):
            tv(x=[0, 1, 2], fleches=["monte", "descend"], f=[0, "+∞", 1])

    def test_distracteur_accepte_un_tableau_faux(self):
        tv(x=[0, 1, 2], fleches=["monte", "descend"], f=[3, 1, 0], distracteur=True)
        with self.assertRaises(FigureInvalide):
            tv(x=[0, 2, 1], fleches=["monte", "descend"], distracteur=True)

    def test_trop_serre_refuse(self):
        with self.assertRaisesRegex(FigureInvalide, "trop serré"):
            tv(x=["-123/45", "-67/89", "-1/97", "11/97", "57/89", "113/45", "1234/7"],
               fleches=["monte", "descend"] * 3, f=["-123/45", "567/89", "-1/97", "117/97", "-57/89", "113/45", "-1"])


class TableauSignes(unittest.TestCase, LisibleAuTelephone):
    def test_produit_calcule(self):
        svg = ts(x=["-∞", -2, 3, "+∞"], facteurs=[{"nom": "x + 2"}, {"nom": "3 − x"}],
                 resultat={"nom": "(x + 2)(3 − x)"})
        self.assertLisible(svg)
        self.assertIn(f"(x + 2)(3 − x) : {MOINS}, 0 en {MOINS}2, +, 0 en 3, {MOINS}", svg)

    def test_quotient_double_barre(self):
        svg = ts(x=["-∞", "-1/2", 1, "+∞"],
                 facteurs=[{"nom": "2x + 1"}, {"nom": "x − 1", "denominateur": True}],
                 resultat={"nom": "f(x)", "signes": ["+", "-", "+"], "zeros": ["-1/2"], "interdites": [1]})
        self.assertLisible(svg)
        self.assertIn("double barre en 1", svg)

    def test_une_seule_ligne_affine(self):
        svg = ts(x=["-∞", 3, "+∞"], facteurs=[{"nom": "−2x + 6"}])
        self.assertIn(f"−2x + 6 : +, 0 en 3, {MOINS}", svg)

    def test_facteur_non_affine_donne_en_entier(self):
        ts(x=["-∞", 1, "+∞"], facteurs=[{"nom": "x² + 1", "signes": ["+", "+"]}, {"nom": "x − 1"}],
           resultat={"nom": "g(x)"})
        with self.assertRaisesRegex(FigureInvalide, "signes manquants"):
            ts(x=["-∞", 1, "+∞"], facteurs=[{"nom": "x² + 1"}, {"nom": "x − 1"}])
        with self.assertRaisesRegex(FigureInvalide, "change de signe"):
            ts(x=["-∞", 1, 2, "+∞"], facteurs=[{"nom": "u(x)", "signes": ["+", "-", "-"], "zeros": [2]},
                                               {"nom": "x − 1"}])

    def test_refus_du_produit(self):
        with self.assertRaisesRegex(FigureInvalide, "produit des signes"):
            ts(x=["-∞", -2, 3, "+∞"], facteurs=[{"nom": "x + 2"}, {"nom": "3 − x"}],
               resultat={"nom": "f(x)", "signes": ["+", "+", "-"], "zeros": [-2, 3]})

    def test_refus_des_zeros_du_resultat(self):
        x = ["-∞", -2, 3, "+∞"]
        fac = [{"nom": "x + 2"}, {"nom": "3 − x"}]
        with self.assertRaisesRegex(FigureInvalide, "0 attendu"):
            ts(x=x, facteurs=fac, resultat={"nom": "f(x)", "zeros": [-2]})
        with self.assertRaisesRegex(FigureInvalide, "aucun facteur"):
            ts(x=[-5, -2, 0, 3, 5], facteurs=[{"nom": "x + 2"}, {"nom": "3 − x"}, {"nom": "k", "signes": ["+"] * 4}],
               resultat={"nom": "f(x)", "zeros": [-2, 0, 3]})

    def test_refus_quotient(self):
        x = ["-∞", "-1/2", 1, "+∞"]
        fac = [{"nom": "2x + 1"}, {"nom": "x − 1", "denominateur": True}]
        with self.assertRaisesRegex(FigureInvalide, "double barre attendue"):
            ts(x=x, facteurs=fac, resultat={"nom": "f(x)", "zeros": ["-1/2", 1], "interdites": []})
        with self.assertRaisesRegex(FigureInvalide, "aucun dénominateur"):
            ts(x=x, facteurs=[{"nom": "2x + 1"}, {"nom": "x − 1"}],
               resultat={"nom": "f(x)", "zeros": ["-1/2"], "interdites": [1]})
        with self.assertRaisesRegex(FigureInvalide, "résultat"):
            ts(x=x, facteurs=fac)

    def test_refus_facteur_affine_faux(self):
        with self.assertRaisesRegex(FigureInvalide, "signe"):
            ts(x=["-∞", -2, "+∞"], facteurs=[{"nom": "x + 2", "signes": ["+", "-"]}])
        with self.assertRaisesRegex(FigureInvalide, "absente de la ligne des x"):
            ts(x=["-∞", -2, "+∞"], facteurs=[{"nom": "x + 5"}, {"nom": "x + 2"}])
        with self.assertRaisesRegex(FigureInvalide, "s'annule en"):
            ts(x=["-∞", -2, 2, "+∞"], facteurs=[{"nom": "x + 2", "zeros": [2]}, {"nom": "x − 2"}])

    def test_refus_de_forme(self):
        with self.assertRaisesRegex(FigureInvalide, "valeur inutile"):
            ts(x=["-∞", 0, 1, "+∞"], facteurs=[{"nom": "x − 1"}])
        with self.assertRaisesRegex(FigureInvalide, "un signe par intervalle"):
            ts(x=["-∞", 1, "+∞"], facteurs=[{"nom": "x − 1", "signes": ["-"]}])
        with self.assertRaisesRegex(FigureInvalide, "ligne des x"):
            ts(x=["-∞", 1, "+∞"], facteurs=[{"nom": "u", "signes": ["-", "+"], "zeros": [2]}])
        with self.assertRaisesRegex(FigureInvalide, "ligne du résultat"):
            ts(x=["-∞", 1, "+∞"], facteurs=[{"nom": "x − 1", "interdites": [1]}])

    def test_distracteur(self):
        ts(x=["-∞", -2, 3, "+∞"], facteurs=[{"nom": "x + 2"}, {"nom": "3 − x"}],
           resultat={"nom": "f(x)", "signes": ["+", "-", "+"], "zeros": [-2, 3]}, distracteur=True)

    def test_lecture_des_noms_affines(self):
        lu = figures._affine_du_nom
        self.assertEqual(lu("2x − 4", "x"), (2, -4))
        self.assertEqual(lu("3 − x", "x"), (-1, 3))
        self.assertEqual(lu("(x + 1)", "x"), (1, 1))
        self.assertEqual(lu("−x", "x"), (-1, 0))
        self.assertEqual(lu("1/2x + 3", "x"), (Fraction(1, 2), 3))
        self.assertEqual(lu("0,5x", "x"), (Fraction(1, 2), 0))
        self.assertIsNone(lu("x²", "x"))
        self.assertIsNone(lu("(x + 2)(3 − x)", "x"))
        self.assertIsNone(lu("2(x + 1)", "x"))
        self.assertIsNone(lu("f(x)", "x"))


def dg(**params):
    params.setdefault("min", -4)
    params.setdefault("max", 5)
    return figures.rendre({"type": "droite_graduee", "params": params})


def morceaux_svg(svg):
    """Chemins des crochets d'intervalle : (x du trait vertical, x des becs)."""
    return [(float(a), float(b)) for b, a in re.findall('d="M([0-9.]+),[0-9.]+ H([0-9.]+) V', svg)]


class DroiteIntervalles(unittest.TestCase, LisibleAuTelephone):
    def test_intervalle_borne(self):
        svg = dg(intervalles=[{"intervalle": "]−2 ; 3]", "nom": "I"}])
        self.assertLisible(svg)
        (xg, bec_g), (xd, bec_d) = morceaux_svg(svg)
        # Ouvert a gauche : bec vers l'exterieur (a gauche) ; ferme a droite : bec vers l'interieur.
        self.assertLess(bec_g, xg)
        self.assertLess(bec_d, xd)

    def test_crochet_ferme_a_gauche(self):
        (xg, bec_g), (xd, bec_d) = morceaux_svg(dg(intervalles=[{"intervalle": "[−2 ; 3["}]))
        self.assertGreater(bec_g, xg)
        self.assertGreater(bec_d, xd)

    def test_vers_l_infini(self):
        svg = dg(intervalles=[{"intervalle": "]−∞ ; 2]"}])
        self.assertEqual(len(morceaux_svg(svg)), 1)
        self.assertIn("l11,-6 v12 z", svg)          # fleche vers la gauche

    def test_deux_rangees(self):
        svg = dg(intervalles=[{"intervalle": "]−∞ ; 2]", "nom": "I"}, {"intervalle": "[−1 ; +∞[", "nom": "J"}])
        self.assertLisible(svg)
        self.assertIn('stroke="#c2410c" stroke-width="5"', svg)
        self.assertIn(">I</text>", svg)
        self.assertIn(">J</text>", svg)

    def test_borne_hors_graduation_ecrite(self):
        svg = dg(min=-1, max=4, intervalles=[{"intervalle": "[√2 ; +∞["}])
        self.assertIn(">√2</text>", svg)
        self.assertNotIn("1,41", svg)

    def test_refus(self):
        with self.assertRaisesRegex(FigureInvalide, "toujours ouvert"):
            dg(intervalles=[{"intervalle": "[−∞ ; 2]"}])
        with self.assertRaisesRegex(FigureInvalide, "plus petite"):
            dg(intervalles=[{"intervalle": "[3 ; 1]"}])
        with self.assertRaisesRegex(FigureInvalide, "hors de la droite"):
            dg(intervalles=[{"intervalle": "[0 ; 7]"}])
        with self.assertRaisesRegex(FigureInvalide, "s'écrit"):
            dg(intervalles=[{"intervalle": "(0 ; 2)"}])
        with self.assertRaisesRegex(FigureInvalide, "−∞ à gauche"):
            dg(intervalles=[{"intervalle": "]+∞ ; 2]"}])
        with self.assertRaisesRegex(FigureInvalide, "1 ou 2"):
            dg(intervalles=[{"intervalle": "[0 ; 1]"}] * 3)
        with self.assertRaisesRegex(FigureInvalide, "fleches"):
            dg(intervalles=[{"intervalle": "[0 ; 1]"}], fleches=[{"de": 0, "a": 2}])
        with self.assertRaisesRegex(FigureInvalide, "horizontale"):
            dg(intervalles=[{"intervalle": "[0 ; 1]"}], orientation="verticale")


class DroiteReels(unittest.TestCase, LisibleAuTelephone):
    def test_points_hors_graduation(self):
        svg = dg(min=-3, max=4, reels=[{"valeur": "−7/3", "nom": "A"}, {"valeur": "√2", "nom": "B"},
                                       {"valeur": "π", "nom": "C"}])
        self.assertLisible(svg)
        for t in (MOINS + "7/3", "√2", "π"):
            self.assertIn(f">{t}</text>", svg)
        textes = " ".join(re.findall(">([^<]*)</text>", svg))
        self.assertNotRegex(textes, "[0-9],[0-9]")       # aucune valeur decimale approchee

    def test_position_exacte(self):
        svg = dg(min=0, max=2, reels=[{"valeur": "√2", "nom": "B"}])
        cx = [float(v) for v in re.findall('circle cx="([0-9.]+)"', svg)]
        x0, x2 = 22 + 16, 328 - 22 - 16
        self.assertAlmostEqual(cx[0], x0 + (x2 - x0) * 2 ** 0.5 / 2, delta=0.06)

    def test_lecture_des_reels(self):
        lu = figures._reel
        self.assertEqual(lu("−7/3", "r")[1], Fraction(-7, 3))
        self.assertAlmostEqual(lu("2√3", "r")[0], 2 * 3 ** 0.5)
        self.assertAlmostEqual(lu("−π/2", "r")[0], -3.14159265 / 2)
        self.assertAlmostEqual(lu("1 + √2", "r")[0], 1 + 2 ** 0.5)
        self.assertEqual(lu("√9", "r")[1], 3)
        self.assertEqual(lu("2,5", "r")[2], "2,5")
        self.assertIsNone(lu("√2", "r")[1])

    def test_refus(self):
        with self.assertRaisesRegex(FigureInvalide, "décimale approchée"):
            dg(reels=[{"valeur": "√2", "nom": "B", "etiquette": "≈ 1,41"}])
        with self.assertRaisesRegex(FigureInvalide, "hors de la droite"):
            dg(min=-1, max=1, reels=[{"valeur": "π"}])
        with self.assertRaisesRegex(FigureInvalide, "chiffres"):
            dg(reels=[{"valeur": "racine de 2"}])
        with self.assertRaisesRegex(FigureInvalide, "négatif"):
            dg(reels=[{"valeur": "√(−2)"}])
        with self.assertRaisesRegex(FigureInvalide, "chevauchent"):
            dg(reels=[{"valeur": "√2", "nom": "A"}, {"valeur": "3/2", "nom": "B"}])

    def test_etiquette_libre_permise(self):
        dg(reels=[{"valeur": "√2", "nom": "B", "etiquette": "b"}])
        dg(reels=[{"valeur": "5/2", "nom": "B", "etiquette": "2,5"}])


class DroiteSansZero(unittest.TestCase, LisibleAuTelephone):
    def test_zoom_autour_de_racine_de_2(self):
        svg = dg(min=1.4, max=1.5, pas=0.01, sans_zero=True, etiquettes=[1.4, 1.42, 1.44, 1.46, 1.48, 1.5],
                 reels=[{"valeur": "√2", "nom": "M"}])
        self.assertLisible(svg)

    def test_zero_toujours_exige_sans_le_dire(self):
        with self.assertRaisesRegex(FigureInvalide, "sans_zero"):
            dg(min=1, max=5, grand_texte=True)
        with self.assertRaisesRegex(FigureInvalide, "contenir 0"):
            dg(min=1, max=5)

    def test_graduations_trop_serrees(self):
        with self.assertRaisesRegex(FigureInvalide, "chevauchent"):
            dg(min=-10, max=10, grand_texte=True)

    def test_college_inchange(self):
        svg = dg(min=-5, max=5)
        self.assertIn('width="420"', svg)
        self.assertIn('font-size="13"', svg)
        with self.assertRaisesRegex(FigureInvalide, "grand texte"):
            dg(intervalles=[{"intervalle": "[0 ; 1]"}], grand_texte=False)


PTS = [[-4, -2], [-1, 3], [2, -1], [4, 2]]


class CourbeLisse(unittest.TestCase, LisibleAuTelephone):
    def lisse(self, **cb):
        return dict({"sorte": "lisse", "points": PTS, "nom": "f"}, **cb)

    def test_trace_et_lisibilite(self):
        self.assertLisible(repere([self.lisse()], ymin=-3, ymax=4))

    def test_passe_par_les_points_monotone_entre_eux(self):
        fl = courbes([self.lisse()])[0]["fonction"][1]
        for x, y in PTS:
            self.assertAlmostEqual(fl.flottant(float(x)), y)
        for (xa, ya), (xb, yb) in zip(PTS, PTS[1:]):
            vals = [fl.flottant(xa + (xb - xa) * i / 200) for i in range(201)]
            diffs = [b - a for a, b in zip(vals, vals[1:])]
            self.assertTrue(all(d >= -1e-12 for d in diffs) or all(d <= 1e-12 for d in diffs))
            self.assertGreaterEqual(min(vals), min(ya, yb) - 1e-12)
            self.assertLessEqual(max(vals), max(ya, yb) + 1e-12)

    def test_tangente_horizontale_aux_extremums(self):
        fl = courbes([self.lisse()])[0]["fonction"][1]
        e = 1e-6
        for x in (-1, 2):
            self.assertAlmostEqual((fl.flottant(x + e) - fl.flottant(x - e)) / (2 * e), 0, places=4)

    def test_bornes_marquees(self):
        svg = repere([self.lisse(bornes=["fermee", "ouverte"])], ymin=-3, ymax=4)
        self.assertEqual(svg.count('r="4.5" fill="#2563eb"'), 1)
        self.assertEqual(svg.count('r="4.5" fill="#ffffff"'), 1)

    def test_lectures_sur_les_points_donnes(self):
        repere([self.lisse()], lectures=[{"courbe": "f", "x": -1}, {"courbe": "f", "y": 3}])

    def test_lecture_hors_point_donne_refusee(self):
        with self.assertRaisesRegex(FigureInvalide, "aucun point donné"):
            repere([self.lisse()], lectures=[{"courbe": "f", "x": 0}])
        with self.assertRaisesRegex(FigureInvalide, "hors des points donnés"):
            repere([self.lisse()], lectures=[{"courbe": "f", "y": 0}])
        with self.assertRaisesRegex(FigureInvalide, "ensemble de définition"):
            repere([self.lisse(bornes="ouvertes")], lectures=[{"courbe": "f", "x": 4}])
        with self.assertRaisesRegex(FigureInvalide, "palier"):
            repere([self.lisse(points=[[0, 1], [2, 1], [3, 3]])], lectures=[{"courbe": "f", "y": 1}])

    def test_intersections(self):
        # y = 3 touche le maximum (-1 ; 3), un point donne : accepte.
        repere([self.lisse(), {"sorte": "affine", "a": 0, "b": 3}])
        with self.assertRaisesRegex(FigureInvalide, "hors des points donnés"):
            repere([self.lisse(), {"sorte": "affine", "a": 0, "b": 1}])
        # Contact a une borne ouverte : pas un point de la courbe, pas d'intersection.
        repere([self.lisse(points=[[-3, 1], [-1, -2], [1, 1], [3, 3], [5, 1]], bornes=["fermee", "ouverte"]),
                {"sorte": "affine", "a": 0, "b": 1}], xmin=-4, xmax=6)

    def test_refus_de_forme(self):
        with self.assertRaisesRegex(FigureInvalide, "strictement croissantes"):
            repere([self.lisse(points=[[0, 0], [0, 1]])])
        with self.assertRaisesRegex(FigureInvalide, "demi-graduation"):
            repere([self.lisse(points=[[0, 0], ["1/3", 1]])])
        with self.assertRaisesRegex(FigureInvalide, "2 à 15"):
            repere([self.lisse(points=[[0, 0]])])
        with self.assertRaisesRegex(FigureInvalide, "bornes"):
            repere([self.lisse(bornes="fermé")])


if __name__ == "__main__":
    unittest.main()
