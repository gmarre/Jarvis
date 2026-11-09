// Fabrique les maquettes R1 de l'accueil : une page HTML autonome par
// proposition (CSS et JS en ligne, polices Google), a partir de style.css,
// moteur.js et des definitions ci-dessous. Le logo est reduit une fois par
// Chromium (Playwright de Math_Edu_Application) et mis en ligne en data URI.
//
//   node "Management de Projet/maquettes/R1_accueil/outils/fabrique.mjs"

import { readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const ici = dirname(fileURLToPath(import.meta.url))
const sortie = join(ici, '..')
const racine = join(ici, '..', '..', '..', '..')
const app = join(racine, 'Math_Edu_Application')
const require = createRequire(join(app, 'package.json'))
const { chromium } = require('playwright')

const css = readFileSync(join(ici, 'style.css'), 'utf8')
const moteur = readFileSync(join(ici, 'moteur.js'), 'utf8')

async function logoReduit() {
  const nav = await chromium.launch()
  const page = await nav.newPage()
  await page.goto(pathToFileURL(join(app, 'public', 'brand', 'racine-symbole-fond-clair.png')).href)
  const uri = await page.evaluate(() => {
    const img = document.querySelector('img')
    const c = document.createElement('canvas')
    c.width = 72
    c.height = 72
    const ctx = c.getContext('2d')
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(img, 0, 0, 72, 72)
    return c.toDataURL('image/png')
  })
  await nav.close()
  return uri
}

const DONNEES_BASE = [
  'Planning : <code>useAccueil().planning</code> (tentatives, cartes défi, grands problèmes, rythme).',
  'Bandeau révision : <code>bandeauRevision</code> (contrôle prévu ou compétence à débloquer).',
]

const TEL = [
  {
    id: 'tel-0-actuel', type: 'tel', titre: 'Téléphone : l’accueil d’aujourd’hui',
    resume: 'La référence : ce que montre l’application depuis la refonte (planning, bandeau révision, Réserver un cours). À 390 × 844, il reste environ 280 px vides sous Réserver.',
    blocs: ['planning', 'revision', 'reserver'],
    donnees: [...DONNEES_BASE, 'Réserver un cours : <code>useBookings().next</code>.'],
  },
  {
    id: 'tel-1-seance', type: 'tel', titre: 'Proposition 1 : Ma séance d’aujourd’hui',
    resume: 'Les étapes que Go va enchaîner (rappels, leçon, cartes défi, exercices), cochées au fil de la séance. Toucher une étape la décrit. C’est la « colonne de suivi de séance » du reste de la refonte, en version téléphone.',
    blocs: ['planning', 'revision', 'seance', 'reserver'],
    donnees: ['Étapes : <code>etapesDe(plan, entree)</code> de <code>GoPage.tsx</code> (rappels du jour <code>plan.pas.rappels</code>, leçon si nouvelle, cartes défi, exercices ou grand problème).',
      'Étapes faites : <code>lireSeance()</code> (<code>lib/seanceEnCours.ts</code>, stockage de session du jour) ; à défaut, <code>plan.pas.rappelsFaits</code> et <code>jeuFiniAujourdhui</code>.',
      'Durée : <code>minutesDeSeance(plan)</code>, déjà affichée dans le planning ; « Faite en 19 min » : durée des tentatives du jour.'],
    nouveau: ['Sortir <code>etapesDe</code> de <code>GoPage.tsx</code> vers <code>lib/</code> (fonction pure, testée) pour que l’accueil et Go montrent la même liste.',
      'Composant <code>BandeauSeance</code> (variante rangée au téléphone, liste sur ordinateur).'],
  },
  {
    id: 'tel-2-semaine', type: 'tel', titre: 'Proposition 2 : Ma semaine',
    resume: 'Les 7 derniers jours en trois chiffres, avec la même règle que le résumé envoyé au parent le dimanche, et le niveau sur 5 des compétences travaillées. « Mes progrès » ouvre Profil ; sur ordinateur, un bouton montre aussi les 7 jours d’avant.',
    blocs: ['planning', 'revision', 'semaine', 'reserver'],
    donnees: ['Jours, exercices, justes : <code>session.attempts</code> des 7 derniers jours (même calcul que <code>resumer()</code> de <code>_shared/rapport.ts</code>).',
      'Acquises ou confirmées : lignes de <code>session.progress</code> au niveau 4 ou plus, <code>updated_at</code> dans les 7 jours, hors <code>suppose</code> (règle de <code>rapport-hebdo</code>).',
      'Cartes défi revues : <code>session.defis</code>, <code>updated_at</code> dans les 7 jours.',
      'Niveaux : <code>skill_progress.niveau</code> (0 à 5) des compétences des tentatives de la semaine.'],
    nouveau: ['Fonction pure <code>resumeSemaine(session, maintenant, decalage)</code>, testée, qui reprend la règle du rapport du parent.',
      'Composant <code>BandeauSemaine</code>. Il ne s’affiche pas tant qu’il n’y a rien à compter.',
      'À trancher : la refonte du 8 novembre a mis toutes les statistiques dans Profil ; ce bandeau en ramène un résumé à l’accueil.'],
  },
  {
    id: 'tel-3-cours', type: 'tel', titre: 'Proposition 3 : Mes cours',
    resume: 'Remplace la ligne « Réserver un cours » : le cours réservé (date, notion, professeur) et une place libre dans les domaines où l’élève a des lacunes, réservable en un geste. Collège seulement, comme aujourd’hui.',
    blocs: ['planning', 'revision', 'cours'],
    donnees: ['Cours réservé : <code>useBookings().next</code> (créneau, professeur, compétence préparée).',
      'Places libres : <code>useSlots(domainesDesLacunes)</code>, filtre <code>matchesGaps</code>, créneaux non complets et pas commencés.',
      '« Rejoindre » quand le cours commence : déjà codé dans <code>BandeauCours</code> (<code>seanceOuverte</code>).'],
    nouveau: ['Enrichir <code>BandeauCours</code> : cours réservé en carte, une ou deux places libres.',
      'Ouvrir <code>/cours</code> sur le créneau touché (paramètre d’adresse), sans nouvelle donnée.'],
  },
  {
    id: 'tel-4-prof', type: 'tel', titre: 'Proposition 4 : Mon prof',
    resume: 'Quand un professeur suit l’élève : son objectif, le devoir en cours et son dernier message ; « Écrire » ouvre le fil. Quand un professeur propose un suivi : une ligne « Voir ». Sinon, rien (pas de bandeau vide).',
    blocs: ['planning', 'revision', 'prof', 'reserver'],
    donnees: ['Suivi actif ou proposé : <code>repository.getMesSuivis()</code> (<code>etat</code>, <code>demande_par</code>, <code>accepte_le</code>).',
      'Objectif : <code>session.objectifs</code> (texte et échéance fixés par le professeur, migration 0027).',
      'Devoir : <code>session.devoirs</code> et <code>isCleared</code> pour « à faire ».',
      'Dernier message : <code>repository.getMessages(suiviId)</code>, le plus récent.'],
    nouveau: ['Lire les suivis et le dernier message à l’ouverture de l’accueil (deux lectures de plus, en arrière-plan ; le bandeau apparaît quand elles reviennent).',
      'Composant <code>BandeauProf</code>. Pas de « nouveau message » : la base ne sait pas ce qui a été lu (donnée nouvelle, voir l’index).'],
  },
  {
    id: 'tel-A-seance-semaine', type: 'tel', titre: 'Combinaison A : Ma séance et Ma semaine',
    resume: 'Deux bandeaux pour tous les élèves, primaire compris : ce que je fais aujourd’hui, puis ce que j’ai fait cette semaine. Toutes les données sont déjà dans la session : aucune lecture en plus.',
    blocs: ['planning', 'revision', 'seance', 'semaine', 'reserver'],
    donnees: ['Voir les propositions 1 et 2.'],
    nouveau: ['Propositions 1 et 2 ; Réserver un cours reste en bas, inchangé.'],
  },
  {
    id: 'tel-B-prof-cours', type: 'tel', titre: 'Combinaison B : Mon prof et Mes cours',
    resume: 'Le côté humain, au collège : le professeur qui suit l’élève, puis ses cours. Plus utile quand l’élève a un tuteur ; sans suivi, Mon prof disparaît et il ne reste qu’un bandeau de plus.',
    blocs: ['planning', 'revision', 'prof', 'cours'],
    donnees: ['Voir les propositions 3 et 4.'],
    nouveau: ['Propositions 3 et 4.'],
  },
]

const ORD = [
  {
    id: 'ord-0-actuel', type: 'ord', titre: 'Ordinateur : l’accueil d’aujourd’hui', largeur: 1240,
    resume: 'La référence : planning de deux semaines, bandeau révision, Réserver un cours ; à droite, le chemin et les domaines. Au-delà de 1240 px, tout le reste est vide.',
    rangees: [{ colonnes: [{ style: 'flex:999 1 560px', blocs: ['planningOrd', 'revisionGrand', 'reserver'] }, { style: 'flex:1 1 340px', blocs: ['chemin', 'domaines'] }] }],
    donnees: [...DONNEES_BASE, 'Chemin : <code>CheminDuJour</code> ; domaines : <code>BandeauDomaines</code>.'],
  },
  {
    id: 'ord-1-trois-colonnes', type: 'ord', titre: 'Ordinateur 1 : trois colonnes', largeur: 1440,
    resume: 'Aujourd’hui à gauche (ma séance, cochée au fil de l’eau, et le chemin), la semaine au centre (planning, révision, ma semaine), les autres à droite (mes cours, mon prof, mes domaines). Tout tient sur 1920 × 1080 ; à 1366 × 768, le haut des trois colonnes est visible.',
    rangees: [{ colonnes: [
      { style: 'flex:0 1 320px', blocs: ['seanceListe', 'chemin'] },
      { style: 'flex:1 1 520px', blocs: ['planningOrd', 'revisionGrand', 'semaineOrd'] },
      { style: 'flex:0 1 360px', blocs: ['coursOrd', 'profOrd', 'domaines'] },
    ] }],
    donnees: ['Mêmes données que les propositions du téléphone 1 à 4, plus le chemin et les domaines déjà affichés.'],
    nouveau: ['Les quatre composants du téléphone, en variante ordinateur ; la grille de <code>WorkspacePage</code> passe de deux à trois colonnes.', 'Largeur portée à 1440 px (en-tête compris).'],
  },
  {
    id: 'ord-2-tableau', type: 'ord', titre: 'Ordinateur 2 : tableau de bord', largeur: 1680, bonjour: true,
    resume: 'Trois rangées : en haut, ce qu’il faut faire (révision, séance du jour, mes cours) ; au milieu, un seul calendrier de deux semaines qui montre aussi les cours réservés et les devoirs ; à gauche sous la révision, ma semaine ; en bas, trois tuiles (mon prof, le chemin, les domaines). Le plus rempli, pensé pour les grands écrans.',
    rangees: [
      { colonnes: [{ style: 'flex:1.5 1 520px', blocs: ['revisionGrand', 'semaineOrd'] }, { style: 'flex:1 1 340px', blocs: ['seanceListe'] }, { style: 'flex:1 1 340px', blocs: ['coursOrd'] }] },
      { colonnes: [{ style: 'flex:1 1 100%', blocs: ['planningUnifie'] }] },
      { colonnes: [{ style: 'flex:1 1 340px', blocs: ['profOrd'] }, { style: 'flex:1 1 340px', blocs: ['chemin'] }, { style: 'flex:1 1 340px', blocs: ['domaines'] }] },
    ],
    donnees: ['Mêmes données que l’ordinateur 1.', 'Calendrier : cours réservés (<code>useBookings().upcoming</code>) et échéances des devoirs (<code>session.devoirs</code>) posés sur les jours de <code>deuxSemaines</code>.', '« Bonjour Léa » : <code>profile.prenom</code>.'],
    nouveau: ['Ordinateur 1, plus les marques « Cours 17 h » et « Devoir » dans <code>PlanningSemaines</code>.', 'Largeur fluide jusqu’à 1680 px.'],
  },
  {
    id: 'ord-3-enrichi', type: 'ord', titre: 'Ordinateur 3 : deux colonnes enrichies', largeur: 1360,
    resume: 'Le plus court à coder : la mise en page d’aujourd’hui, avec ce que la feuille de route prévoyait déjà (la séance du jour sous la révision, les créneaux de cours à droite).',
    rangees: [{ colonnes: [{ style: 'flex:999 1 600px', blocs: ['planningOrd', 'revisionGrand', 'seanceLarge'] }, { style: 'flex:1 1 360px', blocs: ['coursOrd', 'chemin', 'domaines'] }] }],
    donnees: ['Propositions 1 (Ma séance) et 3 (Mes cours) du téléphone.'],
    nouveau: ['<code>BandeauSeance</code> en rangée large, <code>BandeauCours</code> enrichi. Pas de nouvelle grille.'],
  },
]

const toutes = [...TEL, ...ORD]
toutes.forEach((p, i) => {
  const prec = toutes[i - 1]
  const suiv = toutes[i + 1]
  p.precedent = prec ? [`${prec.id}.html`, prec.titre.split(':')[0].trim()] : null
  p.suivant = suiv ? [`${suiv.id}.html`, suiv.titre.split(':')[0].trim()] : null
  if (p.type === 'ord') p.largeurTete = p.largeur
})

const LOGO = await logoReduit()

function page(p) {

  return `<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${p.titre} · Racine, maquettes R1</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,600&family=Inter:wght@400;500;600;700&display=swap">
<style>
${css}
</style>
</head>
<body>
<div id="app"></div>
<script>
window.LOGO = ${JSON.stringify(LOGO)};
window.PAGE = ${JSON.stringify(p)};
</script>
<script>
${moteur}
</script>
</body>
</html>
`
}

for (const p of toutes) writeFileSync(join(sortie, `${p.id}.html`), page(p))

// --- Index -------------------------------------------------------------------
const TAILLE = {
  'tel-1-seance': 'S, environ 3 h', 'tel-2-semaine': 'S, environ 3 h', 'tel-3-cours': 'S, environ 2 h 30', 'tel-4-prof': 'S, environ 4 h',
  'tel-A-seance-semaine': 'S, environ 6 h', 'tel-B-prof-cours': 'S à M, environ 6 h 30',
  'ord-1-trois-colonnes': 'M, environ 14 h avec les quatre bandeaux', 'ord-2-tableau': 'M, environ 17 h', 'ord-3-enrichi': 'S, environ 7 h',
}
const RECO = {
  'tel-A-seance-semaine': 'Recommandée', 'ord-1-trois-colonnes': 'Recommandée', 'ord-3-enrichi': 'Repli si le temps manque',
}
const esc = (t) => t
function carte(p) {
  const imgs = p.type === 'tel' ? [`${p.id}.png`] : [`${p.id}-1366.png`, `${p.id}-1920.png`]
  const legendes = p.type === 'tel' ? ['390 × 844'] : ['1366 × 768', '1920 × 1080']
  return `<article class="prop${RECO[p.id] === 'Recommandée' ? ' reco' : ''}">
  <div class="vignettes ${p.type}">${imgs.map((src, i) => `<a href="${src}" target="_blank" rel="noopener"><img src="${src}" alt="Capture : ${p.titre}, ${legendes[i]}"><span>${legendes[i]}</span></a>`).join('')}</div>
  <div class="texte">
    ${RECO[p.id] ? `<span class="badge${RECO[p.id] === 'Recommandée' ? '' : ' repli'}">${RECO[p.id]}</span>` : ''}
    <h3>${esc(p.titre)}</h3>
    <p>${p.resume}</p>
    <details><summary>Données utilisées${p.nouveau ? ' et ce qu’il faut coder' : ''}</summary><ul>${p.donnees.map((d) => `<li>${d}</li>`).join('')}</ul>${p.nouveau ? `<p class="sous-titre">À coder</p><ul>${p.nouveau.map((d) => `<li>${d}</li>`).join('')}</ul>` : ''}</details>
    ${TAILLE[p.id] ? `<p class="taille">Taille : ${TAILLE[p.id]}</p>` : ''}
    <a class="ouvrir" href="${p.id}.html">Ouvrir la maquette</a>
  </div>
</article>`
}
const tel = TEL.filter((p) => !p.id.includes('-0-'))
const index = `<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Accueil : propositions R1 · Racine</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,600&family=Inter:wght@400;500;600;700&display=swap">
<style>
:root { --canvas: #FAFAF8; --surface: #FFFFFF; --muted: #F1F0EC; --line: #E2E0D9; --divider: #EDEAE3; --ink: #0F172A; --ink-soft: #334155; --ink-muted: #475569; --ink-subtle: #64748B; --accent-50: #EAF3FC; --accent-200: #A9CDF1; --accent: #0265C8; --accent-700: #034A8F; --mastered-50: #ECFDF5; --mastered-700: #047857; --progress-50: #FFFBEB; --progress-700: #B45309; }
* { box-sizing: border-box; }
body { margin: 0; background: var(--canvas); color: var(--ink); font-family: 'Inter', system-ui, sans-serif; line-height: 1.5; -webkit-font-smoothing: antialiased; }
main { max-width: 1180px; margin: 0 auto; padding: 32px 16px 64px; display: flex; flex-direction: column; gap: 28px; }
h1, h2, h3 { font-family: 'Fraunces', Georgia, serif; font-weight: 600; margin: 0; }
h1 { font-size: 32px; line-height: 38px; }
h2 { font-size: 24px; line-height: 30px; margin-top: 8px; }
h3 { font-size: 19px; line-height: 24px; }
p { margin: 0; }
a { color: var(--accent-700); font-weight: 600; }
code { font-size: 12.5px; background: var(--muted); border-radius: 5px; padding: 0 4px; }
.chapeau { font-size: 16px; color: var(--ink-soft); max-width: 820px; }
.encadre { background: var(--surface); border: 1px solid var(--line); border-radius: 18px; padding: 18px 22px; display: flex; flex-direction: column; gap: 8px; }
.encadre.bleu { border: 2px solid var(--accent); }
.encadre ul, .prop ul { margin: 0; padding-left: 20px; display: flex; flex-direction: column; gap: 4px; }
.grille { display: grid; grid-template-columns: repeat(auto-fill, minmax(340px, 1fr)); gap: 18px; }
.grille.ord { grid-template-columns: 1fr; }
.prop { background: var(--surface); border: 1px solid var(--line); border-radius: 18px; padding: 16px; display: flex; gap: 16px; }
.prop.reco { border: 2px solid var(--accent); }
.grille:not(.ord) .prop { flex-direction: column; }
.vignettes { display: flex; gap: 10px; flex-shrink: 0; }
.vignettes a { display: flex; flex-direction: column; gap: 4px; text-decoration: none; font-size: 12px; font-weight: 500; color: var(--ink-subtle); }
.vignettes img { display: block; border: 1px solid var(--line); border-radius: 12px; background: var(--muted); }
.vignettes.tel img { width: 100%; max-width: 300px; height: 420px; object-fit: cover; object-position: top; }
.vignettes.ord img { width: 300px; height: auto; }
.texte { display: flex; flex-direction: column; gap: 8px; min-width: 0; font-size: 14px; color: var(--ink-soft); }
.badge { align-self: flex-start; font-size: 12px; font-weight: 700; border-radius: 999px; padding: 2px 10px; background: var(--accent); color: #fff; }
.badge.repli { background: var(--progress-50); color: var(--progress-700); }
details { background: var(--canvas); border-radius: 10px; padding: 6px 10px; font-size: 13px; }
summary { cursor: pointer; font-weight: 600; min-height: 32px; display: flex; align-items: center; }
.sous-titre { font-weight: 600; margin-top: 6px; }
.taille { font-size: 13px; font-weight: 600; color: var(--ink); }
.ouvrir { align-self: flex-start; display: inline-flex; align-items: center; min-height: 44px; padding: 0 16px; border-radius: 12px; background: var(--accent); color: #fff; text-decoration: none; }
table { border-collapse: collapse; width: 100%; font-size: 14px; background: var(--surface); border: 1px solid var(--line); border-radius: 12px; overflow: hidden; }
th, td { text-align: left; vertical-align: top; padding: 8px 12px; border-bottom: 1px solid var(--divider); }
th { background: var(--muted); font-weight: 600; }
.ref { display: flex; flex-wrap: wrap; gap: 16px; align-items: flex-start; }
.ref a img { display: block; border: 1px solid var(--line); border-radius: 12px; }
@media (max-width: 760px) { .prop { flex-direction: column; } .vignettes.ord { flex-direction: column; } .vignettes.ord img { width: 100%; } }
</style>
</head>
<body>
<main>
  <header style="display:flex;flex-direction:column;gap:10px">
    <span style="font-size:13px;font-weight:600;color:var(--ink-subtle)">Racine · sprint R1 · maquettes de l’accueil · 9 novembre 2026</span>
    <h1>Un accueil plus rempli, au téléphone et sur ordinateur</h1>
    <p class="chapeau">Tes deux retours du 9 novembre : au téléphone, « un ou deux bandeaux de plus » ; sur ordinateur, l’accueil est « trop vide ». Voici quatre bandeaux possibles, deux combinaisons, et trois mises en page pour l’ordinateur. <b>Chaque bandeau repose sur une donnée que l’application a déjà</b> ; ce qui demanderait une donnée nouvelle est rangé à part, en bas.</p>
  </header>

  <section class="encadre bleu" aria-label="Recommandation">
    <h3>Recommandation</h3>
    <ul>
      <li><b>Téléphone : combinaison A, « Ma séance » et « Ma semaine ».</b> Elles valent pour tous les élèves (primaire compris), n’ajoutent aucune lecture à la base et répondent à deux questions que l’accueil laisse sans réponse : qu’est-ce que Go va me faire faire, et est-ce que j’avance ?</li>
      <li><b>Ordinateur : mise en page 1, trois colonnes.</b> Elle remplit 1366 et 1920 px, range la colonne de suivi de séance et les créneaux de cours prévus par la feuille de route, et réutilise exactement les bandeaux du téléphone (un seul code pour R6).</li>
      <li><b>Si le temps manque :</b> ordinateur 3 (deux colonnes enrichies), environ 7 h, sans nouvelle grille.</li>
      <li><b>Une décision à prendre :</b> « Ma semaine » ramène à l’accueil un résumé de statistiques que la refonte du 8 novembre avait mises dans Profil. Le bandeau reste factuel (pas de classement, pas de comparaison) et renvoie à Profil.</li>
    </ul>
  </section>

  <section class="encadre" aria-label="Comment lire">
    <h3>Comment lire les maquettes</h3>
    <ul>
      <li>À côté du téléphone (ou derrière le bouton « À propos de cette maquette » sur ordinateur) : <b>quatre états de l’élève</b> (contrôle vendredi, sans contrôle, séance faite, premier jour). Un bandeau sans rien de vrai à dire disparaît, et le panneau le signale.</li>
      <li>Chaque bouton ouvre une feuille qui dit <b>quel écran il ouvre dans l’application</b> (adresse comprise). Les jours du planning et les étapes de la séance se touchent ; « Dernier message » se déplie.</li>
      <li>Les données sont celles de Léa, 4<sup>e</sup>, lundi 9 novembre, comme dans les maquettes validées de la refonte.</li>
    </ul>
  </section>

  <h2>L’accueil d’aujourd’hui (référence)</h2>
  <div class="ref">
    <a href="tel-0-actuel.html"><img src="tel-0-actuel.png" width="220" alt="Accueil actuel au téléphone"></a>
    <a href="ord-0-actuel.html"><img src="ord-0-actuel-1920.png" width="520" alt="Accueil actuel sur ordinateur, 1920 px"></a>
    <p style="max-width:300px;font-size:14px;color:var(--ink-soft)">Au téléphone, environ 280 px restent vides sous « Réserver un cours » à 390 × 844. Sur ordinateur, la page s’arrête à 1240 px de large et aux trois quarts de la hauteur à 1920 × 1080.</p>
  </div>

  <h2>Téléphone : quatre bandeaux</h2>
  <div class="grille">${tel.filter((p) => !/-[AB]-/.test(p.id)).map(carte).join('')}</div>

  <h2>Téléphone : deux combinaisons de « un ou deux bandeaux »</h2>
  <div class="grille">${tel.filter((p) => /-[AB]-/.test(p.id)).map(carte).join('')}</div>

  <h2>Ordinateur : trois mises en page</h2>
  <div class="grille ord">${ORD.filter((p) => !p.id.includes('-0-')).map(carte).join('')}</div>

  <h2>À part : il faudrait une donnée nouvelle, ou c’est écarté</h2>
  <table>
    <thead><tr><th>Idée</th><th>Pourquoi à part</th><th>Ce qu’il faudrait</th></tr></thead>
    <tbody>
      <tr><td>« Nouveau message de ton prof »</td><td>La base ne sait pas si un message a été lu : l’écrire serait mentir.</td><td>Colonne <code>lu_le</code> sur les messages de suivi (migration) et son écriture à l’ouverture du fil.</td></tr>
      <tr><td>« Ce que ton parent voit » (« ton parent reçoit ce bilan dimanche »)</td><td>L’élève ne lit pas le réglage <code>rapport_hebdo</code> du lien parent : on ne sait pas si le parent reçoit le résumé.</td><td>Une fonction de lecture pour l’élève (rapport actif ou non), migration.</td></tr>
      <tr><td>Les compétences acquises cette semaine, nommées</td><td>Pas de date d’acquisition : on sait compter « acquises ou confirmées » (niveau 4 et ligne modifiée dans la semaine), pas les nommer sûrement.</td><td>Colonne <code>acquise_le</code> dans <code>skill_progress</code>, écrite par <code>corriger</code> et <code>rendre-super</code>.</td></tr>
      <tr><td>« Défi éclair » : des cartes défi en plus de Go</td><td>Données présentes, mais contraire à la décision du 8 novembre (un seul geste, Go ; les rappels sont dans Go).</td><td>Rien ; écarté.</td></tr>
      <tr><td>Comparaison avec la classe, classement</td><td>Écarté par l’étude d’engagement (pas de classement ni de note).</td><td>Rien ; écarté.</td></tr>
    </tbody>
  </table>

  <p style="font-size:13px;color:var(--ink-subtle)">Maquettes autonomes (HTML, CSS et JS en ligne, polices Google). Régénérer : <code>node outils/fabrique.mjs</code> puis <code>node outils/captures.mjs</code> (Playwright de Math_Edu_Application, fichiers ouverts en local, aucun port). Rapport complet : <code>_travail/R1_maquettes/rapport_accueil.md</code>.</p>
</main>
</body>
</html>
`
writeFileSync(join(sortie, 'index.html'), index)
writeFileSync(join(ici, 'pages.json'), JSON.stringify(toutes.map(({ id, type, titre, resume, donnees, nouveau }) => ({ id, type, titre, resume, donnees, nouveau })), null, 2))
console.log(`${toutes.length} maquettes écrites dans ${sortie}`)
