/* Options 2 et 5 : la leçon en fiche de cartes, une carte par idée.
   variante 'cartes'      : option 2, « Voir autrement » rangé à la fin.
   variante 'recto-verso' : option 5, « Voir autrement » dans chaque carte, et « Je vérifie » à la fin. */

function optionFiche(cadre, mode, variante) {
  const ordi = mode === 'ordi';
  const v5 = variante === 'recto-verso';
  const idees = toutesLesIdees();
  const nbAutres = Object.keys(AUTREMENT).length;
  const reponses = {};

  const carte = (i) => {
    const a = AUTREMENT[i.id];
    const tete = `<div class="tete">${etiquette(i.type)}${v5 && a && ordi ? `<button class="btn-texte bascule" data-act="retourner" data-id="${i.id}">Voir autrement</button>` : ''}</div>`;
    const recto = `<div class="recto">${tete}<h3>${rt(i.titre)}</h3>${corpsIdee(i)}</div>`;
    if (v5 && a && !ordi) {
      return `<article class="carte ${i.type} rv" id="c-${i.id}" data-carte="${i.id}">
        <div class="seg" role="tablist"><button role="tab" aria-selected="true" data-act="face" data-face="regle">La règle</button><button role="tab" aria-selected="false" data-act="face" data-face="autre">Autrement</button></div>
        <div class="face-regle">${recto}</div><div class="face-autre" hidden>${blocAutrement(i.id, { petit: true })}</div></article>`;
    }
    return `<article class="carte ${i.type}" id="c-${i.id}" data-carte="${i.id}">${recto}${v5 && a ? `<div class="verso" hidden>${blocAutrement(i.id)}</div>` : ''}</article>`;
  };

  const sommaire = `<div class="f-som-int">
      ${LECON.parties.map((p, k) => `<div class="f-partie ouvert">
        <button class="f-partie-tete" data-act="plier-partie"><span>${k + 1}. ${p.titre}</span><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="6 9 12 15 18 9"/></svg></button>
        <div class="f-items">${p.idees.map((i) => `<button class="f-item" data-aller="${i.id}"><i class="pt t-${i.type}"></i><span>${rt(i.titre)}</span>${v5 && AUTREMENT[i.id] ? '<b class="mini-autre" title="A une autre explication">autrement</b>' : ''}</button>`).join('')}</div></div>`).join('')}
      ${v5 ? `<button class="f-item f-item-fort" data-aller="verif"><i class="pt t-regle"></i><span>Je vérifie : 3 questions éclair</span></button>`
           : `<button class="f-item f-item-fort" data-aller="autrement"><i class="pt t-autrement"></i><span>Voir autrement (${nbAutres})</span></button>`}
      <button class="btn sec petit plein" data-act="carte-mentale" style="margin-top:12px">Voir la carte mentale</button>
    </div>`;

  const lecture = `<div class="f-col">
      <span class="ariane">Cartable › Fractions › Leçon</span>
      <h1 class="f-titre">${LECON.titre}</h1>
      <div class="f-puces"><span class="puce classe">${LECON.classe}</span><span class="puce domaine">${LECON.domaine}</span><span class="puce classe">${idees.length} idées · 6 min</span></div>
      ${LECON.parties.map((p, k) => `<h2 class="f-h2"><span>Partie ${k + 1}</span>${p.titre}</h2>${p.idees.map(carte).join('')}`).join('')}
      ${v5 ? `<h2 class="f-h2" id="c-verif"><span>Pour finir</span>Je vérifie</h2><div class="f-questions">${QUESTIONS.map((q, k) => questionHtml(q, null, k + 1, QUESTIONS.length)).join('')}</div>`
           : `<h2 class="f-h2" id="c-autrement"><span>Pour aller plus loin</span>Voir autrement</h2>
              <p class="f-note">D’autres façons d’expliquer les mêmes idées.</p>
              ${Object.keys(AUTREMENT).map((id) => `<div class="autre-bloc">${blocAutrement(id, { petit: !ordi, pour: true })}<button class="btn-texte" data-aller="${id}">Revoir l’idée dans la leçon</button></div>`).join('')}`}
      ${finLecon()}
    </div>`;

  if (ordi) {
    cadre.innerHTML = `<div class="app fiche ${v5 ? 'v5' : ''}">${enteteOrdi()}
      <div class="f-corps"><aside class="f-som defile"><p class="f-som-lib">Sommaire</p>${sommaire}</aside>
      <main class="f-lect defile">${lecture}</main></div></div>`;
  } else {
    cadre.innerHTML = `<div class="app fiche tel ${v5 ? 'v5' : ''}">${enteteTel(LECON.titre, `<button class="ic" data-act="sommaire" aria-label="Sommaire" title="Sommaire"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="8" y1="6" x2="20" y2="6"/><line x1="8" y1="12" x2="20" y2="12"/><line x1="8" y1="18" x2="20" y2="18"/><circle cx="4" cy="6" r="1"/><circle cx="4" cy="12" r="1"/><circle cx="4" cy="18" r="1"/></svg></button>`)}
      <div class="f-progres"><span></span></div>
      <main class="f-lect defile">${lecture}</main>
      <div class="f-voile" hidden data-act="fermer-sommaire"></div>
      <div class="f-feuille" hidden><div class="f-feuille-tete"><b>Sommaire</b><button class="ic" data-act="fermer-sommaire" aria-label="Fermer">✕</button></div><div class="defile" style="padding:0 16px 16px">${sommaire}</div></div></div>`;
  }

  const lect = cadre.querySelector('.f-lect');
  const aller = (id) => {
    const cible = cadre.querySelector(`#c-${id}`);
    if (!cible) return;
    fermerSommaire();
    lect.scrollTo({ top: cible.offsetTop - lect.offsetTop - 16, behavior: 'instant' });
    cible.classList.add('vue');
    setTimeout(() => cible.classList.remove('vue'), 1600);
  };
  const fermerSommaire = () => cadre.querySelectorAll('.f-voile, .f-feuille').forEach((e) => (e.hidden = true));

  // Idée en cours (sommaire surligné) et barre de progression au téléphone.
  lect.addEventListener('scroll', () => {
    const haut = lect.getBoundingClientRect().top + 80;
    let courant = null;
    cadre.querySelectorAll('[data-carte]').forEach((c) => { if (c.getBoundingClientRect().top < haut) courant = c.dataset.carte; });
    cadre.querySelectorAll('.f-item').forEach((b) => b.classList.toggle('actif', b.dataset.aller === courant));
    const barre = cadre.querySelector('.f-progres span');
    if (barre) barre.style.width = Math.min(100, (lect.scrollTop / (lect.scrollHeight - lect.clientHeight)) * 100) + '%';
  });

  cadre.addEventListener('click', (ev) => {
    const versIdee = ev.target.closest('[data-aller]');
    if (versIdee) { aller(versIdee.dataset.aller); return; }
    const el = ev.target.closest('[data-act]');
    if (!el) return;
    const act = el.dataset.act;
    if (actionCommune(act, el, cadre)) return;
    if (act === 'plier-partie') el.closest('.f-partie').classList.toggle('ouvert');
    if (act === 'sommaire') cadre.querySelectorAll('.f-voile, .f-feuille').forEach((e) => (e.hidden = false));
    if (act === 'fermer-sommaire') fermerSommaire();
    if (act === 'retourner') {
      const c = el.closest('.carte');
      const on = c.classList.toggle('deux');
      c.querySelector('.verso').hidden = !on;
      el.textContent = on ? 'Masquer l’autre explication' : 'Voir autrement';
    }
    if (act === 'face') {
      const c = el.closest('.carte');
      const autre = el.dataset.face === 'autre';
      c.querySelector('.face-regle').hidden = autre;
      c.querySelector('.face-autre').hidden = !autre;
      c.querySelectorAll('.seg button').forEach((b) => b.setAttribute('aria-selected', String(b === el)));
    }
    if (act === 'repondre') {
      const q = el.closest('.qe');
      const n = QUESTIONS.findIndex((x) => x.id === q.dataset.q);
      reponses[q.dataset.q] = +el.dataset.k;
      q.outerHTML = questionHtml(QUESTIONS[n], reponses[q.dataset.q], n + 1, QUESTIONS.length);
    }
    if (act === 'carte-mentale') {
      fermerSommaire();
      const o = document.createElement('div');
      o.className = 'f-carte-mentale';
      o.innerHTML = `<div class="f-cm-tete"><b>Carte mentale</b><span class="ariane">Touche un rond pour déplier</span><button class="ic" data-act="fermer-cm" aria-label="Fermer la carte mentale">✕</button></div><div class="f-cm-zone" style="--taille-carte:${ordi ? 18 : 16}px;--larg-noeud:${ordi ? 360 : 240}px">${arbreHtml(1)}</div>`;
      cadre.querySelector('.app').appendChild(o);
    }
    if (act === 'fermer-cm') el.closest('.f-carte-mentale').remove();
    if (act === 'plier') plier(el);
  });
}
