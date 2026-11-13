"""Tests des regles des devoirs blancs (A11, scripts/controle_sujets.py).

    .venv\\Scripts\\python.exe -m unittest scripts.test_controle_devoirs
"""
import copy
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import controle_sujets  # noqa: E402


def competence(sid, domaine, classe):
    return {"id": sid, "domain": domaine, "school_level": classe}


DAG = {"skills": [
    competence("G010", "G", "6e"),
    competence("G020", "G", "5e"),
    competence("G021", "G", "5e"),
    competence("G022", "G", "5e"),
    competence("G023", "G", "5e"),
    competence("G030", "G", "4e"),
    competence("B001", "B", "6e"),
    competence("C001", "C", "6e"),
]}


def etape(cle, sid, points):
    return {"key": cle, "skill_id": sid, "statement": "s", "type": "numerique",
            "answer": {"value": 1}, "points": points, "solution_steps": ["s"]}


def exercice(cle, etapes):
    pts = sum(e["points"] for e in etapes)
    return {"key": cle, "titre": "t", "points": pts, "images": [], "contexte": "c",
            "questions": [{"key": "1", "enonce": "e", "points": pts, "skill_ids": [],
                           "hors_dag": None, "corrige": ["c"], "grille": [], "etapes": etapes}]}


def devoir():
    return {
        "id": "DB-5E-G-01", "_fichier": "DB-5E-G-01", "_dossier": "devoir",
        "examen": "devoir", "serie": "G", "nature": "type", "school_level": "5e",
        "titre": "Devoir blanc de 5e : geometrie", "duree_min": 50, "parties": None,
        "total_points": 20, "review_status": "relu_agent", "source": {},
        "exercices": [
            exercice("1", [etape("a1", "G020", 4), etape("a2", "G021", 3)]),
            exercice("2", [etape("b1", "G022", 4), etape("b2", "G010", 3)]),
            exercice("3", [etape("c1", "G023", 3), etape("c2", "G020", 3)]),
        ],
    }


def erreurs(sujets):
    out = []
    controle_sujets.check_sujets(DAG, sujets, out.append, lambda _m: None)
    return out


class DevoirsBlancs(unittest.TestCase):
    def test_devoir_conforme(self):
        self.assertEqual(erreurs([devoir()]), [])

    def test_mauvais_dossier(self):
        d = devoir()
        d["_dossier"] = "dnb"
        self.assertTrue(any("sujets/devoir/" in e for e in erreurs([d])))

    def test_total_et_duree(self):
        d = devoir()
        d["duree_min"] = 60
        d["exercices"][2]["questions"][0]["etapes"][1]["points"] = 2
        d["exercices"][2]["questions"][0]["points"] = 5
        d["exercices"][2]["points"] = 5
        d["total_points"] = 19
        e = erreurs([d])
        self.assertTrue(any("sur 20" in m for m in e))
        self.assertTrue(any("de 45 a 55" in m for m in e))

    def test_competence_hors_chapitre_ou_trop_tardive(self):
        d = devoir()
        d["exercices"][0]["questions"][0]["etapes"][1]["skill_id"] = "B001"
        d["exercices"][1]["questions"][0]["etapes"][1]["skill_id"] = "G030"
        e = erreurs([d])
        self.assertTrue(any("hors du chapitre" in m for m in e))
        self.assertTrue(any("apres le devoir" in m for m in e))

    def test_exercice_a_une_seule_competence(self):
        d = devoir()
        d["exercices"][0]["questions"][0]["etapes"][1]["skill_id"] = "G020"
        self.assertTrue(any("une seule competence" in m for m in erreurs([d])))

    def test_couverture_du_chapitre(self):
        d = devoir()
        for ex in d["exercices"]:
            for et in ex["questions"][0]["etapes"]:
                et["skill_id"] = "G020" if et["key"].endswith("1") else "G021"
        self.assertTrue(any("au moins 4" in m for m in erreurs([d])))

    def test_un_devoir_par_chapitre(self):
        d2 = copy.deepcopy(devoir())
        d2["id"] = d2["_fichier"] = "DB-5E-G-02"
        self.assertTrue(any("a deja un devoir" in m for m in erreurs([devoir(), d2])))

    def test_chapitre_regroupe_et_classe(self):
        d = devoir()
        d["serie"] = "GX"
        self.assertTrue(any("chapitre" in m for m in erreurs([d])))
        d = devoir()
        d["school_level"] = "CM2"
        self.assertTrue(any("6e, 5e, 4e ou 3e" in m for m in erreurs([d])))

    def test_petit_chapitre_regroupe(self):
        # 6e B et C n'ont qu'une competence chacun : regroupes, une par exercice suffit.
        d = devoir()
        d.update(id="DB-6E-BC-01", _fichier="DB-6E-BC-01", serie="BC", school_level="6e")
        d["exercices"] = [
            exercice("1", [etape("a1", "B001", 4), etape("a2", "C001", 3)]),
            exercice("2", [etape("b1", "B001", 4), etape("b2", "C001", 3)]),
            exercice("3", [etape("c1", "C001", 3), etape("c2", "B001", 3)]),
        ]
        self.assertEqual(erreurs([d]), [])


if __name__ == "__main__":
    unittest.main()
