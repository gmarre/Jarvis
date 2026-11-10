"""Controles des sujets d'examen (etape A12, format du rapport
_travail/A12_annales/rapport.md §2.2, migration 0045).

Appele par validate_content.py. Les regles :
  - identifiant au format de la base, unique, egal au nom du fichier ;
  - un sujet « officiel » n'est publie qu'avec un accord ecrit
    (source.statut_droits = "accord", decision 13 du 10 novembre 2026) ;
  - bareme : somme des exercices = total, somme des questions = exercice,
    question = etapes + grille ;
  - etapes : cle unique dans le sujet, type connu, competence du DAG ou null
    avec une raison `hors_dag` sur la question, une seule bonne proposition ;
  - figures : chaque `images` designe une figure du sujet, qui se dessine.
"""
from __future__ import annotations

import re

import figures

ID_SUJET = re.compile(r"^[A-Z0-9][A-Z0-9-]{3,59}$")
CLE_ETAPE = re.compile(r"^[a-z0-9]{1,12}$")
TYPES_ETAPE = {"numerique", "qcm", "texte", "vrai_faux", "ordre"}
STATUTS = {"brouillon", "relu_agent", "relu_humain", "valide"}


def check_sujets(dag: dict, sujets: list[dict], err, warn) -> None:
    skills = {s["id"] for s in dag["skills"]}
    vus: set[str] = set()
    for s in sujets:
        sid = s.get("id", "?")
        quoi = f"Sujet {sid}"
        if not isinstance(sid, str) or not ID_SUJET.match(sid):
            err(f"{quoi} : identifiant invalide (majuscules, chiffres, tirets)")
        if sid in vus:
            err(f"{quoi} : en double")
        vus.add(sid)
        fichier = s.get("_fichier")
        if fichier and fichier != sid:
            err(f"{quoi} : le fichier s'appelle {fichier}.json")
        if s.get("examen") not in ("dnb", "eam", "bac"):
            err(f"{quoi} : examen « {s.get('examen')} » (dnb, eam ou bac)")
        if s.get("nature") not in ("officiel", "type"):
            err(f"{quoi} : nature « {s.get('nature')} » (officiel ou type)")
        if s.get("nature") == "officiel" and (s.get("source") or {}).get("statut_droits") != "accord":
            err(f"{quoi} : sujet officiel sans accord ecrit (source.statut_droits = \"accord\")")
        if s.get("review_status") not in STATUTS:
            err(f"{quoi} : review_status manquant ou invalide")
        for champ in ("titre", "school_level"):
            if not isinstance(s.get(champ), str) or not s[champ].strip():
                err(f"{quoi} : {champ} manquant")
        if not isinstance(s.get("duree_min"), int) or s["duree_min"] <= 0:
            err(f"{quoi} : duree_min manquante")

        figs = s.get("figures") or {}
        for nom, spec in figs.items():
            try:
                figures.rendre(spec)
            except figures.FigureInvalide as exc:
                err(f"{quoi} : figure {nom} : {exc}")

        exercices = s.get("exercices") or []
        if not exercices:
            err(f"{quoi} : aucun exercice")
        total = 0
        cles: set[str] = set()
        for ex in exercices:
            eq = f"{quoi}, exercice {ex.get('key')}"
            total += ex.get("points", 0)
            for ref in ex.get("images") or []:
                nom = ref[len("figures/"):] if isinstance(ref, str) and ref.startswith("figures/") else None
                if nom not in figs:
                    err(f"{eq} : image « {ref} » absente des figures du sujet")
            somme_q = 0
            for q in ex.get("questions") or []:
                qq = f"{eq}, question {q.get('key')}"
                somme_q += q.get("points", 0)
                etapes = q.get("etapes") or []
                grille = q.get("grille") or []
                pts = sum(e.get("points", 0) for e in etapes) + sum(c.get("points", 0) for c in grille)
                if pts != q.get("points"):
                    err(f"{qq} : {q.get('points')} points annonces, {pts} dans les etapes et la grille")
                if not q.get("corrige"):
                    err(f"{qq} : corrige manquant")
                for c in grille:
                    if not isinstance(c.get("critere"), str) or not c["critere"].strip() or not isinstance(c.get("points"), int):
                        err(f"{qq} : critere de grille invalide")
                for e in etapes:
                    eqq = f"{qq}, etape {e.get('key')}"
                    k = e.get("key")
                    if not isinstance(k, str) or not CLE_ETAPE.match(k):
                        err(f"{eqq} : cle invalide")
                    elif k in cles:
                        err(f"{eqq} : cle deja prise dans le sujet")
                    cles.add(k)
                    if e.get("type") not in TYPES_ETAPE:
                        err(f"{eqq} : type « {e.get('type')} » inconnu")
                    if not isinstance(e.get("points"), int) or not 1 <= e["points"] <= 4:
                        err(f"{eqq} : de 1 a 4 points par etape")
                    if not isinstance(e.get("statement"), str) or not e["statement"].strip():
                        err(f"{eqq} : enonce manquant")
                    if "answer" not in e or not isinstance(e["answer"], dict) or "value" not in e["answer"]:
                        err(f"{eqq} : reponse manquante")
                        continue
                    if not e.get("solution_steps"):
                        err(f"{eqq} : corrige d'etape manquant")
                    skill = e.get("skill_id")
                    if skill is None:
                        if not q.get("hors_dag"):
                            err(f"{eqq} : sans competence, la question doit dire pourquoi (hors_dag)")
                    elif skill not in skills:
                        err(f"{eqq} : competence {skill} absente du DAG")
                    if e.get("type") == "qcm":
                        choix = [c.get("key") for c in e.get("choices") or []]
                        if len(choix) < 2 or len(set(choix)) != len(choix):
                            err(f"{eqq} : propositions absentes ou en double")
                        if str(e["answer"]["value"]) not in choix:
                            err(f"{eqq} : la bonne reponse n'est pas une proposition")
                        bonnes = [c for c in e.get("choices") or [] if c.get("misconception") is None]
                        if len(bonnes) != 1:
                            warn(f"{eqq} : {len(bonnes)} propositions sans erreur type (une seule attendue)")
            if somme_q != ex.get("points"):
                err(f"{eq} : {ex.get('points')} points annonces, {somme_q} dans les questions")
        if total != s.get("total_points"):
            err(f"{quoi} : total {s.get('total_points')} annonce, {total} dans les exercices")
