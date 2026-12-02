/** @type {import('tailwindcss').Config} */

/** Une couleur d'ambiance : canaux r g b de themes.css, opacite de Tailwind. */
const v = (nom) => `rgb(var(--c-${nom}) / <alpha-value>)`

// Direction artistique "Studio Clair" (cf. Brief_Design_MVP.md et maquettes
// Claude Design), declinee en cinq ambiances depuis le sprint C9.
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      // Toutes les couleurs viennent de src/styles/themes.css, une valeur par
      // ambiance (sprint C9) : jamais de #hex ici. Regle de fond inchangee :
      // la couleur porte un etat de maitrise, jamais une decoration ; toute
      // nouvelle couleur se justifie dans themes.css, dans les cinq ambiances.
      colors: {
        // Fonds et surfaces
        canvas: v('canvas'), // fond d'application
        surface: v('surface'), // cartes, panneaux
        muted: v('muted'), // fond secondaire, boutons neutres
        line: v('line'), // bordure de carte
        divider: v('divider'), // separateur interne, plus discret

        // Encre, et le texte pose sur un fond d'encre (pastille choisie)
        ink: {
          DEFAULT: v('ink'), // titres, texte fort
          soft: v('ink-soft'),
          muted: v('ink-muted'), // corps de texte
          subtle: v('ink-subtle'), // texte secondaire
          faint: v('ink-faint'), // meta, legendes (4,5 au moins depuis C9)
        },
        'on-ink': v('on-ink'),

        // Accent produit : le bleu du logo en Racine clair. `on-accent` est le
        // texte pose sur l'accent (blanc, ou fonce en Nuit).
        accent: {
          50: v('accent-50'),
          100: v('accent-100'),
          200: v('accent-200'),
          300: v('accent-300'),
          DEFAULT: v('accent'),
          600: v('accent-600'),
          700: v('accent-700'),
        },
        'on-accent': v('on-accent'),

        // Carte mise en avant (priorite du jour) : fond fonce dans chaque ambiance.
        hero: v('hero'),
        'on-hero': {
          DEFAULT: v('on-hero'),
          soft: v('on-hero-soft'),
        },
        'hero-btn': v('hero-btn'),
        'on-hero-btn': v('on-hero-btn'),
        deco: { 1: v('deco-1'), 2: v('deco-2') },

        // Serie de jours : la flamme, orange dans chaque ambiance (maquettes C9).
        flamme: { 50: v('flamme-50'), DEFAULT: v('flamme') },

        // Navigation (rail, en-tete et barre du bas), sur la surface comme
        // dans les maquettes ; des jetons a part pour pouvoir la colorer.
        nav: {
          DEFAULT: v('nav'),
          ink: v('nav-ink'),
          'ink-soft': v('nav-ink-soft'),
          line: v('nav-line'),
          active: v('nav-active'),
          'active-ink': v('nav-active-ink'),
        },

        // Couleurs du logo, decor seulement (jamais pour du texte).
        brand: {
          pi: v('brand-pi'),
          vert: v('brand-vert'),
          orange: v('brand-orange'),
          ciel: v('brand-ciel'),
          jaune: v('brand-jaune'),
        },

        // Etats de maitrise : le coeur du langage visuel
        mastered: {
          50: v('mastered-50'),
          200: v('mastered-200'),
          DEFAULT: v('mastered'),
          700: v('mastered-700'),
          900: v('mastered-900'),
        },
        progress: {
          50: v('progress-50'),
          200: v('progress-200'),
          DEFAULT: v('progress'),
          700: v('progress-700'),
          900: v('progress-900'),
        },
        locked: {
          50: v('locked-50'),
          200: v('locked-200'),
          DEFAULT: v('locked'),
        },
        wrong: {
          50: v('wrong-50'),
          100: v('wrong-100'),
          DEFAULT: v('wrong'),
          600: v('wrong-600'),
        },

        // Graphe v2 (sprint C7) : une couleur par domaine, l'orange des
        // racines, la terre et le ciel de l'arbre.
        domaine: Object.fromEntries(['A', 'B', 'C', 'D', 'E', 'F', 'G', 'J', 'K', 'L', 'P', 'Q'].map((d) => [d, v(`domaine-${d}`)])),
        racine: {
          50: v('racine-50'),
          DEFAULT: v('racine'),
        },
        // Graphe par domaine (sprint C17) : un prerequis pris dans un autre
        // domaine, pastille « +N » et liste « Voir en Calcul ».
        lien: {
          50: v('lien-50'),
          DEFAULT: v('lien'),
        },
        sol: {
          haut: v('sol-haut'),
          bas: v('sol-bas'),
        },
        ciel: v('ciel'),
      },
      fontFamily: {
        // Titres : serif douce ; UI et corps : Inter. Vif et colore passe a
        // des polices rondes (Fredoka, Nunito) : themes.css.
        display: ['var(--font-display)'],
        sans: ['var(--font-sans)'],
        mono: ['ui-monospace', 'Menlo', 'monospace'],
      },
      // Echelle de texte de l'interface (decision du 2 decembre 2026, audit
      // `_travail/design/socle_technique/rapport.md`) : quatre tailles, et deux
      // de titre. Plus de `text-[Npx]` dans un ecran refait : le test cliquet
      // (`src/lib/finition.test.ts`) interdit d'en ajouter. Chaque taille
      // porte son interligne, pour que deux textes de meme role s'alignent.
      fontSize: {
        petit: ['14px', '20px'], // meta, legendes, libelles de bouton compact
        corps: ['16px', '22px'], // texte courant, libelles de bouton
        titre: ['20px', '26px'], // titre de carte, de section
        grand: ['28px', '34px'], // titre d'ecran
        enorme: ['36px', '42px'], // chiffre mis en avant (score, serie)
      },
      // Trois hauteurs de bouton, pas une de plus (audit de l'accueil, §3.3).
      minHeight: {
        'btn-compact': '44px',
        'btn-standard': '48px',
        'btn-principal': '56px',
      },
      borderRadius: {
        card: 'var(--radius-card)',
        panel: 'var(--radius-panel)',
        btn: 'var(--radius-btn)',
      },
      boxShadow: {
        card: '0 1px 2px rgba(15,23,42,.04), 0 8px 24px rgba(15,23,42,.04)',
        panel: '0 1px 2px rgba(15,23,42,.04), 0 12px 32px rgba(15,23,42,.05)',
        focus: '0 0 0 4px rgb(var(--c-accent) / .14)',
        accent: '0 8px 22px rgb(var(--c-accent) / .16)',
      },
      keyframes: {
        'fade-up': {
          from: { opacity: '0', transform: 'translateY(6px)' },
          to: { opacity: '1', transform: 'none' },
        },
        'fade-in': {
          from: { opacity: '0' },
          to: { opacity: '1' },
        },
      },
      animation: {
        'fade-up': 'fade-up .28s ease-out both',
        'fade-in': 'fade-in .2s ease-out both',
      },
    },
  },
  plugins: [],
}
