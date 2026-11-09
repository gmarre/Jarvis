/* Maquettes R1, leçon : contenu et outils partagés par toutes les options.
   Contenu : carte mentale MM-C-05 « Additionner et soustraire des fractions (5e) »,
   telle qu'elle est en base (relu_agent), découpée en idées.
   « Voir autrement » : inventé pour la maquette, marqué « exemple » (A7, A8 à venir).
   Questions éclair : cartes défi réelles FC-C013-03, FC-C013-05, FC-C033-05, mises en choix. */

// Le Markdown d'origine, mot pour mot (sert à l'option 1, la carte mentale).
const MARKDOWN = "# Additionner et soustraire des fractions\n\n## Additionner et soustraire des fractions de dénominateurs différents (5e)\n### Même dénominateur : on additionne ou on soustrait les **numérateurs**, et on **garde** le dénominateur\n### Dénominateurs différents : on écrit d'abord les deux fractions avec un **dénominateur commun**, un **multiple commun** aux deux dénominateurs\n### Pour changer de dénominateur, on multiplie le numérateur **et** le dénominateur par le **même** nombre\n#### pour $\\frac{2}{3} + \\frac{1}{7}$ : 21 est un multiple de 3 et de 7 ; on multiplie les deux termes de $\\frac{2}{3}$ par 7, ceux de $\\frac{1}{7}$ par 3\n#### $\\frac{2}{3} + \\frac{1}{7} = \\frac{14}{21} + \\frac{3}{21} = \\frac{17}{21}$\n### Si un dénominateur est un multiple de l'autre, il sert de dénominateur commun\n#### $\\frac{1}{8} + \\frac{3}{16} = \\frac{2}{16} + \\frac{3}{16} = \\frac{5}{16}$\n### Soustraire : même méthode, on soustrait les numérateurs\n#### $\\frac{4}{5} - \\frac{2}{3} = \\frac{12}{15} - \\frac{10}{15} = \\frac{2}{15}$\n### Un **entier** s'écrit comme une fraction, avec le dénominateur voulu\n#### $2 - \\frac{5}{8} = \\frac{16}{8} - \\frac{5}{8} = \\frac{11}{8}$\n### Contrôle : une somme de deux fractions est plus grande que chacune d'elles\n### Erreur à éviter : additionner les numérateurs entre eux et les dénominateurs entre eux, et trouver $\\frac{4}{24}$ pour $\\frac{1}{8} + \\frac{3}{16}$ ; c'est **faux**, on réduit d'abord au même dénominateur : la somme vaut $\\frac{5}{16}$\n\n## Problèmes : des parts d'un même tout (5e)\n### Des parts d'un **même tout** s'additionnent ou se soustraient comme des fractions\n### Le **tout** vaut **1** : la part qui **reste**, c'est 1 moins les parts déjà prises\n#### un champ : $\\frac{1}{7}$ en blé et $\\frac{4}{5}$ en maïs ; ensemble, $\\frac{5}{35} + \\frac{28}{35} = \\frac{33}{35}$ du champ\n#### il reste $1 - \\frac{33}{35} = \\frac{35}{35} - \\frac{33}{35} = \\frac{2}{35}$ du champ en prairie\n### « De combien une part **dépasse** l'autre » : on calcule leur **différence**\n#### le maïs dépasse le blé de $\\frac{28}{35} - \\frac{5}{35} = \\frac{23}{35}$ du champ\n### Méthode : écrire toutes les parts avec le même dénominateur, puis relire la question avant de répondre\n### Erreur à éviter : répondre $\\frac{33}{35}$ quand on demande la part qui reste ; c'est **faux**, il faut encore la retrancher du tout : il reste $\\frac{2}{35}$";

// La même leçon, découpée en idées (ce que ferait un analyseur en R2 : ## = partie, ### = idée, #### = calcul).
const LECON = {
  id: 'MM-C-05',
  titre: 'Additionner et soustraire des fractions',
  classe: '5e',
  domaine: 'Fractions',
  competences: [
    { id: 'C013', label: 'Additionner et soustraire des fractions de dénominateurs différents', etat: 'en cours' },
    { id: 'C033', label: "Problèmes d'addition et de soustraction de fractions", etat: 'à travailler' },
  ],
  parties: [
    {
      id: 'p1', titre: 'Dénominateurs différents',
      idees: [
        { id: 'meme', type: 'regle', titre: 'Même dénominateur',
          texte: 'On additionne ou on soustrait les **numérateurs**, et on **garde** le dénominateur.' },
        { id: 'commun', type: 'regle', titre: 'Dénominateurs différents',
          texte: "On écrit d'abord les deux fractions avec un **dénominateur commun** : un **multiple commun** aux deux dénominateurs." },
        { id: 'changer', type: 'methode', titre: 'Changer de dénominateur',
          texte: 'On multiplie le numérateur **et** le dénominateur par le **même** nombre.' },
        { id: 'ex1', type: 'exemple', titre: 'Exemple résolu', enonce: 'Calculer $\\frac{2}{3} + \\frac{1}{7}$.',
          etapes: [
            { t: '21 est un multiple de 3 et de 7 : ce sera le dénominateur commun.' },
            { t: 'On multiplie les deux termes de $\\frac{2}{3}$ par 7, ceux de $\\frac{1}{7}$ par 3.' },
            { t: 'On additionne les numérateurs.', m: '\\frac{2}{3} + \\frac{1}{7} = \\frac{14}{21} + \\frac{3}{21} = \\frac{17}{21}' },
          ] },
        { id: 'multiple', type: 'astuce', titre: "Un dénominateur multiple de l'autre",
          texte: 'Il sert de dénominateur commun.', m: '\\frac{1}{8} + \\frac{3}{16} = \\frac{2}{16} + \\frac{3}{16} = \\frac{5}{16}' },
        { id: 'soustraire', type: 'regle', titre: 'Soustraire',
          texte: 'Même méthode : on soustrait les numérateurs.', m: '\\frac{4}{5} - \\frac{2}{3} = \\frac{12}{15} - \\frac{10}{15} = \\frac{2}{15}' },
        { id: 'entier', type: 'regle', titre: 'Avec un entier',
          texte: "Un **entier** s'écrit comme une fraction, avec le dénominateur voulu.", m: '2 - \\frac{5}{8} = \\frac{16}{8} - \\frac{5}{8} = \\frac{11}{8}' },
        { id: 'controle', type: 'controle', titre: 'Je contrôle mon résultat',
          texte: "Une somme de deux fractions est plus grande que chacune d'elles." },
        { id: 'piege1', type: 'piege', titre: 'Erreur à éviter',
          texte: 'Additionner les numérateurs entre eux et les dénominateurs entre eux.',
          faux: '\\frac{1}{8} + \\frac{3}{16} = \\frac{4}{24}', juste: '\\frac{1}{8} + \\frac{3}{16} = \\frac{5}{16}',
          apres: "On réduit d'abord au même dénominateur." },
      ],
    },
    {
      id: 'p2', titre: "Problèmes : des parts d'un même tout",
      idees: [
        { id: 'tout', type: 'regle', titre: "Des parts d'un même tout",
          texte: "Elles s'additionnent ou se soustraient comme des fractions. Le **tout** vaut **1** : la part qui **reste**, c'est 1 moins les parts déjà prises." },
        { id: 'ex2', type: 'exemple', titre: 'Exemple résolu : le champ',
          enonce: 'Un champ : $\\frac{1}{7}$ en blé et $\\frac{4}{5}$ en maïs. Le reste est en prairie.',
          etapes: [
            { t: 'Ensemble, le blé et le maïs occupent :', m: '\\frac{5}{35} + \\frac{28}{35} = \\frac{33}{35}' },
            { t: 'Il reste en prairie :', m: '1 - \\frac{33}{35} = \\frac{35}{35} - \\frac{33}{35} = \\frac{2}{35}' },
          ] },
        { id: 'depasse', type: 'regle', titre: '« De combien une part dépasse l’autre »',
          texte: 'On calcule leur **différence**. Le maïs dépasse le blé de :', m: '\\frac{28}{35} - \\frac{5}{35} = \\frac{23}{35}' },
        { id: 'methode2', type: 'methode', titre: 'Méthode',
          texte: 'Écrire toutes les parts avec le même dénominateur, puis **relire la question** avant de répondre.' },
        { id: 'piege2', type: 'piege', titre: 'Erreur à éviter',
          texte: 'Répondre $\\frac{33}{35}$ quand on demande la part qui reste.',
          faux: '\\text{il reste } \\frac{33}{35}', juste: '\\text{il reste } 1 - \\frac{33}{35} = \\frac{2}{35}',
          apres: 'Il faut encore la retrancher du tout.' },
      ],
    },
  ],
};

const TYPES = {
  regle: 'Règle', methode: 'Méthode', exemple: 'Exemple résolu', astuce: 'Astuce',
  controle: 'Je contrôle', piege: 'Erreur à éviter', autrement: 'Voir autrement',
};

// « Voir autrement » : une autre façon d'expliquer la même idée. Exemples inventés.
const AUTREMENT = {
  meme: { approche: 'Avec des mots',
    texte: "2 septièmes + 3 septièmes, c'est 5 septièmes, comme 2 pommes + 3 pommes font 5 pommes. Le dénominateur dit **de quoi on parle** : il ne s'additionne pas.",
    m: '\\frac{2}{7} + \\frac{3}{7} = \\frac{5}{7}' },
  commun: { approche: 'Comme des unités',
    texte: "On n'ajoute pas 2 tiers et 1 septième tels quels, pas plus que 2 mètres et 1 centimètre. On les change d'abord en une **même unité** : ici, des vingt-et-unièmes. 14 vingt-et-unièmes + 3 vingt-et-unièmes = **17 vingt-et-unièmes**." },
  changer: { approche: 'Couper plus fin',
    texte: "Une barre coupée en 3, dont 2 parts colorées. On recoupe chaque part en 7 : il y a 7 fois plus de parts, 7 fois plus de parts colorées, et **la même quantité** de barre.",
    figure: 'couper' },
  ex1: { approche: 'Avec des barres (méthode de Singapour)',
    texte: "Une même grille de 3 lignes et 7 colonnes sert aux deux fractions. Deux lignes sur trois, c'est 14 cases ; une colonne sur sept, 3 cases. Ensemble : **17 cases sur 21**.",
    figure: 'barres21' },
  piege1: { approche: 'Le bon sens',
    texte: "$\\frac{4}{24}$, c'est $\\frac{1}{6}$ : plus petit que $\\frac{3}{16}$ tout seul. En ajoutant $\\frac{1}{8}$, on aurait perdu quelque chose. Impossible : la somme doit être **plus grande**.",
    figure: 'droite' },
  ex2: { approche: 'Le champ en 35 parcelles',
    texte: 'On découpe le champ en 35 parcelles égales. Le blé en prend 5, le maïs 28. Il reste **2 parcelles** pour la prairie.',
    figure: 'champ' },
  piege2: { approche: 'Relire la question',
    texte: "$\\frac{33}{35}$, c'est presque tout le champ : la part **déjà prise**. La question demande ce qui **reste** : un petit bout, 2 parcelles sur 35." },
};

// Questions éclair, d'après des cartes défi réelles des deux compétences.
const QUESTIONS = [
  { id: 'q1', source: 'FC-C013-03', enonce: 'Combien font $\\frac{1}{4} + \\frac{5}{8}$ ?',
    choix: ['\\frac{6}{12}', '\\frac{7}{8}', '\\frac{6}{8}', '\\frac{5}{8}'], bon: 1,
    explication: 'On écrit $\\frac{1}{4} = \\frac{2}{8}$, puis $\\frac{2}{8} + \\frac{5}{8} = \\frac{7}{8}$.',
    erreurs: { 0: 'On a additionné les numérateurs entre eux et les dénominateurs entre eux.' } },
  { id: 'q2', source: 'FC-C013-05', enonce: 'Vrai ou faux : $\\frac{1}{3} + \\frac{1}{2} = \\frac{2}{5}$.',
    choix: ['\\text{Vrai}', '\\text{Faux}'], bon: 1,
    explication: "On n'additionne pas les dénominateurs : $\\frac{2}{6} + \\frac{3}{6} = \\frac{5}{6}$. D'ailleurs, $\\frac{2}{5}$ est plus petit que $\\frac{1}{2}$." },
  { id: 'q3', source: 'FC-C033-05', enonce: 'Léa mange $\\frac{1}{5}$ d’un gâteau, Tom $\\frac{1}{2}$. Vrai ou faux : il reste $\\frac{7}{10}$ du gâteau.',
    choix: ['\\text{Vrai}', '\\text{Faux}'], bon: 1,
    explication: 'En effet, $\\frac{7}{10}$ est la part mangée ; il faut encore la retrancher du tout : il reste $1 - \\frac{7}{10} = \\frac{3}{10}$ du gâteau.' },
];

/* ---------------- Outils ---------------- */

const toutesLesIdees = () => LECON.parties.flatMap((p) => p.idees.map((i) => ({ ...i, partie: p })));

function echapper(s) {
  return s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
}

// Formule : KaTeX (comme l'application) ; sans réseau, un rendu HTML simple des fractions.
function tex(t, display = false) {
  if (window.katex) {
    try { return window.katex.renderToString(t, { displayMode: display, throwOnError: false, strict: false }); } catch (e) { /* repli */ }
  }
  let h = echapper(t)
    .replace(/\\text\{([^}]*)\}/g, '$1')
    .replace(/\\frac\{([^}]*)\}\{([^}]*)\}/g, '<span class="fr"><span>$1</span><span>$2</span></span>')
    .replace(/\\times/g, '×').replace(/\\div/g, '÷').replace(/\{,\}/g, ',').replace(/\\,/g, ' ')
    .replace(/ - /g, ' − ');
  return `<span class="m">${h}</span>`;
}

// Équivalent de RichText : $formule$ et **gras**, tout le reste échappé.
// `grandes` : fractions en taille normale dans le texte (\displaystyle), et non réduites
// comme dans la carte mentale actuelle, où elles sont presque illisibles.
function rt(s, grandes = true) {
  return s.split(/(\$[^$]+\$|\*\*[^*]+\*\*)/g).map((c) => {
    if (!c) return '';
    if (c.startsWith('$') && c.endsWith('$') && c.length > 2) return tex((grandes && c.includes('\\frac') ? '\\displaystyle ' : '') + c.slice(1, -1));
    if (c.startsWith('**') && c.endsWith('**')) return `<strong>${rt(c.slice(2, -2), grandes)}</strong>`;
    return echapper(c);
  }).join('');
}

const formule = (m) => `<div class="formule">${tex(m, true)}</div>`;
const etiquette = (type) => `<span class="type t-${type}">${TYPES[type]}</span>`;

/* Figures de « Voir autrement » */
function grille(lignes, colonnes, couleur, taille) {
  let h = `<span class="grille" style="--case:${taille}px;grid-template-columns:repeat(${colonnes},${taille}px)">`;
  for (let i = 0; i < lignes; i++) for (let j = 0; j < colonnes; j++) {
    const c = couleur(i, j, i * colonnes + j);
    h += `<span${c ? ` style="background:${c};outline:0"` : ''}></span>`;
  }
  return h + '</span>';
}
function figure(nom, petit) {
  const bleu = 'var(--accent)', orange = 'var(--brand-orange)';
  if (nom === 'barres21') {
    const t = petit ? 11 : 14;
    return `<div class="figure">
      <span class="grille-bloc">${grille(3, 7, (i) => (i < 2 ? bleu : ''), t)}<span class="lib">${tex('\\frac{2}{3} = \\frac{14}{21}')}</span></span>
      <span class="op">+</span>
      <span class="grille-bloc">${grille(3, 7, (i, j) => (j === 0 ? orange : ''), t)}<span class="lib">${tex('\\frac{1}{7} = \\frac{3}{21}')}</span></span>
      <span class="op">=</span>
      <span class="grille-bloc">${grille(3, 7, (i, j, k) => (k < 14 ? bleu : k < 17 ? orange : ''), t)}<span class="lib">${tex('\\frac{17}{21}')}</span></span>
    </div>`;
  }
  if (nom === 'couper') {
    const barre = (n, pris, coupe) => {
      let h = '<span style="display:flex;width:100%;height:30px;border-radius:6px;overflow:hidden;outline:1px solid var(--line)">';
      for (let k = 0; k < n; k++) h += `<span style="flex:1;background:${k < pris ? bleu : 'var(--surface)'};border-left:${k ? (k % coupe === 0 ? '2px solid var(--ink-soft)' : '1px solid var(--accent-200)') : '0'}"></span>`;
      return h + '</span>';
    };
    return `<div class="figure" style="flex-direction:column;align-items:stretch">
      <span class="lib">${tex('\\frac{2}{3}')} : 3 parts, 2 colorées</span>${barre(3, 2, 1)}
      <span class="lib" style="margin-top:6px">${tex('\\frac{14}{21}')} : chaque part recoupée en 7</span>${barre(21, 14, 7)}
    </div>`;
  }
  if (nom === 'droite') {
    const pt = (x, lab, haut, coul) => `<span style="position:absolute;left:${x}%;top:0;height:100%">
      <span style="position:absolute;left:-1px;top:21px;width:3px;height:18px;background:${coul}"></span>
      <span style="position:absolute;${haut ? 'bottom:42px' : 'top:44px'};transform:translateX(-50%);white-space:nowrap;color:${coul};font-weight:600;font-size:15px">${lab}</span></span>`;
    // Droite de 0 à 1/2 : 1/6, 3/16 et 5/16 y sont lisibles.
    return `<div class="figure" style="display:block;padding:14px 18px">
      <div style="position:relative;height:84px;margin:34px 10px 0">
        <span style="position:absolute;left:0;right:0;top:29px;height:2px;background:var(--ink-soft)"></span>
        ${pt(0, '0', false, 'var(--ink-soft)')}${pt(100, tex('\\frac{1}{2}'), false, 'var(--ink-soft)')}
        ${pt(33.3, tex('\\frac{4}{24} = \\frac{1}{6}'), false, 'var(--wrong-600)')}
        ${pt(37.5, tex('\\frac{3}{16}'), true, 'var(--ink)')}
        ${pt(62.5, tex('\\frac{5}{16}'), true, 'var(--mastered-700)')}
      </div>
      <p class="leg" style="margin:4px 0 0">On part de ${tex('\\frac{3}{16}')} et on ajoute : on doit aller vers la droite.</p>
    </div>`;
  }
  if (nom === 'champ') {
    const t = petit ? 26 : 34;
    return `<div class="figure">
      ${grille(5, 7, (i, j, k) => (k < 5 ? 'var(--brand-jaune)' : k < 33 ? 'var(--accent-200)' : 'var(--brand-vert)'), t)}
      <span class="legende"><span><i style="background:var(--brand-jaune)"></i>blé : 5</span><span><i style="background:var(--accent-200)"></i>maïs : 28</span><span><i style="background:var(--brand-vert)"></i>prairie : 2</span></span>
    </div>`;
  }
  return '';
}

/** Bloc « Voir autrement » d'une idée. */
function blocAutrement(id, { petit = false, pour = false } = {}) {
  const a = AUTREMENT[id];
  if (!a) return '';
  const idee = toutesLesIdees().find((i) => i.id === id);
  return `<div class="autre" data-autre="${id}">
    <div class="tete">${etiquette('autrement')}<span class="puce exemple">exemple</span></div>
    ${pour ? `<p class="pour">Pour : ${rt(idee.titre)}</p>` : ''}
    <p><span class="approche">${echapper(a.approche)}.</span> ${rt(a.texte)}</p>
    ${a.m ? formule(a.m) : ''}
    ${a.figure ? figure(a.figure, petit) : ''}
  </div>`;
}

/** Le contenu d'une idée (sans le cadre de carte). `pas` : étapes d'exemple dévoilées une à une. */
function corpsIdee(i, { pas = true } = {}) {
  let h = '';
  if (i.enonce) h += `<p>${rt(i.enonce)}</p>`;
  if (i.texte) h += `<p>${rt(i.texte)}</p>`;
  if (i.m) h += formule(i.m);
  if (i.etapes) {
    h += `<ol class="etapes">${i.etapes.map((e, k) => `<li class="${pas && k > 0 ? 'cachee' : ''}"><span class="num">${k + 1}</span><div>${rt(e.t)}${e.m ? formule(e.m) : ''}</div></li>`).join('')}</ol>`;
    if (pas) h += `<div class="etapes-actions"><button class="btn sec petit" data-act="etape">Étape suivante (2 sur ${i.etapes.length})</button><button class="btn-texte" data-act="etapes-tout">Tout voir</button></div>`;
  }
  if (i.faux) {
    h += `<div class="faux-juste"><div class="faux"><b>Faux</b>${tex(i.faux)}</div><div class="juste"><b>Juste</b>${tex(i.juste)}</div></div>`;
    if (i.apres) h += `<p>${rt(i.apres)}</p>`;
  }
  return h;
}

/** Dévoile l'étape suivante d'un exemple résolu (bouton data-act="etape"). */
function etapeSuivante(bouton, tout) {
  const bloc = bouton.closest('.carte, .etage, .idee-bloc, .ecran');
  const cachees = bloc.querySelectorAll('.etapes li.cachee');
  const n = bloc.querySelectorAll('.etapes li').length;
  if (tout) cachees.forEach((li) => li.classList.remove('cachee'));
  else if (cachees[0]) cachees[0].classList.remove('cachee');
  const reste = bloc.querySelectorAll('.etapes li.cachee').length;
  const actions = bloc.querySelector('.etapes-actions');
  if (!reste) actions.remove();
  else bloc.querySelector('[data-act="etape"]').textContent = `Étape suivante (${n - reste + 1} sur ${n})`;
}

const choixHtml = (c) => (c.startsWith('\\text{') ? echapper(c.slice(6, -1)) : tex('\\displaystyle ' + c));

/** Une question éclair ; `etat` = index choisi ou null. */
function questionHtml(q, etat, n, total) {
  const fait = etat !== null && etat !== undefined;
  const juste = fait && etat === q.bon;
  return `<div class="qe" data-q="${q.id}">
    <span class="type t-regle">Question éclair ${n} sur ${total}</span>
    <p class="enonce">${rt(q.enonce)}</p>
    <div class="choix">${q.choix.map((c, k) => `<button data-act="repondre" data-k="${k}" ${fait ? 'disabled' : ''} class="${fait && k === q.bon ? 'bon' : fait && k === etat ? 'mauvais' : ''}">${choixHtml(c)}</button>`).join('')}</div>
    ${fait ? `<div class="verdict ${juste ? 'ok' : 'ko'}"><strong>${juste ? 'Juste !' : 'Pas encore'}</strong>${!juste && q.erreurs && q.erreurs[etat] ? rt(q.erreurs[etat]) + ' ' : ''}${juste ? '' : `La bonne réponse : ${choixHtml(q.choix[q.bon])}. `}${rt(q.explication)}</div>` : ''}
  </div>`;
}

/* Habillage des cadres */
function enteteOrdi() {
  return `<header class="ent-ordi"><div class="marque"><img src="racine-symbole.png" alt=""><span>Racine</span></div>
    <div class="nav" aria-hidden="true"><span>Accueil</span><span>Graphe</span><span class="actif">Cartable</span><span>Réserver un cours</span><span>Profil</span></div></header>`;
}
function enteteTel(titre, droite = '') {
  return `<header class="ent-tel"><a class="ic" href="index.html" aria-label="Retour aux options" title="Retour aux options">
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="15 6 9 12 15 18"/></svg></a>
    <span class="titre">${titre}</span>${droite}</header>`;
}
const finLecon = () => `<div class="fin-lecon">
  <p style="margin:0;font-weight:700">Revoir la leçon</p>
  <p style="margin:0;color:var(--ink-muted);font-size:.9em;line-height:1.5">La revoir au bon moment, de plus en plus espacé, c’est ce qui la fait tenir.</p>
  <button class="btn plein" data-act="revise">J’ai révisé cette carte</button>
  <p class="ok">Carte révisée. Prochaine échéance : J+3, soit dans 3 jours.</p>
  <button class="btn sec plein" data-act="exos">S’entraîner sur ces notions</button>
</div>`;

function toast(cadre, msg) {
  let t = cadre.querySelector('.toast');
  if (!t) { t = document.createElement('div'); t.className = 'toast'; cadre.appendChild(t); }
  t.textContent = msg;
  t.classList.add('on');
  clearTimeout(t._m);
  t._m = setTimeout(() => t.classList.remove('on'), 2600);
}

/** Actions communes à toutes les options. Renvoie true si l'action est traitée. */
function actionCommune(act, el, cadre) {
  if (act === 'etape') { etapeSuivante(el, false); return true; }
  if (act === 'etapes-tout') { etapeSuivante(el, true); return true; }
  if (act === 'revise') { el.closest('.fin-lecon').classList.add('fait'); return true; }
  if (act === 'exos') { toast(cadre, 'Ici s’ouvrent les exercices de la notion (hors maquette).'); return true; }
  return false;
}

/** Monte une option dans chaque cadre de la page, et gère ?vue=ordi|tel. */
function monter(fabrique) {
  const vue = new URLSearchParams(location.search).get('vue');
  if (vue === 'ordi' || vue === 'tel') {
    document.body.classList.add('vue-seule');
    document.querySelectorAll('.bloc').forEach((b) => { if (!b.querySelector(`.cadre-${vue}`)) b.classList.add('cache'); });
  }
  document.querySelectorAll('.cadre').forEach((cadre) => fabrique(cadre, cadre.classList.contains('cadre-tel') ? 'tel' : 'ordi'));
}

/** Arbre de la carte mentale, d'après le Markdown (comme lib/mindmapTree.ts). */
function arbreDuMarkdown(md) {
  const racine = { texte: '', enfants: [], prof: 0 };
  const pile = [racine];
  md.split('\n').forEach((l) => {
    const m = l.match(/^(#{1,4})\s+(.*)$/);
    if (!m) return;
    const prof = m[1].length;
    const n = { texte: m[2].replace(/\s*\((5e)\)$/, ''), enfants: [], prof };
    if (prof === 1) { racine.texte = n.texte; pile.length = 1; return; }
    while (pile.length > prof - 1) pile.pop();
    pile[pile.length - 1].enfants.push(n);
    pile.push(n);
  });
  return racine;
}

/* Carte mentale en HTML (rendu proche de markmap : texte souligné, rond qui plie). */
const COULEURS_BRANCHES = ['var(--ink)', 'var(--accent)', 'var(--mastered)', 'var(--progress)', 'var(--accent-700)'];
function noeudHtml(n, prof, ouvrirJusqua) {
  const nb = n.enfants.length;
  const ouvert = prof < ouvrirJusqua;
  const coul = COULEURS_BRANCHES[prof % COULEURS_BRANCHES.length];
  return `<div class="nd ${nb ? (ouvert ? 'ouvert' : 'ferme') : ''}" style="--cb:${coul}">
    <div class="lab ${prof === 0 ? 'racine' : ''}"><span class="txt">${rt(n.texte, false)}</span>${nb ? `<button class="rond" data-act="plier" aria-label="Déplier ou replier (${nb})" title="Déplier ou replier"><i>${nb}</i></button>` : ''}</div>
    ${nb ? `<div class="enf">${n.enfants.map((e) => noeudHtml(e, prof + 1, ouvrirJusqua)).join('')}</div>` : ''}
  </div>`;
}
function arbreHtml(ouvrirJusqua = 2) {
  return `<div class="arbre">${noeudHtml(arbreDuMarkdown(MARKDOWN), 0, ouvrirJusqua)}</div>`;
}
function plier(bouton) {
  const nd = bouton.closest('.nd');
  nd.classList.toggle('ouvert');
  nd.classList.toggle('ferme');
}
function toutDeplier(zone, ouvrir) {
  zone.querySelectorAll('.nd.ouvert, .nd.ferme').forEach((nd, k) => {
    const garder = !ouvrir && nd.closest('.arbre').firstElementChild === nd;
    nd.classList.toggle('ouvert', ouvrir || garder);
    nd.classList.toggle('ferme', !(ouvrir || garder));
  });
}
