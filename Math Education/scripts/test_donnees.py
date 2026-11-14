"""Tests de scripts/donnees.py (données reprises, A12 étape T0).

Les règles se testent sur de petits index écrits ici ; un seul test lit tout
le contenu (l'index se recalcule à chaque appel, aucun registre stocké).

    .venv\\Scripts\\python.exe -m unittest scripts.test_donnees
"""
import json
import sys
import tempfile
import unittest
from fractions import Fraction
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import donnees as d  # noqa: E402


def bloc(lieu, texte, comps=(), sorte="exercice"):
    return d._bloc(lieu, sorte, {"statement": texte}, comps=comps)


def index(*blocs):
    return d.Index(list(blocs))


class LectureDesNombres(unittest.TestCase):
    def test_valeurs_utiles_seulement(self):
        # Petits entiers et constantes de structure ne signent rien.
        self.assertEqual(d.nombres("3 cartons de 12 œufs, angle de 90°, 100 %, 1 000 m"), set())
        self.assertEqual(d.nombres("AM = 3,464 m et 25 élèves"), {Fraction("3.464"), Fraction(25)})

    def test_milliers_virgule_et_point(self):
        self.assertEqual(d.nombres("1 200 € puis 1 350 € et 2\\,500 €"), {Fraction(1200), Fraction(1350), Fraction(2500)})
        self.assertEqual(d.nombres("1{,}5 L ou 1.5 L"), {Fraction(3, 2)})

    def test_fractions_valeur_et_termes(self):
        self.assertEqual(d.nombres("$\\frac{2}{5}$"), {Fraction(2, 5)})
        self.assertEqual(d.nombres("15/40"), {Fraction(15), Fraction(40), Fraction(3, 8)})

    def test_valeur_donnee_par_l_appelant(self):
        self.assertEqual(d.valeur("2/5"), Fraction("0.4"))
        self.assertEqual(d.valeur("3,46"), Fraction("3.46"))
        self.assertEqual(d.valeur(3.46), Fraction("3.46"))
        self.assertEqual(d.valeur("−7"), Fraction(7))
        self.assertEqual(d.valeur("1 200"), Fraction(1200))
        with self.assertRaises(ValueError):
            d.valeur("abc")

    def test_ecriture(self):
        self.assertEqual(d.fmt(Fraction("1.73205")), "1,73205")
        self.assertEqual(d.fmt(Fraction(1, 3)), "1/3")
        self.assertEqual(d.fmt(Fraction(42)), "42")


class Libre(unittest.TestCase):
    def setUp(self):
        self.i = index(
            bloc("EX-G063-M-01", "Le triangle a pour côtés 24 cm et 32 cm ; AM = 3,464 m.", ["G063"]),
            bloc("EX-B001-D-01", "Paul a 24 billes, Léa en a 32.", ["B001"]),
            bloc("SX-K010-01", "La moyenne vaut 17,5.", ["K010"]),
        )

    def test_couple_pris_et_ou(self):
        v = self.i.libre([24, 32])
        self.assertFalse(v.libre)
        self.assertEqual(sorted(v.lieux), ["EX-B001-D-01", "EX-G063-M-01"])
        self.assertTrue(self.i.libre(["24", "17,5"]).libre)

    def test_couple_dans_une_competence(self):
        v = self.i.libre([24, 32], competence="G063")
        self.assertEqual(v.lieux, ["EX-G063-M-01"])
        self.assertTrue(self.i.libre([24, 32], competence="K010").libre)

    def test_valeur_rare_seule(self):
        self.assertFalse(self.i.libre([3.464]).libre)
        self.assertTrue(self.i.libre([3.465]).libre)

    def test_valeur_courante_seule(self):
        # 24 dans plus de RARE blocs : seule, elle ne dit rien ; dans la compétence demandée, si.
        i = d.Index([bloc(f"EX-B00{n}", "Il y a 24 pommes.", ["B001"]) for n in range(d.RARE + 1)])
        self.assertTrue(i.libre([24]).libre)
        self.assertFalse(i.libre([24], competence="B001").libre)

    def test_petits_entiers_rien_a_chercher(self):
        v = self.i.libre([3, 4, 5])
        self.assertTrue(v.libre)
        self.assertIn("rien à chercher", v.raison)

    def test_exclure_le_brouillon_verifie(self):
        self.assertTrue(self.i.libre([3.464], exclure=["EX-G063"]).libre)

    def test_valeurs_rares_d_un_bloc(self):
        self.assertEqual(self.i.rares("SX-K010-01"), {Fraction("17.5")})

    def test_expression_normalisee(self):
        i = index(bloc("EX-F021-M-01", "Développer $(2x + 1)^2$ : on trouve $4x^{2} + 4x + 1$."))
        self.assertFalse(i.expression_libre(["(2x+1)²"]).libre)
        self.assertFalse(i.expression_libre(["4x²+4x+1"]).libre)
        # « x²+4x+1 » n'est pas « 4x²+4x+1 », ni « (2x+1)² » un « (2x+11)² ».
        self.assertTrue(i.expression_libre(["(2x+11)²"]).libre)
        self.assertTrue(i.expression_libre(["x²+4x+1"]).libre)


class Generateurs(unittest.TestCase):
    def setUp(self):
        # Le triangle 30-40-50 et le couple 456-1560 sont pris.
        self.i = index(
            bloc("EX-G001", "Un triangle de côtés 30 cm, 40 cm et 50 cm."),
            bloc("EX-A001", "Calculer le PGCD de 456 et 1 560."),
            bloc("EX-F001", "Développer (3x + 10)² = 9x² + 60x + 100."),
        )

    def test_triplets_primitifs(self):
        t = d.triplets_primitifs(30)
        self.assertEqual(t, [(3, 4, 5), (5, 12, 13), (8, 15, 17), (7, 24, 25), (20, 21, 29)])

    def test_triangles_entiers_libres_seulement(self):
        res = d.triangles_rectangles(self.i, nombre=5000, hyp_max=30, graine=0)
        cotes = {(t["a"], t["b"], t["c"]) for t in res}
        self.assertNotIn((Fraction(30), Fraction(40), Fraction(50)), cotes)
        for t in res:
            self.assertEqual(t["a"] ** 2 + t["b"] ** 2, t["c"] ** 2)
            self.assertTrue(Fraction(1, 10) <= t["k"] <= 10)
            # Deux côtés au moins se cherchent dans l'index (3-4-5 seul ne se vérifie pas).
            self.assertGreaterEqual(sum(d.utile(v) for v in (t["a"], t["b"], t["c"])), 2)
        self.assertNotIn((Fraction(3), Fraction(4), Fraction(5)), cotes)
        self.assertIn((Fraction(18), Fraction(24), Fraction(30)), cotes)

    def test_triangles_non_entiers(self):
        res = d.triangles_rectangles(self.i, nombre=20, entiers=False, cote_min=2, cote_max=10, pas=0.5, arrondi=1, graine=3)
        self.assertEqual(len(res), 20)
        for t in res:
            exact = (t["a"] ** 2 + t["b"] ** 2)
            self.assertNotEqual(t["c"] ** 2, exact)
            self.assertLess(abs(float(t["c"]) - float(exact) ** 0.5), 0.05 + 1e-9)
            self.assertEqual(t["c"], Fraction(round(float(t["c"]), 1)).limit_denominator(10))

    def test_triangles_meme_graine_meme_liste(self):
        a = d.triangles_rectangles(self.i, nombre=5, graine=7)
        b = d.triangles_rectangles(self.i, nombre=5, graine=7)
        self.assertEqual(a, b)

    def test_identites(self):
        res = d.identites(self.i, nombre=1000, graine=0)
        fac = {r["factorisee"] for r in res}
        self.assertNotIn("(3x+10)²", fac)
        self.assertIn("(3x-10)²", fac)
        self.assertIn("(x+5)(x-5)", fac)
        self.assertNotIn("(6x-6)²", fac)  # facteur commun
        for r in res:
            a, b = r["a"], r["b"]
            if r["forme"] == "carre+":
                attendu = f"{'' if a == 1 else a * a}x²+{2 * a * b}x+{b * b}"
                self.assertEqual(r["developpee"], attendu)
            if r["forme"] == "produit":
                self.assertEqual(r["developpee"], f"x²-{b * b}")

    def test_couples_pgcd(self):
        res = d.couples_pgcd(self.i, 24, nombre=10000, graine=0)
        self.assertGreater(len(res), 100)
        couples = {(r["m"], r["n"]) for r in res}
        self.assertNotIn((456, 1560), couples)
        for r in res:
            self.assertTrue(100 <= r["m"] < r["n"] <= 2000)
            self.assertNotEqual(r["m"], 1000)
            self.assertNotEqual(r["n"], 1000)
            from math import gcd
            self.assertEqual(gcd(r["m"], r["n"]), 24)
            self.assertNotEqual(r["m"], 24)


class Lots(unittest.TestCase):
    def test_brouillons_de_sujet_et_d_exercices(self):
        with tempfile.TemporaryDirectory(prefix="test_donnees_") as tmp:
            lot = Path(tmp) / "lot1"
            lot.mkdir()
            sujet = {"id": "BQ-ESSAI", "exercices": [
                {"key": "ex1", "contexte": "Un cerf-volant de 73,4 cm.", "questions": [
                    {"key": "1", "enonce": "Calculer.", "etapes": [{"skill_id": "G063", "answer": {"value": 18.35}}]}]}]}
            (lot / "BQ-ESSAI.json").write_text(json.dumps(sujet), encoding="utf-8")
            (lot / "exos.json").write_text(json.dumps([{"id": "EX-Z-1", "skill_id": "B001", "statement": "Prix : 47,85 €."}]),
                                           encoding="utf-8")
            (lot / "notes.json").write_text(json.dumps({"rien": 1}), encoding="utf-8")
            blocs, ignores = d.blocs_des_lots([lot])
        lieux = {b.lieu.split(" (lot")[0]: b for b in blocs}
        self.assertEqual(set(lieux), {"BQ-ESSAI ex1", "EX-Z-1"})
        self.assertEqual(lieux["BQ-ESSAI ex1"].competences, frozenset({"G063"}))
        self.assertIn(Fraction("18.35"), lieux["BQ-ESSAI ex1"].valeurs)
        self.assertEqual([f.name for f in ignores], ["notes.json"])


class ContenuReel(unittest.TestCase):
    def test_index_du_contenu(self):
        i = d.construire_index()
        sortes = {b.sorte for b in i.blocs}
        self.assertEqual(sortes, {"exercice", "carte défi", "super exercice", "test de compétence", "carte mentale",
                                  "voir autrement", "sujet"})
        # AM = 3,464 m : l'exercice 1 de l'examen blanc n° 3 (décor de théâtre).
        v = i.libre(["3,464"], competence="G064")
        self.assertFalse(v.libre)
        self.assertIn("TB-DNB-2027-03 ex1", v.lieux)
        # Les automatismes comptent question par question.
        self.assertTrue(any(b.lieu.startswith("TB-DNB-2027-03 auto q") for b in i.blocs))


if __name__ == "__main__":
    unittest.main()
