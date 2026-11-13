"""Tests des regles des modeles de sujets (decision D5, scripts/controle_sujets.py).

Un modele est l'ensemble des sujets freres (meme examen, nature « type », meme
`inspire_de`) ; l'application assemble un sujet exercice par exercice, donc
les freres doivent etre interchangeables.

    .venv\\Scripts\\python.exe -m unittest scripts.test_controle_modeles
"""
import copy
import sys
import unittest
from unittest import mock
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import controle_sujets  # noqa: E402

DAG = {"skills": [{"id": i, "domain": i[0], "school_level": "3e"} for i in ("F012", "F022", "F031", "A023", "G042")]}


def etape(cle, sid, points):
    return {"key": cle, "skill_id": sid, "statement": "s", "type": "numerique",
            "answer": {"value": 1}, "points": points, "solution_steps": ["s"]}


def exercice(cle, etapes, grille=0):
    pts = sum(e["points"] for e in etapes) + grille
    return {"key": cle, "titre": "t", "points": pts, "images": [], "contexte": "c",
            "questions": [{"key": "1", "enonce": "e", "points": pts, "skill_ids": [], "hors_dag": None,
                           "corrige": ["c"], "grille": [{"critere": "c", "points": grille}] if grille else [],
                           "etapes": etapes}]}


def frere(n):
    sid = f"TB-DNB-2018-MET-06-{n}"
    return {
        "id": sid, "_fichier": sid, "_dossier": "dnb", "examen": "dnb", "nature": "type",
        "inspire_de": "DNB-2018-MET-06", "school_level": "3e", "titre": "Sujet", "duree_min": 120,
        "parties": None, "total_points": 9, "review_status": "relu_agent", "source": {},
        "exercices": [
            exercice("ex1", [etape("e1a", "F012", 2), etape("e1b", "F022", 1)], grille=1),
            exercice("ex2", [etape("e2a", "G042", 3), etape("e2b", "F031", 2)]),
        ],
    }


def controle(sujets):
    erreurs, alertes = [], []
    controle_sujets.check_sujets(DAG, sujets, erreurs.append, alertes.append)
    return erreurs, alertes


class Modeles(unittest.TestCase):
    def test_freres_conformes(self):
        self.assertEqual(controle([frere(1), frere(2), frere(3)]), ([], []))

    def test_regroupement(self):
        devoir = frere(5)
        devoir.update(examen="devoir")
        seul = frere(6)
        seul.update(inspire_de=None)
        officiel = frere(7)
        officiel.update(nature="officiel")
        groupes = controle_sujets.modeles([frere(2), frere(1), devoir, seul, officiel])
        self.assertEqual(list(groupes), [("dnb", "DNB-2018-MET-06")])
        self.assertEqual([s["id"] for s in groupes[("dnb", "DNB-2018-MET-06")]],
                         ["TB-DNB-2018-MET-06-1", "TB-DNB-2018-MET-06-2"])

    def test_points_d_une_etape_differents(self):
        s = frere(2)
        q = s["exercices"][1]["questions"][0]
        q["etapes"][0]["points"], q["etapes"][1]["points"] = 2, 3
        erreurs, _ = controle([frere(1), s])
        self.assertTrue(any("exercice ex2 : questions ou etapes differentes" in e for e in erreurs))

    def test_cle_d_etape_differente(self):
        s = frere(2)
        s["exercices"][0]["questions"][0]["etapes"][1]["key"] = "e1c"
        self.assertTrue(any("questions ou etapes differentes" in e for e in controle([frere(1), s])[0]))

    def test_points_de_grille_differents(self):
        s = frere(2)
        q = s["exercices"][0]["questions"][0]
        q["grille"] = []
        q["etapes"][1]["points"] = 2
        self.assertTrue(any("questions ou etapes differentes" in e for e in controle([frere(1), s])[0]))

    def test_exercices_dans_un_autre_ordre(self):
        s = frere(2)
        s["exercices"].reverse()
        self.assertTrue(any("exercices differents" in e for e in controle([frere(1), s])[0]))

    def test_total_et_parties(self):
        s = frere(2)
        s["parties"] = [{"key": "automatismes", "duree_min": 20, "calculatrice": False, "points": 9}]
        erreurs, _ = controle([frere(1), s])
        self.assertTrue(any("parties differentes" in e for e in erreurs))

    def test_competences_differentes(self):
        s = frere(2)
        s["exercices"][1]["questions"][0]["etapes"][1]["skill_id"] = "A023"
        erreurs, _ = controle([frere(1), s])
        self.assertTrue(any("competences differentes, en trop ['A023'], manquantes ['F031']" in e for e in erreurs))

    def test_meme_ensemble_dans_un_autre_ordre(self):
        # Les competences se comparent en ensemble : deux etapes qui echangent
        # leur competence mesurent toujours la meme chose.
        s = frere(2)
        et = s["exercices"][0]["questions"][0]["etapes"]
        et[0]["skill_id"], et[1]["skill_id"] = "F022", "F012"
        self.assertEqual(controle([frere(1), s]), ([], []))

    # La liste reelle d'exceptions doit pouvoir se vider sans casser ce test :
    # il pose sa propre exception.
    @mock.patch.dict(controle_sujets.EXCEPTIONS_MODELES, {("TB-DNB-2018-MET-06-3", "ex5"): "essai"}, clear=True)
    def test_exception_connue_en_avertissement(self):
        s = frere(3)
        s["exercices"][0]["key"] = "ex5"
        s["exercices"][0]["questions"][0]["etapes"][1]["skill_id"] = "A023"
        ref = frere(1)
        ref["exercices"][0]["key"] = "ex5"
        erreurs, alertes = controle([ref, s])
        self.assertEqual(erreurs, [])
        self.assertTrue(any("exception connue" in a for a in alertes))
        # L'exception ne couvre que les competences : un ecart de points reste une erreur.
        s2 = copy.deepcopy(s)
        q = s2["exercices"][0]["questions"][0]
        q["etapes"][0]["points"], q["etapes"][1]["points"] = 1, 2
        self.assertTrue(any("questions ou etapes differentes" in e for e in controle([ref, s2])[0]))
        # Et elle ne vaut que pour ce sujet-la.
        s3 = copy.deepcopy(s)
        s3["id"] = s3["_fichier"] = "TB-DNB-2018-MET-06-4"
        self.assertTrue(any("competences differentes" in e for e in controle([ref, s3])[0]))


if __name__ == "__main__":
    unittest.main()
