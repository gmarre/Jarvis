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
  - figures : chaque `images` designe une figure du sujet, qui se dessine ;
  - devoirs blancs (A11, migration 0046, decision du 13 novembre 2026) : voir
    `_check_devoir` ;
  - modeles (decision D5, variantes assemblees exercice par exercice) : voir
    `_check_modeles` ;
  - banque d'exercices des annales (`serie = "banque"`, A12, etape T0) : voir
    `_check_banque`.
"""
from __future__ import annotations

import re

import figures

ID_SUJET = re.compile(r"^[A-Z0-9][A-Z0-9-]{3,59}$")
CLE_ETAPE = re.compile(r"^[a-z0-9]{1,12}$")
TYPES_ETAPE = {"numerique", "qcm", "texte", "vrai_faux", "ordre"}
STATUTS = {"brouillon", "relu_agent", "relu_humain", "valide"}
EXAMENS = ("dnb", "eam", "bac", "devoir")
CURSUS = ["CP", "CE1", "CE2", "CM1", "CM2", "6e", "5e", "4e", "3e", "2nde", "1ere", "Terminale"]
COLLEGE = ("6e", "5e", "4e", "3e")


def check_sujets(dag: dict, sujets: list[dict], err, warn) -> None:
    skills = {s["id"] for s in dag["skills"]}
    devoirs = [s for s in sujets if s.get("examen") == "devoir"]
    if devoirs:
        _check_devoirs(dag, devoirs, err, warn)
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
        if s.get("examen") not in EXAMENS:
            err(f"{quoi} : examen « {s.get('examen')} » (dnb, eam, bac ou devoir)")
        dossier = s.get("_dossier")
        if dossier and dossier != s.get("examen"):
            err(f"{quoi} : range dans sujets/{dossier}/, attendu sujets/{s.get('examen')}/")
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
    _check_modeles(sujets, err, warn)
    _check_banque(sujets, err, warn)
    _check_fuites(sujets, warn)


# --- Modeles de sujets (decision D5 : variantes par exercice, assemblees) ------
#
# Un modele est l'ensemble des sujets freres : meme examen (jamais un devoir
# blanc), nature « type », meme `inspire_de`. L'application assemble un sujet en
# prenant chaque exercice dans un frere (`?v=3142231`) et `rendre-sujet` corrige
# chaque etape avec les cles de son frere : il faut donc que les freres soient
# interchangeables exercice par exercice (memes cles, memes points, memes
# competences mesurees), sinon le total ou le bilan d'un sujet assemble ment.

# Ecarts connus, en avertissement le temps de corriger le contenu. Chaque
# entree (sujet, exercice) ne couvre que l'ecart des competences de cet
# exercice ; a retirer des que le contenu est corrige. Vide depuis le 13
# novembre 2026 (ex5 de TB-DNB-2018-MET-06-3 corrige : e5q4a2 sur F031).
EXCEPTIONS_MODELES: dict[tuple[str, str], str] = {}


def cle_de_modele(s: dict) -> tuple[str, str] | None:
    """(examen, inspire_de) d'un sujet type qui peut avoir des freres, sinon None.
    Un sujet de la banque n'a jamais de frere : il ne se compose pas."""
    if s.get("examen") == "devoir" or s.get("nature") != "type" or not s.get("inspire_de"):
        return None
    if est_de_la_banque(s):
        return None
    return (s["examen"], s["inspire_de"])


def modeles(sujets: list[dict]) -> dict[tuple[str, str], list[dict]]:
    """Les modeles d'au moins deux freres, chacun trie par identifiant."""
    out: dict[tuple[str, str], list[dict]] = {}
    for s in sujets:
        cle = cle_de_modele(s)
        if cle is not None:
            out.setdefault(cle, []).append(s)
    return {k: sorted(v, key=lambda s: str(s.get("id"))) for k, v in out.items() if len(v) >= 2}


def _empreinte_exercice(ex: dict) -> tuple:
    """Ce qui doit etre identique d'un frere a l'autre pour un exercice."""
    questions = []
    for q in ex.get("questions") or []:
        grille = sum(c.get("points", 0) for c in q.get("grille") or [])
        etapes = tuple((e.get("key"), e.get("points")) for e in q.get("etapes") or [])
        questions.append((q.get("key"), q.get("points"), grille, etapes))
    return (ex.get("key"), ex.get("points"), ex.get("partie")), tuple(questions)


def _competences_etapes(ex: dict) -> set[str]:
    return {e["skill_id"] for q in ex.get("questions") or [] for e in q.get("etapes") or [] if e.get("skill_id")}


def _check_modeles(sujets: list[dict], err, warn) -> None:
    for (examen, inspire), freres in modeles(sujets).items():
        ref = freres[0]
        for s in freres[1:]:
            quoi = f"Modele {examen} {inspire} : {s.get('id')} face a {ref.get('id')}"
            if s.get("total_points") != ref.get("total_points"):
                err(f"{quoi} : total {s.get('total_points')} au lieu de {ref.get('total_points')}")
            if s.get("parties") != ref.get("parties"):
                err(f"{quoi} : parties differentes")
            exs, exr = s.get("exercices") or [], ref.get("exercices") or []
            entetes = [_empreinte_exercice(e)[0] for e in exs]
            entetes_ref = [_empreinte_exercice(e)[0] for e in exr]
            if entetes != entetes_ref:
                err(f"{quoi} : exercices differents (cle, points, partie) : {entetes} au lieu de {entetes_ref}")
                continue
            for ex, exref in zip(exs, exr):
                eq = f"{quoi}, exercice {ex.get('key')}"
                if _empreinte_exercice(ex)[1] != _empreinte_exercice(exref)[1]:
                    err(f"{eq} : questions ou etapes differentes (cle, points, points de grille)")
                comp, comp_ref = _competences_etapes(ex), _competences_etapes(exref)
                if comp != comp_ref:
                    ecart = (f"{eq} : competences differentes, en trop {sorted(comp - comp_ref)},"
                             f" manquantes {sorted(comp_ref - comp)}")
                    exception = EXCEPTIONS_MODELES.get((s.get("id"), ex.get("key")))
                    if exception:
                        warn(f"{ecart} (exception connue : {exception})")
                    else:
                        err(ecart)


def _competences(s: dict) -> list[list[str]]:
    """Competences de chaque exercice d'un sujet (etapes, puis questions)."""
    out = []
    for ex in s.get("exercices") or []:
        ids = []
        for q in ex.get("questions") or []:
            ids += [e["skill_id"] for e in q.get("etapes") or [] if e.get("skill_id")]
            ids += [i for i in q.get("skill_ids") or [] if i]
        out.append(ids)
    return out


def _check_devoirs(dag: dict, devoirs: list[dict], err, warn) -> None:
    """Devoirs blancs (A11) : un par chapitre (classe, une a trois lettres de
    domaine), sujet de college sur 20 points, 45 a 55 minutes, 3 ou 4
    exercices. Chaque competence vient du chapitre et d'une classe qui n'est
    pas apres celle du devoir ; chaque exercice en mele au moins deux (quand
    le chapitre en a deux) ; le devoir couvre au moins min(4, n) competences
    de la classe, n etant le nombre de competences du chapitre a cette classe.
    """
    par_id = {s["id"]: s for s in dag["skills"]}
    lettres_dag = {s["domain"] for s in dag["skills"]}
    vus: dict[tuple[str, str], str] = {}
    for d in devoirs:
        quoi = f"Devoir {d.get('id', '?')}"
        classe = d.get("school_level")
        serie = d.get("serie") or ""
        if classe not in COLLEGE:
            err(f"{quoi} : classe « {classe} » (6e, 5e, 4e ou 3e)")
            continue
        if not (1 <= len(serie) <= 3) or any(c not in lettres_dag for c in serie) or len(set(serie)) != len(serie):
            err(f"{quoi} : chapitre « {serie} » (une a trois lettres de domaine du DAG, dans `serie`)")
            continue
        if d.get("nature") != "type":
            err(f"{quoi} : nature « {d.get('nature')} » (un devoir est ecrit par Racine : type)")
        if d.get("total_points") != 20:
            err(f"{quoi} : {d.get('total_points')} points (un devoir est sur 20)")
        if not isinstance(d.get("duree_min"), int) or not 45 <= d["duree_min"] <= 55:
            err(f"{quoi} : {d.get('duree_min')} minutes (de 45 a 55)")
        if d.get("parties") is not None:
            err(f"{quoi} : un devoir n'a pas de parties")
        n_ex = len(d.get("exercices") or [])
        if not 3 <= n_ex <= 4:
            err(f"{quoi} : {n_ex} exercice(s) (3 ou 4)")
        cle = (classe, serie)
        if cle in vus:
            err(f"{quoi} : le chapitre {classe} {serie} a deja un devoir ({vus[cle]})")
        vus[cle] = d.get("id", "?")

        rang = CURSUS.index(classe)
        du_chapitre = [s["id"] for s in dag["skills"] if s["domain"] in serie and s["school_level"] == classe]
        vues: set[str] = set()
        for i, ids in enumerate(_competences(d), start=1):
            for sid in ids:
                sk = par_id.get(sid)
                if sk is None:
                    continue  # deja signale par check_sujets
                if sk["domain"] not in serie:
                    err(f"{quoi}, exercice {i} : {sid} hors du chapitre {serie}")
                elif sk["school_level"] in CURSUS and CURSUS.index(sk["school_level"]) > rang:
                    err(f"{quoi}, exercice {i} : {sid} est de {sk['school_level']}, apres le devoir de {classe}")
            if len(du_chapitre) >= 2 and len(set(ids)) < 2:
                err(f"{quoi}, exercice {i} : une seule competence (un devoir en mele au moins deux par exercice)")
            vues |= set(ids)
        attendu = min(4, len(du_chapitre))
        couvertes = len(vues & set(du_chapitre))
        if couvertes < attendu:
            err(f"{quoi} : {couvertes} competence(s) de {classe} du chapitre, au moins {attendu} attendue(s)")


# --- Banque d'exercices des annales (A12, etape T0) ------------------------------
#
# Pour s'entrainer par theme sur des problemes de brevet : un fichier par
# annale, au format `sujet`, partie 2 seule (les problemes), `serie = "banque"`.
# L'application range chaque probleme sous son theme et l'ouvre en mode guide
# (`rendre-sujet` corrige exercice par exercice) ; elle ne montre pas ces
# fichiers comme des sujets complets. Pourquoi chaque regle :
#   - pas de parties ni d'automatismes : ce n'est pas une epreuve a deux temps ;
#   - 3 a 6 problemes : la partie 2 d'une annale, sans la decouper ;
#   - un critere de grille par probleme au moins : la redaction se juge face au
#     corrige, comme dans les sujets complets ;
#   - un seul fichier par annale, et jamais l'annale d'un modele D5 : deux
#     sujets de meme `inspire_de` seraient groupes en modele par
#     l'application (`cleDuModele`) et proposes en versions assemblables.

SERIE_BANQUE = "banque"


def est_de_la_banque(s: dict) -> bool:
    return s.get("serie") == SERIE_BANQUE


def _check_banque(sujets: list[dict], err, warn) -> None:
    banque = [s for s in sujets if est_de_la_banque(s)]
    if not banque:
        return
    # Annales deja prises par un sujet type hors banque (modele D5, ou sujet
    # seul qui pourrait recevoir des freres).
    des_modeles: dict[tuple[str, str], str] = {}
    for s in sujets:
        cle = cle_de_modele(s)
        if cle is not None:
            des_modeles.setdefault(cle, str(s.get("id")))
    vues: dict[str, str] = {}
    for s in banque:
        quoi = f"Banque {s.get('id', '?')}"
        if s.get("examen") != "dnb":
            err(f"{quoi} : examen « {s.get('examen')} » (la banque ne reprend que le brevet : dnb)")
        if s.get("nature") != "type":
            err(f"{quoi} : nature « {s.get('nature')} » (un probleme de la banque est ecrit par Racine : type)")
        if s.get("parties") is not None:
            err(f"{quoi} : la banque n'a pas de parties (partie 2 seule)")
        inspire = s.get("inspire_de")
        if not isinstance(inspire, str) or not inspire.strip():
            err(f"{quoi} : inspire_de manquant (l'annale reprise)")
        else:
            if inspire in vues:
                err(f"{quoi} : l'annale {inspire} a deja son fichier dans la banque ({vues[inspire]})")
            vues.setdefault(inspire, str(s.get("id")))
            modele = des_modeles.get((s.get("examen"), inspire))
            if modele:
                err(f"{quoi} : l'annale {inspire} est deja celle du sujet {modele} (modele D5)")
        exercices = s.get("exercices") or []
        if not 3 <= len(exercices) <= 6:
            err(f"{quoi} : {len(exercices)} probleme(s) (de 3 a 6)")
        for ex in exercices:
            eq = f"{quoi}, exercice {ex.get('key')}"
            if ex.get("key") == "auto" or ex.get("partie") == "automatismes":
                err(f"{eq} : pas d'automatismes dans la banque (partie 2 seule)")
            elif ex.get("partie") is not None:
                err(f"{eq} : partie « {ex.get('partie')} » (aucune : la banque n'a pas de parties)")
            criteres = sum(len(q.get("grille") or []) for q in ex.get("questions") or [])
            if criteres == 0:
                err(f"{eq} : aucun critere de grille de redaction (au moins un par probleme)")


_NOMBRE = re.compile(r"-?\d+(?:[.,]\d+)?")


def _nombres(texte: str) -> set[str]:
    """Nombres ecrits dans un texte, normalises (virgule en point, signe moins)."""
    t = str(texte).replace("−", "-").replace("{,}", ",").replace("\,", "")
    return {m.group().replace(",", ".") for m in _NOMBRE.finditer(t)}


def _significatif(n: str) -> bool:
    """Un nombre qui ne se retrouve pas par hasard : decimal, ou entier de plus de 12."""
    try:
        v = float(n)
    except ValueError:
        return False
    return "." in n or abs(v) > 12


def _check_fuites(sujets: list[dict], warn) -> None:
    """Proposition de QCM qui affiche la reponse numerique d'une autre etape du
    meme exercice. Le mode guide montre tout l'exercice d'un bloc : l'eleve lit
    la reponse avant de la chercher (lots b1 et b3 de la banque d'annales, 14
    novembre 2026, 6,9 % et 7,4 % de bloquants pour cette seule cause).
    Avertissement, a juger : une donnee du sujet peut legitimement y figurer."""
    for s in sujets:
        for ex in s.get("exercices") or []:
            etapes = [e for q in ex.get("questions") or [] for e in q.get("etapes") or []]
            reponses = {}
            for e in etapes:
                if e.get("type") == "numerique" and isinstance(e.get("answer"), dict):
                    for n in _nombres(e["answer"].get("value", "")):
                        if _significatif(n):
                            reponses.setdefault(n, e.get("key"))
            for e in etapes:
                if e.get("type") != "qcm":
                    continue
                for c in e.get("choices") or []:
                    for n in _nombres(c.get("text", "")):
                        cle = reponses.get(n)
                        if cle and cle != e.get("key"):
                            warn(f"Sujet {s.get('id')}, exercice {ex.get('key')}, etape {e.get('key')} : la proposition "
                                 f"« {str(c.get('text'))[:40]} » affiche {n}, reponse de l'etape {cle}")
