"""recette.py : une explication « Voir autrement » visee par son identifiant."""

from __future__ import annotations

import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import recette  # noqa: E402

CARTE = {
    "id": "MM-C-01",
    "title": "Fractions",
    "autrement": [
        {"id": "MM-C-01-A01", "methode": "image", "titre": "La pizza", "review_status": "relu_agent"},
        {"id": "MM-C-01-A02", "methode": "mots", "titre": "La pomme", "review_status": "relu_agent"},
    ],
}


class ExplicationsCitees(unittest.TestCase):
    def test_seules_les_explications_nommees_sont_visees(self):
        vises = recette.explications_citees(CARTE, "MM-C-01-A02 : « 1 sur 1 » hors du CE1.")
        self.assertEqual([a["id"] for a in vises], ["MM-C-01-A02"])

    def test_rien_sans_identifiant_ni_pour_une_autre_carte(self):
        self.assertEqual(recette.explications_citees(CARTE, "La carte est trop longue."), [])
        self.assertEqual(recette.explications_citees(CARTE, "MM-C-02-A02 est fausse"), [])
        self.assertEqual(recette.explications_citees(CARTE, None), [])

    def test_la_reprise_nomme_l_explication(self):
        v = {"item_type": "mindmap", "commentaire": "Revoir MM-C-01-A01."}
        texte = recette.section_reprise([(CARTE, v)], "2026-11-25")
        self.assertIn("Explication visée : MM-C-01-A01 (image, « La pizza »)", texte)
        self.assertNotIn("MM-C-01-A02 (", texte)


if __name__ == "__main__":
    unittest.main()
