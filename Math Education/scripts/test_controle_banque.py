"""Tests des regles de la banque d'exercices des annales (A12, etape T0,
scripts/controle_sujets.py, `_check_banque`).

Un fichier par annale, au format `sujet`, partie 2 seule (les problemes),
`serie = "banque"` : l'eleve s'entraine par theme, l'application ne le montre
pas comme un sujet complet et ne le compose jamais avec un autre.

    .venv\\Scripts\\python.exe -m unittest scripts.test_controle_banque
"""
import copy
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import controle_sujets  # noqa: E402

DAG = {"skills": [{"id": i, "domain": i[0], "school_level": "3e"} for i in ("F012", "G063", "G064", "K010")]}


def etape(cle, sid, points=2):
    return {"key": cle, "skill_id": sid, "statement": "s", "type": "numerique",
            "answer": {"value": 1}, "points": points, "solution_steps": ["s"]}


def probleme(n, grille=1):
    etapes = [etape(f"e{n}a", "G063"), etape(f"e{n}b", "F012")]
    pts = sum(e["points"] for e in etapes) + grille
    return {"key": f"ex{n}", "titre": f"Exercice {n}", "points": pts, "images": [], "contexte": "c",
            "questions": [{"key": "1", "enonce": "e", "points": pts, "skill_ids": [], "hors_dag": None,
                           "corrige": ["c"], "grille": [{"critere": "Phrase de conclusion", "points": grille}] if grille else [],
                           "etapes": etapes}]}


def banque(sid="BQ-DNB-2019-AN-06", inspire="DNB-2019-AN-06", n=4):
    exercices = [probleme(i) for i in range(1, n + 1)]
    return {
        "id": sid, "_fichier": sid, "_dossier": "dnb", "examen": "dnb", "serie": "banque", "nature": "type",
        "inspire_de": inspire, "school_level": "3e", "titre": "Problemes du brevet 2019", "duree_min": 100,
        "parties": None, "total_points": sum(e["points"] for e in exercices), "review_status": "brouillon",
        "source": {}, "exercices": exercices,
    }


def modele(n, inspire="DNB-2021-MET-06"):
    s = banque(f"TB-DNB-2027-04-{n}", inspire)
    s["serie"] = "generale"
    return s


def controle(sujets):
    erreurs, alertes = [], []
    controle_sujets.check_sujets(DAG, sujets, erreurs.append, alertes.append)
    return erreurs, alertes


def contient(erreurs, texte):
    return any(texte in e for e in erreurs)


class Banque(unittest.TestCase):
    def test_fichier_conforme(self):
        self.assertEqual(controle([banque()]), ([], []))
        self.assertEqual(controle([banque(n=3)]), ([], []))
        self.assertEqual(controle([banque(n=6)]), ([], []))

    def test_pas_de_parties(self):
        s = banque()
        s["parties"] = [{"key": "problemes", "duree_min": 100, "calculatrice": True, "points": s["total_points"]}]
        self.assertTrue(contient(controle([s])[0], "la banque n'a pas de parties"))

    def test_pas_d_automatismes(self):
        s = banque()
        s["exercices"][0]["key"] = "auto"
        self.assertTrue(contient(controle([s])[0], "pas d'automatismes"))
        s = banque()
        s["exercices"][1]["partie"] = "automatismes"
        self.assertTrue(contient(controle([s])[0], "pas d'automatismes"))
        s = banque()
        s["exercices"][1]["partie"] = "problemes"
        self.assertTrue(contient(controle([s])[0], "partie « problemes »"))

    def test_trois_a_six_problemes(self):
        self.assertTrue(contient(controle([banque(n=2)])[0], "2 probleme(s) (de 3 a 6)"))
        self.assertTrue(contient(controle([banque(n=7)])[0], "7 probleme(s) (de 3 a 6)"))

    def test_un_critere_de_grille_par_probleme(self):
        s = banque()
        s["exercices"][2] = probleme(3, grille=0)
        s["total_points"] = sum(e["points"] for e in s["exercices"])
        erreurs, _ = controle([s])
        self.assertEqual([e for e in erreurs if "critere de grille" in e],
                         ["Banque BQ-DNB-2019-AN-06, exercice ex3 : aucun critere de grille de redaction (au moins un par probleme)"])

    def test_un_seul_fichier_par_annale(self):
        erreurs, _ = controle([banque(), banque("BQ-DNB-2019-AN-06-B")])
        self.assertTrue(contient(erreurs, "l'annale DNB-2019-AN-06 a deja son fichier dans la banque (BQ-DNB-2019-AN-06)"))

    def test_jamais_l_annale_d_un_modele(self):
        erreurs, _ = controle([modele(1), modele(2), banque(inspire="DNB-2021-MET-06")])
        self.assertTrue(contient(erreurs, "l'annale DNB-2021-MET-06 est deja celle du sujet TB-DNB-2027-04-1 (modele D5)"))
        # Un sujet type seul compte aussi : l'application le grouperait avec la banque.
        erreurs, _ = controle([modele(1), banque(inspire="DNB-2021-MET-06")])
        self.assertTrue(contient(erreurs, "(modele D5)"))
        # Une autre annale passe.
        self.assertEqual(controle([modele(1), modele(2), banque()]), ([], []))

    def test_inspire_de_obligatoire(self):
        s = banque()
        s["inspire_de"] = None
        self.assertTrue(contient(controle([s])[0], "inspire_de manquant"))

    def test_brevet_et_sujet_type_seulement(self):
        s = banque()
        s["examen"] = "bac"
        s["_dossier"] = "bac"
        self.assertTrue(contient(controle([s])[0], "la banque ne reprend que le brevet"))
        s = banque()
        s["nature"] = "officiel"
        s["source"] = {"statut_droits": "accord"}
        self.assertTrue(contient(controle([s])[0], "nature « officiel »"))

    def test_la_banque_ne_forme_pas_de_modele(self):
        b = banque()
        self.assertIsNone(controle_sujets.cle_de_modele(b))
        # Deux fichiers de banque de meme annale : l'erreur de la banque, pas
        # celle d'un modele D5 (exercices compares un a un).
        autre = copy.deepcopy(b)
        autre["id"] = autre["_fichier"] = "BQ-DNB-2019-AN-06-B"
        autre["exercices"].pop()
        autre["total_points"] = sum(e["points"] for e in autre["exercices"])
        self.assertEqual(controle_sujets.modeles([b, autre]), {})
        erreurs, _ = controle([b, autre])
        self.assertFalse(contient(erreurs, "Modele "))
        # Les modeles D5 hors banque restent groupes.
        self.assertEqual(list(controle_sujets.modeles([modele(1), modele(2), b])), [("dnb", "DNB-2021-MET-06")])


class Fuites(unittest.TestCase):
    def test_proposition_qui_affiche_la_reponse_d_une_autre_etape(self):
        avertis = []
        sujet = {"id": "S", "exercices": [{"key": "ex1", "questions": [{"key": "1", "etapes": [
            {"key": "a", "type": "numerique", "answer": {"value": "37,5"}},
            {"key": "b", "type": "qcm", "choices": [{"key": "x", "text": "Il mesure 37,5 cm"},
                                                     {"key": "y", "text": "Il mesure 8 cm"}],
             "answer": {"value": "x"}}]}]}]}
        controle_sujets._check_fuites([sujet], avertis.append)
        self.assertEqual(len(avertis), 1)
        self.assertIn("37.5", avertis[0])


if __name__ == "__main__":
    unittest.main()
