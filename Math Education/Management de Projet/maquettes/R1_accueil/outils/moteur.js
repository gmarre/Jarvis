/* Moteur commun des maquettes R1 de l'accueil. Chaque page HTML porte
   window.PAGE (quels bandeaux, dans quel ordre) ; tout le reste vient d'ici.
   Les donnees sont celles de Lea, 4e, lundi 9 novembre 2026, comme dans les
   maquettes validees de la refonte (Main.dc.html, Ordinateur.dc.html). */
(function () {
  'use strict';
  var P = window.PAGE;
  var Q = new URLSearchParams(location.search);
  var CAPTURE = Q.has('capture');
  var S = { etat: Q.get('etat') || P.etatDefaut || 'controle', jour: null, jourOrd: null, etape: null, avant: false, msg: !!P.msgOuvert, arrivee: null, panneau: false };
  if (CAPTURE) document.body.classList.add('capture');
  if (Q.has('long')) document.body.classList.add('long');

  // --- Icones -----------------------------------------------------------------
  function svg(d, s, extra) { return '<svg width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"' + (extra || '') + '>' + d + '</svg>'; }
  var I = {
    flamme: function (s) { return '<svg width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="#FC7243" aria-hidden="true"><path d="M12 2c1 3.5 4.5 5.5 4.5 10a4.5 4.5 0 0 1-9 0c0-2 1-3.5 2-4.5.3 1.6 1.2 2.6 2.2 3 .2-3.1-.6-5.6.3-8.5z"/></svg>'; },
    chevron: function (s) { return svg('<polyline points="9 6 15 12 9 18"/>', s || 16); },
    check: function (s) { return svg('<polyline points="5 12.5 10 17 19 7"/>', s || 14, ' stroke-width="3"'); },
    calendrier: function (s) { return svg('<rect x="3.5" y="5" width="17" height="15" rx="2.5"/><line x1="3.5" y1="10" x2="20.5" y2="10"/><line x1="8" y1="3" x2="8" y2="7"/><line x1="16" y1="3" x2="16" y2="7"/>', s || 22); },
    accueil: function () { return svg('<path d="M4 11 12 4l8 7v8.5a1 1 0 0 1-1 1h-4.5V15h-5v5.5H5a1 1 0 0 1-1-1z"/>', 22); },
    graphe: function () { return svg('<circle cx="6" cy="18" r="2.5"/><circle cx="18" cy="18" r="2.5"/><circle cx="12" cy="6" r="2.5"/><line x1="7.3" y1="15.9" x2="10.8" y2="8.2"/><line x1="16.7" y1="15.9" x2="13.2" y2="8.2"/>', 22); },
    cartable: function () { return svg('<path d="M4 5.5A1.5 1.5 0 0 1 5.5 4H11v16H5.5A1.5 1.5 0 0 1 4 18.5z"/><path d="M20 5.5A1.5 1.5 0 0 0 18.5 4H13v16h5.5a1.5 1.5 0 0 0 1.5-1.5z"/>', 22); },
    profil: function () { return svg('<circle cx="12" cy="8" r="4"/><path d="M4.5 20.5c1.2-3.8 4-5.5 7.5-5.5s6.3 1.7 7.5 5.5"/>', 22); },
    cible: function (s) { return svg('<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1" fill="currentColor"/>', s || 16); },
    crayon: function (s) { return svg('<path d="M4 20h4L19 9l-4-4L4 16z"/><line x1="13.5" y1="6.5" x2="17.5" y2="10.5"/>', s || 16); },
    bulle: function (s) { return svg('<path d="M4 5h16v11H9l-5 4z"/>', s || 16); }
  };
  function logo(s) { return window.LOGO ? '<img src="' + window.LOGO + '" width="' + s + '" height="' + s + '" alt="">' : ''; }

  // --- Donnees ----------------------------------------------------------------
  function J(jour, num, type, min, detail, extra) { return { jour: jour, num: num, type: type, min: min, detail: detail, extra: extra || null }; }
  var DOMAINES = [
    ['Numération', 30, 33, '#2B8FE0'], ['Calcul numérique', 27, 39, '#2F5BD8'], ['Fractions', 14, 26, '#7048E8'],
    ['Nombres décimaux', 18, 20, '#0FA3B1'], ['Proportionnalité', 12, 24, '#F07B2B'], ['Algèbre', 6, 19, '#A142D9'],
    ['Espace et géométrie', 31, 54, '#E5484D'], ['Fonctions', 1, 7, '#D6409F'], ['Statistiques', 9, 17, '#6FA319'],
    ['Probabilités', 4, 12, '#A0673A'], ['Grandeurs et mesures', 25, 37, '#C99A06']
  ];
  var REPOS = function (j, n, nom) { return J(j, n, 'repos', null, nom + ' : repos.'); };
  var SEMAINE2 = { titre: 'Semaine prochaine', jours: [
    J('lun.', '16', 'avenir', '20 min', 'Lundi 16 : séance prévue, 20 min environ.'), REPOS('mar.', '17', 'Mardi 17'),
    J('mer.', '18', 'avenir', '20 min', 'Mercredi 18 : séance prévue, 20 min environ.'), REPOS('jeu.', '19', 'Jeudi 19'),
    REPOS('ven.', '20', 'Vendredi 20'), J('sam.', '21', 'avenir', '20 min', 'Samedi 21 : séance prévue, 20 min environ.'), REPOS('dim.', '22', 'Dimanche 22')
  ] };
  var PROF_SUIVI = function (objectif) {
    return { type: 'suivi', nom: 'M. Martin', init: 'MM', depuis: 'Te suit depuis le 20 octobre', objectif: objectif,
      devoir: { texte: 'Simplifier une fraction', pour: 'pour jeudi 12' },
      message: { quand: 'samedi 7', texte: 'Bravo pour ton test. Mardi, on reprend les fractions égales ensemble.' } };
  };
  var COURS_RESERVE = { jour: 'MAR.', num: '10', titre: 'Mardi 10, 17 h', sous: 'Fractions avec M. Martin, 1 h 30' };
  var CHEMIN_DEBLOQUER = { titre: 'Mon chemin', marches: [
    { nom: 'Développer une expression', etat: 'cible', pourquoi: 'Ce que demande ta classe.' },
    { nom: 'Distributivité', etat: 'faire', pourquoi: 'Pour développer une expression, il faut d’abord celle-ci.' },
    { nom: 'Priorités de calcul', etat: 'racine', pourquoi: 'Pour la distributivité, il faut d’abord celle-ci.' }
  ] };
  var REV_DEBLOQUER = { mode: 'debloquer', etiquette: 'À débloquer', titre: 'Priorités de calcul', sous: 'Tu en as besoin pour : développer une expression.',
    etapes: ['cours', 'faire', 'faire'], etapesTexte: 'Étape 1 sur 3 avant ce que demande ta classe', autre: 'Puis 2 autres', go: 'Go', goPlein: true, ajout: true };

  var DATA = {
    controle: {
      libelle: 'Contrôle vendredi',
      semaineTxt: '0 sur 3 cette semaine',
      tel: [
        J('mer.', '4', 'fait', null, 'Mercredi 4 : 18 min, 6 exercices.'),
        J('sam.', '7', 'fait', null, 'Samedi 7 : 14 min, le test de ton contrôle (15 questions).'),
        J('lun.', '9', 'auj', '20 min', 'Aujourd’hui : 2 rappels, la leçon Fractions égales, 3 défis, 6 exercices. 20 min environ.'),
        J('mer.', '11', 'avenir', '30 min', 'Mercredi 11 : contrôle blanc, 2 grands problèmes. 30 min environ.'),
        J('ven.', '13', 'controle', null, 'Vendredi 13 : ton contrôle de Fractions.')
      ],
      semaines: [{ titre: 'Cette semaine', jours: [
        J('lun.', '9', 'auj', '20 min', 'Aujourd’hui : 2 rappels, la leçon Fractions égales, 3 défis, 6 exercices. 20 min environ.'),
        J('mar.', '10', 'repos', null, 'Mardi 10 : repos.', { cours: '17 h', txt: 'Ton cours avec M. Martin à 17 h.' }),
        J('mer.', '11', 'avenir', '30 min', 'Mercredi 11 : contrôle blanc, 2 grands problèmes. 30 min environ.'),
        J('jeu.', '12', 'repos', null, 'Jeudi 12 : repos.', { devoir: true, txt: 'Le devoir de M. Martin est pour ce jour.' }),
        J('ven.', '13', 'controle', null, 'Vendredi 13 : ton contrôle de Fractions.'),
        J('sam.', '14', 'avenir', '20 min', 'Samedi 14 : retour à ce qui reste à débloquer. 20 min environ.'),
        REPOS('dim.', '15', 'Dimanche 15')
      ] }, SEMAINE2],
      rev: { mode: 'controle', etiquette: 'Mon contrôle', titre: 'Fractions, vendredi 13', sous: 'Dans 4 jours. 2 notions à débloquer avant.',
        etapes: ['pret', 'cours', 'faire'], etapesTexte: '1 chapitre prêt sur 3', go: 'Go', goPlein: true },
      seance: { duree: '20 min environ', items: [
        { court: 'Rappel', quoi: 'Un rappel', sur: 'Priorités de calcul' },
        { court: 'Rappel', quoi: 'Un rappel', sur: 'Nombres relatifs : addition' },
        { court: 'Leçon', quoi: 'La leçon', sur: 'Fractions égales' },
        { court: 'Défis', quoi: 'Les cartes défi', sur: 'Fractions égales, 3 cartes' },
        { court: 'Exercices', quoi: 'Les exercices', sur: 'Fractions égales, 6 exercices' }
      ] },
      semaine7: { cette: { jours: 2, exos: 27, justes: 21, acquises: 1, defis: 9 }, avant: { jours: 3, exos: 35, justes: 24, acquises: 2, defis: 6 },
        niveaux: [['Fractions égales', 2], ['Simplifier une fraction', 3], ['Priorités de calcul', 4], ['Comparer des fractions', 1]] },
      cours: { reserve: COURS_RESERVE, libres: [
        { quand: 'Jeu. 12, 18 h', quoi: 'Fractions, Mme Diallo', places: '1 place' },
        { quand: 'Mar. 17, 17 h', quoi: 'Fractions, M. Martin', places: '2 places' },
        { quand: 'Sam. 21, 10 h', quoi: 'Calcul, Mme Diallo', places: '3 places' }
      ] },
      prof: PROF_SUIVI({ texte: 'Être prête pour le contrôle de Fractions', echeance: 'jusqu’au 13 novembre' }),
      chemin: { titre: 'Le chemin de mon contrôle', marches: [
        { nom: 'Ton contrôle : Fractions', etat: 'cible', pourquoi: 'Le vendredi 13.' },
        { nom: 'Comparer des fractions', etat: 'faire', pourquoi: 'Demandée par ton contrôle.' },
        { nom: 'Simplifier une fraction', etat: 'faire', pourquoi: 'Demandée par ton contrôle.' },
        { nom: 'Fractions égales', etat: 'cours', pourquoi: 'Acquise : une révision suffit.' }
      ] }
    },
    sans: {
      libelle: 'Sans contrôle',
      semaineTxt: '0 sur 3 cette semaine',
      tel: [
        J('mer.', '4', 'fait', null, 'Mercredi 4 : 18 min, la leçon Priorités de calcul, 6 exercices.'),
        J('sam.', '7', 'fait', null, 'Samedi 7 : 20 min, 3 rappels, 6 exercices.'),
        J('lun.', '9', 'auj', '20 min', 'Aujourd’hui : 2 rappels, 3 défis, 6 exercices sur les priorités de calcul. 20 min environ.'),
        J('mer.', '11', 'avenir', '20 min', 'Mercredi 11 : séance prévue, 20 min environ.'),
        J('sam.', '14', 'avenir', '15 min', 'Samedi 14 : séance prévue, 15 min environ.')
      ],
      semaines: [{ titre: 'Cette semaine', jours: [
        J('lun.', '9', 'auj', '20 min', 'Aujourd’hui : 2 rappels, 3 défis, 6 exercices sur les priorités de calcul. 20 min environ.'),
        J('mar.', '10', 'repos', null, 'Mardi 10 : repos.', { cours: '17 h', txt: 'Ton cours avec M. Martin à 17 h.' }),
        J('mer.', '11', 'avenir', '20 min', 'Mercredi 11 : séance prévue, 20 min environ.'),
        J('jeu.', '12', 'repos', null, 'Jeudi 12 : repos.', { devoir: true, txt: 'Le devoir de M. Martin est pour ce jour.' }),
        REPOS('ven.', '13', 'Vendredi 13'),
        J('sam.', '14', 'avenir', '15 min', 'Samedi 14 : séance prévue, 15 min environ.'),
        REPOS('dim.', '15', 'Dimanche 15')
      ] }, SEMAINE2],
      rev: REV_DEBLOQUER,
      seance: { duree: '20 min environ', items: [
        { court: 'Rappel', quoi: 'Un rappel', sur: 'Fractions égales' },
        { court: 'Rappel', quoi: 'Un rappel', sur: 'Nombres relatifs : addition' },
        { court: 'Défis', quoi: 'Les cartes défi', sur: 'Priorités de calcul, 3 cartes' },
        { court: 'Exercices', quoi: 'Les exercices', sur: 'Priorités de calcul, 6 exercices' }
      ] },
      semaine7: { cette: { jours: 2, exos: 24, justes: 17, acquises: 1, defis: 7 }, avant: { jours: 3, exos: 31, justes: 22, acquises: 0, defis: 5 },
        niveaux: [['Priorités de calcul', 1], ['Nombres relatifs : addition', 3], ['Fractions égales', 4], ['Distributivité', 0]] },
      cours: { reserve: COURS_RESERVE, libres: [
        { quand: 'Mer. 11, 17 h', quoi: 'Calcul, Mme Diallo', places: '2 places' },
        { quand: 'Sam. 14, 10 h', quoi: 'Calcul, M. Martin', places: '1 place' },
        { quand: 'Mar. 17, 17 h', quoi: 'Algèbre, M. Martin', places: '3 places' }
      ] },
      prof: PROF_SUIVI({ texte: 'Les priorités de calcul sans erreur', echeance: 'jusqu’au 30 novembre' }),
      chemin: CHEMIN_DEBLOQUER
    },
    fait: {
      libelle: 'Séance faite',
      semaineTxt: '1 sur 3 cette semaine',
      tel: [
        J('mer.', '4', 'fait', null, 'Mercredi 4 : 18 min, la leçon Priorités de calcul, 6 exercices.'),
        J('sam.', '7', 'fait', null, 'Samedi 7 : 20 min, 3 rappels, 6 exercices.'),
        J('lun.', '9', 'aujfait', null, 'Aujourd’hui : 19 min, 2 rappels, 3 défis, 6 exercices.'),
        J('mer.', '11', 'avenir', '20 min', 'Mercredi 11 : séance prévue, 20 min environ.'),
        J('sam.', '14', 'avenir', '20 min', 'Samedi 14 : séance prévue, 20 min environ.')
      ],
      semaines: [{ titre: 'Cette semaine', jours: [
        J('lun.', '9', 'aujfait', null, 'Aujourd’hui : 19 min, 2 rappels, 3 défis, 6 exercices.'),
        J('mar.', '10', 'repos', null, 'Mardi 10 : repos.', { cours: '17 h', txt: 'Ton cours avec M. Martin à 17 h.' }),
        J('mer.', '11', 'avenir', '20 min', 'Mercredi 11 : séance prévue, 20 min environ.'),
        J('jeu.', '12', 'repos', null, 'Jeudi 12 : repos.', { devoir: true, txt: 'Le devoir de M. Martin est pour ce jour.' }),
        REPOS('ven.', '13', 'Vendredi 13'),
        J('sam.', '14', 'avenir', '20 min', 'Samedi 14 : séance prévue, 20 min environ.'),
        REPOS('dim.', '15', 'Dimanche 15')
      ] }, SEMAINE2],
      rev: { mode: 'fait', etiquette: 'Séance faite', titre: 'C’est fait pour aujourd’hui', sous: 'Prochaine séance mercredi 11, 20 min environ.', go: 'Continuer quand même', goPlein: false },
      seance: { duree: 'Faite en 19 min', toutFait: true, items: [
        { court: 'Rappel', quoi: 'Un rappel', sur: 'Fractions égales', fait: true },
        { court: 'Rappel', quoi: 'Un rappel', sur: 'Nombres relatifs : addition', fait: true },
        { court: 'Défis', quoi: 'Les cartes défi', sur: 'Priorités de calcul, 3 cartes', fait: true },
        { court: 'Exercices', quoi: 'Les exercices', sur: 'Priorités de calcul, 6 exercices', fait: true }
      ] },
      semaine7: { cette: { jours: 3, exos: 30, justes: 23, acquises: 1, defis: 10 }, avant: { jours: 3, exos: 31, justes: 22, acquises: 0, defis: 5 },
        niveaux: [['Priorités de calcul', 2], ['Nombres relatifs : addition', 3], ['Fractions égales', 4], ['Distributivité', 0]] },
      cours: 'sans',
      prof: PROF_SUIVI({ texte: 'Les priorités de calcul sans erreur', echeance: 'jusqu’au 30 novembre' }),
      chemin: CHEMIN_DEBLOQUER
    },
    nouveau: {
      libelle: 'Premier jour',
      semaineTxt: 'Ta première flamme t’attend',
      tel: [
        J('lun.', '9', 'auj', '15 min', 'Aujourd’hui : la leçon Priorités de calcul, 3 défis, 6 exercices. 15 min environ.'),
        J('mer.', '11', 'avenir', '15 min', 'Mercredi 11 : séance prévue, 15 min environ.'),
        J('sam.', '14', 'avenir', '15 min', 'Samedi 14 : séance prévue, 15 min environ.')
      ],
      semaines: [{ titre: 'Cette semaine', jours: [
        J('lun.', '9', 'auj', '15 min', 'Aujourd’hui : la leçon Priorités de calcul, 3 défis, 6 exercices. 15 min environ.'),
        REPOS('mar.', '10', 'Mardi 10'),
        J('mer.', '11', 'avenir', '15 min', 'Mercredi 11 : séance prévue, 15 min environ.'),
        REPOS('jeu.', '12', 'Jeudi 12'), REPOS('ven.', '13', 'Vendredi 13'),
        J('sam.', '14', 'avenir', '15 min', 'Samedi 14 : séance prévue, 15 min environ.'),
        REPOS('dim.', '15', 'Dimanche 15')
      ] }, SEMAINE2],
      rev: REV_DEBLOQUER,
      seance: { duree: '15 min environ', items: [
        { court: 'Leçon', quoi: 'La leçon', sur: 'Priorités de calcul' },
        { court: 'Défis', quoi: 'Les cartes défi', sur: 'Priorités de calcul, 3 cartes' },
        { court: 'Exercices', quoi: 'Les exercices', sur: 'Priorités de calcul, 6 exercices' }
      ] },
      semaine7: null,
      cours: { reserve: null, libres: [
        { quand: 'Mer. 11, 17 h', quoi: 'Calcul, Mme Diallo', places: '2 places' },
        { quand: 'Sam. 14, 10 h', quoi: 'Calcul, M. Martin', places: '1 place' },
        { quand: 'Mar. 17, 17 h', quoi: 'Algèbre, M. Martin', places: '3 places' }
      ] },
      prof: { type: 'proposition', nom: 'Mme Diallo', init: 'AD', sous: 'Professeure de maths au collège, sur Racine.' },
      chemin: CHEMIN_DEBLOQUER,
      domainesBas: true
    }
  };
  DATA.fait.cours = DATA.sans.cours;
  var ORDRE_ETATS = ['controle', 'sans', 'fait', 'nouveau'];
  function D() { return DATA[S.etat] || DATA.controle; }

  // Ou mene chaque bouton dans l'application (la maquette l'affiche).
  var ARRIVEES = {
    go: ['Go : la séance commence', '/go', 'Les étapes s’enchaînent dans l’ordre : rappels, leçon, cartes défi, exercices. « Continuer (2 sur 5) » en bas de chaque écran.'],
    continuer: ['La séance continue', '/go', 'La journée est finie : Go propose quand même un jeu d’exercices, sans rien changer au planning.'],
    comprendre: ['Comprendre ma révision', '/comprendre', 'Le chemin de la racine jusqu’au contrôle (ou à ce que demande ta classe), étape par étape, avec le « pourquoi » de chacune.'],
    ajoutControle: ['Un contrôle bientôt ?', '/parcours?onglet=controle&nouveau=1', 'Le formulaire du contrôle : la date et les chapitres.'],
    cours: ['Calendrier des cours', '/cours', 'Tous les professeurs et leurs créneaux des prochaines semaines, avec leurs filtres. Rien n’est encaissé pendant la bêta.'],
    coursReserve: ['Ton cours de mardi 10, 17 h', '/cours', 'Le cours réservé : le professeur, la notion préparée, et le bouton « Rejoindre » qui s’ouvre 30 minutes avant.'],
    creneau: ['Réserver ce créneau', '/cours', 'Le calendrier s’ouvre sur ce jour, le créneau choisi : on le réserve en un geste.'],
    profs: ['Ajouter un prof tuteur', '/profs', 'L’annuaire des professeurs : demander un suivi.'],
    profil: ['Mes progrès', '/profil', 'Séances tenues, réussite par type, Mon mois, contrôles passés : toutes les statistiques sont dans Profil.'],
    competence: ['La fiche de la compétence', '/graphe/:domaine', 'Le graphe du domaine, la compétence ouverte : son niveau sur 5, son chemin, sa leçon, ses exercices.'],
    suivi: ['Mon suivi avec M. Martin', '/suivi/:id', 'Le fil de messages, le devoir et l’objectif fixé par le professeur.'],
    devoir: ['Le devoir de M. Martin', '/exercice/:competence', 'Les exercices de la compétence donnée en devoir. Go les fait aussi, dans la séance.'],
    mesProfs: ['La proposition de Mme Diallo', '/mes-profs', 'Accepter ou refuser son suivi. Avant 15 ans, ton parent est prévenu.'],
    graphe: ['Graphe', '/graphe', 'Le graphe par domaine, ouvert sur la priorité du jour.'],
    cartable: ['Cartable', '/cartable', 'La bibliothèque : leçons, exercices, défis, grands problèmes.'],
    calendrierOnglet: ['Calendrier', '/cours', 'L’onglet des cours avec un professeur (ordinateur, collège).'],
    profilOnglet: ['Mon profil', '/profil', 'Mes progrès et mes réglages.']
  };

  // --- Bandeaux existants -----------------------------------------------------
  function selDefaut(liste) {
    for (var i = 0; i < liste.length; i++) if (liste[i].type === 'auj' || liste[i].type === 'aujfait') return i;
    for (i = 0; i < liste.length; i++) if (liste[i].type === 'avenir') return i;
    return 0;
  }
  function contenuJour(c, grand) {
    var auj = c.type === 'auj' || c.type === 'aujfait';
    var x = '';
    if (c.type === 'fait' || c.type === 'aujfait') x = I.flamme(14);
    else if (c.type === 'manque') x = '<span class="x">raté</span>';
    else if ((c.type === 'avenir' || c.type === 'auj') && c.min) x = '<span class="x">' + c.min + '</span>';
    else if (c.type === 'controle') x = '<span class="x">' + (grand ? 'Contrôle' : '◎') + '</span>';
    else if (c.type === 'repos') x = '<span class="x" style="font-weight:500">repos</span>';
    return '<span class="j">' + (auj && !grand ? 'auj.' : c.jour) + '</span><span class="n">' + c.num + '</span>' + x;
  }
  function planningTel(d) {
    var sel = S.jour === null || S.jour >= d.tel.length ? selDefaut(d.tel) : S.jour;
    return '<section class="carte bloc" aria-label="Mon planning"><div class="tete"><h2>Mon planning</h2><span class="pastille-flamme">' + I.flamme(13) + d.semaineTxt + '</span></div>' +
      '<div class="jours">' + d.tel.map(function (c, i) {
        return '<button type="button" class="jour k-' + c.type + (i === sel ? ' sel' : '') + '" data-act="jour:' + i + '" aria-pressed="' + (i === sel) + '" aria-label="' + c.detail + '">' + contenuJour(c) + '</button>';
      }).join('') + '</div><p class="detail" aria-live="polite">' + d.tel[sel].detail + '</p></section>';
  }
  function planningOrd(d, unifie) {
    var tous = [];
    d.semaines.forEach(function (s) { s.jours.forEach(function (j) { tous.push(j); }); });
    var cle = S.jourOrd === null ? selDefaut(tous) : S.jourOrd;
    var choisi = tous[cle] || tous[0];
    var k = 0;
    var detail = choisi.detail + (unifie && choisi.extra ? ' ' + choisi.extra.txt : '');
    return '<section class="carte bloc' + (unifie ? ' unifie' : '') + '" aria-label="Mon planning"><div class="tete"><h2>' + (unifie ? 'Mon planning, mes cours et mes devoirs' : 'Mon planning') + '</h2><span class="pastille-flamme">' + I.flamme(13) + d.semaineTxt + '</span></div>' +
      d.semaines.map(function (s) {
        return '<div class="semaine-ord"><span class="petit-titre">' + s.titre + '</span><div class="grille7">' + s.jours.map(function (j) {
          var i = k++;
          var marques = '';
          if (unifie && j.extra) marques = '<span class="marques">' + (j.extra.cours ? '<span class="marque-cours">Cours ' + j.extra.cours + '</span>' : '') + (j.extra.devoir ? '<span class="marque-devoir">Devoir</span>' : '') + '</span>';
          return '<button type="button" class="jour k-' + j.type + (i === cle ? ' sel' : '') + '" data-act="jourOrd:' + i + '" aria-pressed="' + (i === cle) + '" aria-label="' + j.detail + '">' + contenuJour(j, true) + marques + '</button>';
        }).join('') + '</div></div>';
      }).join('') +
      '<p class="detail" aria-live="polite">' + detail + '</p>' +
      (unifie ? '<div class="legende"><span><i style="background:var(--accent-50);border:1px solid var(--accent-200)"></i>aujourd’hui</span><span><i style="background:var(--flamme-50)"></i>séance faite</span><span><i style="background:var(--hero)"></i>contrôle</span><span><i style="background:var(--ink-soft)"></i>cours réservé</span><span><i style="background:var(--accent-100)"></i>devoir à rendre</span></div>' : '') +
      '</section>';
  }
  function revision(d, grand) {
    var r = d.rev;
    var go = r.mode === 'fait' ? 'continuer' : 'go';
    return '<section class="carte bloc revision m-' + r.mode + (grand ? ' grand' : '') + '" aria-label="Ma révision">' +
      '<div class="tete"><span class="etiquette">' + r.etiquette + '</span>' + (r.autre ? '<span class="meta">' + r.autre + '</span>' : '') + '</div>' +
      '<h2 class="titre">' + r.titre + '</h2><p class="sous">' + r.sous + '</p>' +
      (r.etapes ? '<div style="display:flex;flex-direction:column;gap:5px' + (grand ? ';max-width:420px' : '') + '"><span class="etapes-txt">' + r.etapesTexte + '</span><div class="barres" aria-hidden="true">' + r.etapes.map(function (e) { return '<span class="' + e + '"></span>'; }).join('') + '</div></div>' : '') +
      '<div class="duo"><button type="button" class="btn-doux" data-go="comprendre">Comprendre ma révision</button>' +
      '<button type="button" class="btn-plein' + (r.goPlein ? '' : ' btn-contour') + '" style="font-size:' + (r.go.length > 4 ? '14px' : '18px') + '" data-go="' + go + '">' + r.go + '</button></div>' +
      (r.ajout ? '<button type="button" class="ajout" data-go="ajoutControle"><span>Un contrôle bientôt ? Ajoute-le</span>' + I.chevron(16) + '</button>' : '') +
      '</section>';
  }
  function reserverLigne(d) {
    var sous = d.cours && d.cours.reserve ? 'Prochain cours : mardi 10, 17 h' : 'Créneaux des prochaines semaines, ajouter un prof';
    return '<button type="button" class="carte ligne-cours" data-go="cours"><span style="color:var(--accent)">' + I.calendrier(22) + '</span><span class="txt"><b>Réserver un cours</b><small>' + sous + '</small></span><span style="color:var(--ink-muted)">' + I.chevron(16) + '</span></button>';
  }
  var STYLE_MARCHE = {
    racine: ['background:var(--flamme)', 'background:var(--flamme-50);color:var(--ink)', 'ta racine'],
    cours: ['background:var(--progress)', 'background:var(--progress-50);color:var(--progress-700)', 'en cours'],
    faire: ['background:var(--surface);border:3px solid var(--locked)', 'background:var(--muted);color:var(--ink-soft)', 'à faire'],
    acquis: ['background:var(--mastered)', 'background:var(--mastered-50);color:var(--mastered-700)', 'acquis'],
    cible: ['background:var(--accent)', 'background:var(--accent);color:#fff', 'le but']
  };
  function chemin(d) {
    var c = d.chemin;
    return '<section class="carte bloc" aria-label="' + c.titre + '"><div class="tete"><h2>' + c.titre + '</h2></div><ol class="chemin">' + c.marches.map(function (m, i) {
      var s = STYLE_MARCHE[m.etat];
      return '<li><div class="rail"><span class="pt" style="' + s[0] + '"></span>' + (i < c.marches.length - 1 ? '<span class="trait"></span>' : '') + '</div><div class="corps"><span><b>' + m.nom + '</b><span class="pe" style="' + s[1] + '">' + s[2] + '</span></span><small>' + m.pourquoi + '</small></div></li>';
    }).join('') + '</ol><button type="button" class="btn-doux" data-go="comprendre">Voir le chemin en grand</button></section>';
  }
  function domaines(d) {
    var tot = 0, acq = 0;
    var lignes = DOMAINES.map(function (x) {
      var m = d.domainesBas ? Math.round(x[1] * 0.55) : x[1];
      tot += x[2]; acq += m;
      return '<li class="dom"><span class="nom">' + x[0] + '</span><span class="barre"><span style="width:' + Math.round(m / x[2] * 100) + '%;background:' + x[3] + '"></span></span><span class="ct">' + m + ' / ' + x[2] + '</span></li>';
    }).join('');
    return '<section class="carte bloc" aria-label="Mes domaines"><div class="tete"><h2>Mes domaines jusqu’à la 4<sup>e</sup></h2><span class="meta">' + acq + ' sur ' + tot + '</span></div><ul style="display:flex;flex-direction:column;gap:7px">' + lignes + '</ul><button type="button" class="mini" style="margin:0;align-self:flex-start" data-go="graphe">Voir le graphe ' + I.chevron(14) + '</button></section>';
  }

  // --- Nouveaux bandeaux --------------------------------------------------------
  function infosSeance(d) {
    var s = d.seance, n = s.items.length, faites = 0, prochaine = -1;
    s.items.forEach(function (it, i) { if (it.fait) faites++; else if (prochaine < 0) prochaine = i; });
    return { s: s, n: n, faites: faites, prochaine: prochaine };
  }
  function seanceTel(d, large) {
    var x = infosSeance(d);
    var sel = S.etape === null || S.etape >= x.n ? (x.prochaine < 0 ? x.n - 1 : x.prochaine) : S.etape;
    var it = x.s.items[sel];
    var detail = it.quoi + ', ' + it.sur.charAt(0).toLowerCase() + it.sur.slice(1) + (it.fait ? ' : fait.' : sel === x.prochaine ? ' : c’est la prochaine étape.' : ' : ensuite.');
    var meta = x.s.toutFait ? x.s.duree : (x.faites > 0 ? x.faites + ' sur ' + x.n + ', ' : x.n + ' étapes, ') + x.s.duree;
    return '<section class="carte bloc" aria-label="Ma séance d’aujourd’hui"><div class="tete"><h2>Ma séance d’aujourd’hui</h2><span class="meta">' + meta + '</span></div>' +
      '<div class="pas-rangee">' + x.s.items.map(function (p, i) {
        var cls = p.fait ? ' fait' : i === x.prochaine ? ' suivant' : '';
        return '<button type="button" class="pas' + cls + (i === sel ? ' sel' : '') + '" data-act="etape:' + i + '" aria-pressed="' + (i === sel) + '" aria-label="' + p.quoi + ', ' + p.sur + '"><span class="rond">' + (p.fait ? I.check(13) : i + 1) + '</span><span class="lib">' + (large ? p.quoi : p.court) + '</span></button>';
      }).join('') + '</div><p class="detail" aria-live="polite">' + detail + '</p></section>';
  }
  function seanceListe(d) {
    var x = infosSeance(d);
    var meta = x.s.toutFait ? x.s.duree : x.s.duree;
    return '<section class="carte bloc" aria-label="Ma séance d’aujourd’hui"><div class="tete"><h2>Ma séance d’aujourd’hui</h2><span class="meta">' + meta + '</span></div>' +
      '<div class="jauge" aria-hidden="true">' + x.s.items.map(function (p) { return '<span class="' + (p.fait ? 'f' : '') + '"></span>'; }).join('') + '</div>' +
      '<ol class="liste-etapes">' + x.s.items.map(function (p, i) {
        var cls = p.fait ? 'fait' : i === x.prochaine ? 'suivant' : '';
        return '<li class="' + cls + '"><span class="rond">' + (p.fait ? I.check(13) : i + 1) + '</span><span class="txt"><b>' + p.quoi + '</b><small>' + p.sur + '</small></span>' + (i === x.prochaine ? '<span class="maintenant">' + (x.faites ? 'la suite' : 'pour commencer') + '</span>' : '') + '</li>';
      }).join('') + '</ol>' +
      '<p class="note-bas">' + (x.s.toutFait ? 'Tout est fait pour aujourd’hui. Ce que tu as appris revient de plus en plus espacé : c’est ce qui le fait tenir.' : 'Go enchaîne ces étapes dans cet ordre. Trois rappels au plus par séance : les autres attendent, sans rien perdre.') + '</p></section>';
  }
  function pts(n) {
    var h = '';
    for (var i = 1; i <= 5; i++) h += '<i class="' + (i <= n ? 'on' : '') + '"></i>';
    return '<span class="pts' + (n >= 4 ? ' acq' : '') + '" aria-hidden="true">' + h + '</span>';
  }
  function semaineBloc(d, ord) {
    var w = d.semaine7;
    if (!w) return '';
    var c = S.avant ? w.avant : w.cette;
    var titre = S.avant ? 'Les 7 jours d’avant' : 'Mes 7 derniers jours';
    var bascule = '<button type="button" class="mini" data-act="avant">' + (S.avant ? 'Ces 7 jours-ci' : 'Les 7 jours d’avant') + '</button>';
    var lien = '<button type="button" class="mini" data-go="profil">Mes progrès ' + I.chevron(14) + '</button>';
    var chiffres = ord
      ? '<div class="chiffres quatre"><div><b>' + c.jours + '</b><span>jours de travail</span></div><div><b>' + c.exos + '</b><span>exercices, dont ' + c.justes + ' justes</span></div><div><b>' + c.acquises + '</b><span>' + (c.acquises > 1 ? 'compétences acquises ou confirmées' : 'compétence acquise ou confirmée') + '</span></div><div><b>' + c.defis + '</b><span>cartes défi revues</span></div></div>'
      : '<div class="chiffres"><div><b>' + c.jours + '</b><span>jours de travail</span></div><div><b>' + c.exos + '</b><span>exercices, ' + c.justes + ' justes</span></div><div><b>' + c.acquises + '</b><span>' + (c.acquises > 1 ? 'acquises' : 'acquise') + ' ou confirmée' + (c.acquises > 1 ? 's' : '') + '</span></div></div>';
    var niv = w.niveaux.slice(0, ord ? 4 : 2).map(function (n) {
      var inner = '<span class="nom">' + n[0] + '</span>' + pts(n[1]) + '<span class="sur5">' + n[1] + ' sur 5</span>';
      return ord ? '<button type="button" class="niv" data-go="competence" aria-label="' + n[0] + ', niveau ' + n[1] + ' sur 5">' + inner + '</button>' : '<div class="niv">' + inner + '</div>';
    }).join('');
    return '<section class="carte bloc" aria-label="' + titre + '"><div class="tete"><h2>' + titre + '</h2>' + (ord ? '<span class="liens">' + bascule + lien + '</span>' : lien) + '</div>' + chiffres +
      '<div class="niveaux"><span class="petit-titre">Tes niveaux aujourd’hui, sur ce que tu as travaillé</span>' + niv + '</div>' +
      '</section>';
  }
  function coursBloc(d, ord, trois) {
    var c = d.cours;
    var nb = ord ? 3 : (c.reserve ? 1 : 2);
    var reserve = c.reserve ? '<button type="button" class="reserve" data-go="coursReserve"><span class="date-bloc"><small>' + c.reserve.jour + '</small><b>' + c.reserve.num + '</b></span><span class="txt"><b>' + c.reserve.titre + '</b><small>' + c.reserve.sous + '</small></span><span style="color:var(--ink-muted)">' + I.chevron(16) + '</span></button>' : '';
    var libres = '<span class="petit-titre">Places libres dans tes domaines à travailler</span><div class="creneaux' + (trois ? ' trois' : '') + '">' + c.libres.slice(0, nb).map(function (l) {
      return '<button type="button" class="creneau" data-go="creneau"><span class="txt"><b>' + l.quand + '</b><small>' + l.quoi + '</small></span><span class="places">' + l.places + '</span></button>';
    }).join('') + '</div>';
    var pied = ord
      ? '<div class="liens"><button type="button" class="mini" data-go="cours">Tout le calendrier ' + I.chevron(14) + '</button><button type="button" class="mini" data-go="profs">Ajouter un prof tuteur ' + I.chevron(14) + '</button></div><p class="note-bas">Rien n’est encaissé pendant la bêta.</p>'
      : '<p class="note-bas">Rien n’est encaissé pendant la bêta.</p>';
    return '<section class="carte bloc" aria-label="Mes cours"><div class="tete"><h2>Mes cours</h2><button type="button" class="mini" data-go="cours">Calendrier ' + I.chevron(14) + '</button></div>' +
      (c.reserve ? (ord ? '<span class="petit-titre">Réservé</span>' : '') + reserve : '') + libres + pied + '</section>';
  }
  function profBloc(d, ord) {
    var p = d.prof;
    if (!p) return '';
    if (p.type === 'proposition') {
      return '<section class="carte bloc" aria-label="Une proposition de suivi"><div class="prof-haut"><span class="avatar">' + p.init + '</span><span class="txt"><h2>' + p.nom + ' te propose de te suivre</h2><small>' + p.sous + '</small></span><button type="button" class="btn-ecrire" data-go="mesProfs">Voir</button></div></section>';
    }
    return '<section class="carte bloc" aria-label="Mon prof"><div class="prof-haut"><span class="avatar">' + p.init + '</span><span class="txt"><h2>' + p.nom + '</h2><small>' + p.depuis + '</small></span><button type="button" class="btn-ecrire" data-go="suivi">Écrire</button></div>' +
      '<div class="objectif"><span style="color:var(--accent)">' + I.cible(16) + '</span><span><b>Objectif</b> ' + p.objectif.echeance + ' : ' + p.objectif.texte + '.</span></div>' +
      '<button type="button" class="devoir" data-go="devoir"><span style="color:var(--accent-700)">' + I.crayon(16) + '</span><span class="txt">Devoir ' + p.devoir.pour + ' : <b>' + p.devoir.texte + '</b></span><span class="pill-afaire">à faire</span></button>' +
      '<button type="button" class="message-btn" data-act="msg" aria-expanded="' + S.msg + '"><span style="display:flex;align-items:center;gap:8px">' + I.bulle(16) + 'Dernier message, ' + p.message.quand + '</span><span style="transform:rotate(' + (S.msg ? 90 : 0) + 'deg);display:flex">' + I.chevron(16) + '</span></button>' +
      (S.msg ? '<p class="message">« ' + p.message.texte + ' »</p>' : '') + '</section>';
  }

  var BLOCS = {
    planning: planningTel, revision: function (d) { return revision(d, false); }, reserver: reserverLigne,
    seance: function (d) { return seanceTel(d, false); }, semaine: function (d) { return semaineBloc(d, false); },
    cours: function (d) { return coursBloc(d, false); }, prof: function (d) { return profBloc(d, false); },
    planningOrd: function (d) { return planningOrd(d, false); }, planningUnifie: function (d) { return planningOrd(d, true); },
    revisionGrand: function (d) { return revision(d, true); }, seanceListe: seanceListe, seanceLarge: function (d) { return seanceTel(d, true); },
    semaineOrd: function (d) { return semaineBloc(d, true); }, coursOrd: function (d) { return coursBloc(d, true, false); },
    coursOrdLarge: function (d) { return coursBloc(d, true, true); }, profOrd: function (d) { return profBloc(d, true); },
    chemin: chemin, domaines: domaines
  };
  var NOMS_BLOCS = { semaine: 'Ma semaine', semaineOrd: 'Ma semaine', prof: 'Mon prof', profOrd: 'Mon prof', cours: 'Mes cours' };
  var CACHES = {
    semaine: 'aucune séance ces 7 jours-ci ni les 7 d’avant : rien à compter, le bandeau ne s’affiche pas (pas de « 0 » qui décourage).',
    prof: 'aucun suivi ni proposition de professeur : le bandeau ne s’affiche pas.'
  };

  // --- Ecrans -------------------------------------------------------------------
  function feuille() {
    if (!S.arrivee) return '';
    var a = ARRIVEES[S.arrivee];
    return '<div class="voile" data-act="fermer"><div class="feuille" role="dialog" aria-modal="true" aria-label="' + a[0] + '" data-stop><span class="route">' + a[1] + '</span><h2>' + a[0] + '</h2><p>' + a[2] + '</p><p style="font-size:12.5px">Dans la maquette, ce bouton s’arrête ici ; dans l’application, il ouvre cet écran.</p><button type="button" class="btn-plein" data-act="fermer">Revenir à l’accueil</button></div></div>';
  }
  function ecranTel() {
    var d = D();
    var blocs = P.blocs.map(function (b) { return BLOCS[b](d); }).join('');
    var nav = [['Accueil', I.accueil(), ''], ['Graphe', I.graphe(), 'graphe'], ['Cartable', I.cartable(), 'cartable'], ['Profil', I.profil(), 'profilOnglet']];
    return '<div class="tel"><header class="tel-tete">' + logo(34) + '<span class="marque-txt">Racine</span></header><main class="tel-main"><h1 style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)">Accueil</h1>' + blocs + '</main>' +
      '<nav class="tel-nav" aria-label="Navigation">' + nav.map(function (n, i) { return '<button type="button" class="' + (i === 0 ? 'actif' : '') + '"' + (n[2] ? ' data-go="' + n[2] + '"' : ' aria-current="page"') + '>' + n[1] + n[0] + '</button>'; }).join('') + '</nav>' + feuille() + '</div>';
  }
  function ecranOrd() {
    var d = D();
    var onglets = [['Accueil', ''], ['Graphe', 'graphe'], ['Cartable', 'cartable'], ['Calendrier', 'calendrierOnglet'], ['Mon profil', 'profilOnglet']];
    var tete = '<header class="ord-tete"><div class="dedans" style="max-width:' + (P.largeurTete || 1360) + 'px"><span class="gauche">' + logo(36) + '<span class="marque-txt">Racine</span></span><nav class="ord-nav" aria-label="Navigation principale">' +
      onglets.map(function (o, i) { return '<button type="button" class="' + (i === 0 ? 'actif' : '') + '"' + (o[1] ? ' data-go="' + o[1] + '"' : ' aria-current="page"') + '>' + o[0] + '</button>'; }).join('') + '</nav></div></header>';
    var corps = P.rangees.map(function (r) {
      return '<div class="rangee"' + (r.style ? ' style="' + r.style + '"' : '') + '>' + r.colonnes.map(function (c) {
        return '<div class="colonne" style="' + c.style + '">' + c.blocs.map(function (b) { return BLOCS[b](d); }).join('') + '</div>';
      }).join('') + '</div>';
    }).join('');
    var bonjour = P.bonjour ? '<div class="bonjour"><h1>Bonjour Léa</h1><span>Lundi 9 novembre</span></div>' : '<h1 style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)">Accueil</h1>';
    return '<div class="ord">' + tete + '<main class="ord-main" style="max-width:' + P.largeur + 'px">' + bonjour + corps + '</main>' + feuille() + '</div>';
  }
  function panneau() {
    var d = D();
    var caches = [];
    P.blocs && P.blocs.forEach(function (b) { if (CACHES[b] && BLOCS[b](d) === '') caches.push('<b>' + NOMS_BLOCS[b] + '</b> : ' + CACHES[b]); });
    if (P.rangees) P.rangees.forEach(function (r) { r.colonnes.forEach(function (c) { c.blocs.forEach(function (b) { var k = b.replace('Ord', ''); if (CACHES[k] && BLOCS[b](d) === '') caches.push('<b>' + NOMS_BLOCS[b] + '</b> : ' + CACHES[k]); }); }); });
    return '<aside class="panneau' + (P.type === 'ord' ? ' tiroir' : '') + '" aria-label="À propos de cette maquette">' +
      '<a href="index.html">← Toutes les propositions</a><h1>' + P.titre + '</h1><p>' + P.resume + '</p>' +
      '<h3>État de l’élève</h3><div class="etats">' + ORDRE_ETATS.map(function (e) { return '<button type="button" class="' + (e === S.etat ? 'actif' : '') + '" data-act="etat:' + e + '" aria-pressed="' + (e === S.etat) + '">' + DATA[e].libelle + '</button>'; }).join('') + '</div>' +
      (caches.length ? '<p class="cache">Dans cet état, ' + caches.join(' ; ') + '</p>' : '') +
      '<h3>Données utilisées</h3><ul>' + P.donnees.map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ul>' +
      (P.nouveau ? '<h3>Ce qu’il faut coder</h3><ul>' + P.nouveau.map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ul>' : '') +
      '<p style="font-size:13px;color:var(--ink-subtle)">Chaque bouton ouvre une feuille qui dit où il mène dans l’application. Les jours du planning et les étapes de la séance se touchent.</p>' +
      '<div class="nav-props">' + (P.precedent ? '<a href="' + P.precedent[0] + '">← ' + P.precedent[1] + '</a>' : '<span></span>') + (P.suivant ? '<a href="' + P.suivant[0] + '">' + P.suivant[1] + ' →</a>' : '') + '</div></aside>';
  }
  function render() {
    var app = document.getElementById('app');
    if (P.type === 'tel') {
      app.innerHTML = '<div class="scene"><div class="cadre">' + ecranTel() + '</div>' + panneau() + '</div>';
    } else {
      app.innerHTML = ecranOrd() + '<button type="button" class="bouton-maquette" data-act="panneau" aria-expanded="' + S.panneau + '">' + (S.panneau ? 'Fermer' : 'À propos de cette maquette') + '</button>' + (S.panneau ? panneau() : '');
    }
  }

  document.addEventListener('click', function (e) {
    var el = e.target.closest('[data-act],[data-go]');
    if (!el) return;
    var stop = e.target.closest('[data-stop]');
    if (stop && !stop.contains(el)) return;
    if (el.dataset.go) { S.arrivee = el.dataset.go; render(); var b = document.querySelector('.feuille .btn-plein'); if (b) b.focus(); return; }
    var a = el.dataset.act.split(':');
    if (a[0] === 'fermer') S.arrivee = null;
    else if (a[0] === 'jour') S.jour = +a[1];
    else if (a[0] === 'jourOrd') S.jourOrd = +a[1];
    else if (a[0] === 'etape') S.etape = +a[1];
    else if (a[0] === 'avant') S.avant = !S.avant;
    else if (a[0] === 'msg') S.msg = !S.msg;
    else if (a[0] === 'panneau') S.panneau = !S.panneau;
    else if (a[0] === 'etat') { S.etat = a[1]; S.jour = null; S.jourOrd = null; S.etape = null; S.avant = false; }
    render();
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && S.arrivee) { S.arrivee = null; render(); } });
  render();
})();
