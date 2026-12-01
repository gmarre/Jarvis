r"""
Remplace le test de positionnement (validation_test) de competences existantes.

Pourquoi un script : un test se reprend quand il est donne ailleurs (une lecon,
une description, un exercice). Le poser a la main dans content/dag/ passait
sans controle ; ici, chaque competence doit exister, et la validation complete
tourne apres l'ecriture (fichiers restaures si elle echoue).

Usage :
    python .\scripts\merge_tests.py lot_tests.json [--apply]

  lot_tests.json : [{"skill_id": "D018", "validation_test": "Combien de ..."}, ...]
  (texte complet du test, tel qu'il s'ecrit dans content/dag/).
"""

from __future__ import annotations

import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import contenu  # noqa: E402


def main() -> int:
    fichiers = [a for a in sys.argv[1:] if not a.startswith("--")]
    if len(fichiers) != 1:
        print("Indiquer un fichier de tests.", file=sys.stderr)
        return 1
    appliquer = "--apply" in sys.argv
    lot = json.loads(Path(fichiers[0]).read_text(encoding="utf-8"))

    dag, exos, mm = contenu.charger()
    skills = {s["id"]: s for s in dag["skills"]}
    vus: set[str] = set()
    for item in lot:
        sid, test = item.get("skill_id"), item.get("validation_test")
        if sid not in skills:
            print(f"Competence inconnue, fusion annulee : {sid}", file=sys.stderr)
            return 1
        if sid in vus:
            print(f"Competence en double dans le lot, fusion annulee : {sid}", file=sys.stderr)
            return 1
        if not isinstance(test, str) or not test.strip():
            print(f"{sid} : validation_test absent ou vide, fusion annulee", file=sys.stderr)
            return 1
        vus.add(sid)
        avant = skills[sid].get("validation_test")
        skills[sid]["validation_test"] = test
        print(f"{sid} : test {'remplace' if avant != test else 'identique'}")

    if not appliquer:
        print(f"\n{len(lot)} test(s). Simulation. Relancer avec --apply.")
        return 0

    reussi, sortie = contenu.ecrire_et_valider(dag, exos, mm)
    if not reussi:
        print(sortie[-3000:])
        print("\nVALIDATION ECHOUEE, fusion annulee et fichiers restaures.")
        return 1
    print("\nFusion ecrite, validation reussie.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
