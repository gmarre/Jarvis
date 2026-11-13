"""Figure « scratch » (domaine Q, A12) : programmes Scratch 3 en blocs empiles."""
import re
import unittest

import figures


def rendre(blocs, **params):
    return figures.rendre({"type": "scratch", "params": dict(params, scripts=[{"blocs": blocs}])})


def alt(blocs, **params):
    return figures.GENERATEURS["scratch"](dict(params, scripts=[{"blocs": blocs}]))[1]


CARRE = [
    {"cat": "evenement", "texte": "quand [drapeau] est cliqué"},
    {"cat": "stylo", "texte": "stylo en position d'écriture"},
    {"cat": "controle", "texte": "répéter (4) fois", "corps": [
        {"cat": "mouvement", "texte": "avancer de (50) pas"},
        {"cat": "mouvement", "texte": "tourner ↻ de (90) degrés"}]},
]

SI_SINON = [
    {"cat": "evenement", "texte": "quand [drapeau] est cliqué"},
    {"cat": "controle", "texte": "si <(x) > (3)> alors",
     "corps": [{"cat": "apparence", "texte": "dire [Grand]"}],
     "sinon": [{"cat": "apparence", "texte": "dire [Petit]"}]},
    {"cat": "controle", "texte": "stop [tout v]"},
]


def largeur(svg: str) -> float:
    return float(re.search(r'viewBox="0 0 ([\d.]+) ', svg).group(1))


class Programmes(unittest.TestCase):
    def test_carre(self):
        svg = rendre(CARRE, numeros=True)
        self.assertTrue(svg.startswith("<svg"))
        self.assertIn("#FFBF00", svg)                 # chapeau evenement
        self.assertIn("#0FBD8C", svg)                 # stylo
        self.assertIn("#4CBF56", svg)                 # drapeau vert dessine
        self.assertNotIn("↻", svg)                    # fleche dessinee, pas un caractere
        self.assertIn(">50</text>", svg)
        for n in range(1, 6):                         # 5 blocs numerotes
            self.assertIn(f">{n}</text>", svg)
        self.assertNotIn(">6</text>", svg)
        self.assertLessEqual(largeur(svg), 360)

    def test_si_sinon(self):
        svg = rendre(SI_SINON)
        self.assertIn(">sinon</text>", svg)
        self.assertIn("<polygon", svg)                # booleen en hexagone
        self.assertIn("#59C059", svg)                 # x > 3 : operateurs
        self.assertIn("#FF8C1A", svg)                 # (x) : reporteur variable
        # deux bouches : le chemin du bloc en C a deux ergots interieurs
        chemin_c = [d for d in re.findall(r'<path d="([^"]+)" fill="#FFAB19"', svg) if d.count("l -4 4") >= 2]
        self.assertEqual(len(chemin_c), 1)

    def test_bloc_de_fin_sans_ergot(self):
        svg = rendre(SI_SINON)
        stop = re.findall(r'<path d="([^"]+)" fill="#FFAB19"', svg)[-1]
        self.assertNotIn("l -4 4", stop)

    def test_texte_lisible(self):
        for cat, (fond, _) in figures.SCRATCH_CATEGORIES.items():
            texte = figures._scratch_texte_bloc(fond)
            self.assertGreaterEqual(figures._contraste(texte, fond), 4.5, cat)
        self.assertGreaterEqual(figures._contraste(figures.SCRATCH_CHAMP_TEXTE, "#FFFFFF"), 4.5)

    def test_categories_devinees_et_forcees(self):
        ctx = {"parametres": {"côté"}}
        self.assertEqual(figures._scratch_cat_rond([("texte", "abscisse x")], ctx), "mouvement")
        self.assertEqual(figures._scratch_cat_rond([("texte", "côté")], ctx), "mes_blocs")
        self.assertEqual(figures._scratch_cat_rond([("texte", "longueur")], ctx), "variables")
        self.assertEqual(figures._scratch_cat_hexa([("texte", "touche"), ("carre", "a", True), ("texte", "pressée ?")]),
                         "capteurs")
        svg = rendre([{"cat": "apparence", "texte": "dire (score :: listes)"}])
        self.assertIn("#FF661A", svg)

    def test_plusieurs_scripts(self):
        svg = figures.rendre({"type": "scratch", "params": {"numeros": True, "scripts": [
            {"titre": "Chat", "blocs": CARRE}, {"titre": "Balle", "blocs": SI_SINON}]}})
        self.assertIn(">Chat</text>", svg)
        self.assertIn(">8</text>", svg)               # numerotation continue


class Refus(unittest.TestCase):
    def refuse(self, blocs, motif, **params):
        with self.assertRaisesRegex(figures.FigureInvalide, motif):
            rendre(blocs, **params)

    def test_categorie_inconnue(self):
        self.refuse([{"cat": "magie", "texte": "avancer"}], "categorie")

    def test_profondeur(self):
        bloc = {"cat": "mouvement", "texte": "avancer de (1) pas"}
        for _ in range(4):
            bloc = {"cat": "controle", "texte": "répéter (2) fois", "corps": [bloc]}
        self.refuse([bloc], "imbriques")
        rendre([bloc["corps"][0]])                   # 3 niveaux : accepte

    def test_chapeau_ailleurs_qu_en_tete(self):
        self.refuse([{"cat": "mouvement", "texte": "avancer de (1) pas"},
                     {"cat": "evenement", "texte": "quand [drapeau] est cliqué"}], "chapeau")
        self.refuse([{"cat": "controle", "texte": "répéter (2) fois",
                      "corps": [{"cat": "evenement", "texte": "quand je reçois [m v]"}]}], "chapeau")

    def test_bloc_apres_un_bloc_de_fin(self):
        self.refuse([{"cat": "controle", "texte": "stop [tout v]"},
                     {"cat": "mouvement", "texte": "avancer de (1) pas"}], "bloc de fin")
        self.refuse([{"cat": "controle", "texte": "répéter indéfiniment", "corps": []},
                     {"cat": "mouvement", "texte": "avancer de (1) pas"}], "bloc de fin")

    def test_champs_mal_fermes(self):
        for texte in ("avancer de (50 pas", "avancer de 50) pas", "dire [Bonjour",
                      "si <(x) > (3) alors", "dire (x]"):
            self.refuse([{"cat": "mouvement", "texte": texte}], "ferme|ouverture")

    def test_trop_large(self):
        self.refuse([{"cat": "apparence", "texte": "dire [un message bien trop long pour un écran] pendant (2) secondes"}],
                    "trop large")

    def test_bloc_en_c_sans_corps(self):
        self.refuse([{"cat": "controle", "texte": "répéter (4) fois"}], "corps")

    def test_cle_inconnue(self):
        self.refuse([{"cat": "controle", "texte": "répéter (4) fois", "corp": []}], "inconnue")


class TexteAlternatif(unittest.TestCase):
    def test_carre_indente(self):
        t = alt(CARRE, numeros=True)
        self.assertEqual(t.split("\n"), [
            "Programme Scratch.",
            "ligne 1 : quand le drapeau vert est cliqué.",
            "ligne 2 : stylo en position d'écriture.",
            "ligne 3 : répéter 4 fois :",
            "  ligne 4 : avancer de 50 pas.",
            "  ligne 5 : tourner à droite de 90 degrés.",
            "fin de la boucle.",
        ])

    def test_si_sinon(self):
        t = alt(SI_SINON)
        self.assertIn("si x > 3 alors :\n  dire Grand.\nsinon :\n  dire Petit.\nfin du si.\nstop tout.", t)

    def test_operations_et_couleur(self):
        t = alt([{"cat": "variables", "texte": "mettre [y v] à (((x) + (1)) * (2))"},
                 {"cat": "controle", "texte": "attendre jusqu'à ce que <couleur [#ff0000] touchée ?>"}])
        self.assertIn("mettre y à (x + 1) × 2.", t)
        self.assertIn("couleur rouge touchée ?", t)

    def test_alt_dans_le_titre(self):
        svg = rendre(CARRE)
        self.assertIn("<title>Programme Scratch.\nquand le drapeau vert est cliqué.", svg)



class TexteAlternatif(unittest.TestCase):
    def test_alt_pose_a_la_main_remplace_le_titre_sur_plusieurs_lignes(self):
        # Le titre automatique d'un programme tient sur plusieurs lignes.
        spec = {"type": "scratch", "alt": "Programme du lutin : la variable n vaut 3 a la fin. Chemin C:\\x",
                "params": {"scripts": [{"blocs": [{"cat": "evenement", "texte": "quand [drapeau] est cliqué"},
                                                   {"cat": "variables", "texte": "mettre [n v] à (3)"}]}]}}
        svg = figures.rendre(spec)
        self.assertEqual(len(re.findall(r"<title>", svg)), 1)
        self.assertIn("<title>Programme du lutin : la variable n vaut 3 a la fin. Chemin C:\\x</title>", svg)
        self.assertNotIn("quand le drapeau vert est cliqué", svg.split("</title>")[0])
    def test_nombre_negatif_lu_moins(self):
        svg = figures.rendre({"type": "scratch", "params": {"scripts": [{"blocs": [
            {"cat": "variables", "texte": "mettre [x v] à (-2)"},
            {"cat": "variables", "texte": "mettre [y v] à ((x) - (3))"}]}]}})
        titre = svg.split("</title>")[0]
        self.assertIn("−2", titre)
        self.assertNotIn("-2", titre)

if __name__ == "__main__":
    unittest.main()
