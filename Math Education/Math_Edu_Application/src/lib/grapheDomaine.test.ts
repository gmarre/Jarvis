import { describe, expect, it } from 'vitest'

import { getSkill, levelRank, skills } from '@/content'
import { ancestorsOf, emptyProgress, isCleared, type ProgressMap } from './dag'
import {
  domaineAOuvrir,
  etatPoint,
  ficheDe,
  GRILLE_ORDINATEUR,
  GRILLE_TELEPHONE,
  lacunesRacines,
  nomCourt,
  placerDomaine,
  rangDeClasse,
  resumeDesDomaines,
  surbrillanceDe,
  typeDeLien,
} from './grapheDomaine'

const QUATRIEME = rangDeClasse('4e')

/** Progression ou toutes ces competences sont acquises. */
function acquises(ids: string[]): ProgressMap {
  return Object.fromEntries(
    ids.map((id) => [id, { ...emptyProgress(id), status: 'mastered' as const, niveau: 4 as const, attempts: 3 }]),
  )
}

/** Tout ce qui est sous la classe donnee, acquis. */
function avant(rang: number): ProgressMap {
  return acquises(skills.filter((s) => levelRank(s.school_level) < rang).map((s) => s.id))
}

describe('nomCourt', () => {
  it('garde ce qui nomme la notion, avant « : » ou « ; »', () => {
    expect(nomCourt('Théorème de Pythagore : calculer une longueur')).toBe('Théorème de Pythagore')
    expect(nomCourt('Angles plat, adjacents, supplémentaires, opposés ; bissectrice')).toBe(
      'Angles plat, adjacents, supplémentaires, opposés',
    )
    expect(nomCourt('Reconnaître et nommer les solides usuels')).toBe('Reconnaître et nommer les solides usuels')
  })
})

describe('rangDeClasse', () => {
  it('suit la classe, et plafonne a la plus haute classe du contenu', () => {
    expect(rangDeClasse('CP')).toBe(0)
    expect(rangDeClasse('4e')).toBe(levelRank('4e'))
    const plusHaute = Math.max(...skills.map((s) => levelRank(s.school_level)))
    expect(rangDeClasse(null)).toBe(plusHaute)
    expect(rangDeClasse('Terminale')).toBe(plusHaute)
  })
})

describe('lacunesRacines', () => {
  it('ne retient que des racines sous la classe, dont tous les prerequis sont franchis', () => {
    const lacunes = lacunesRacines({}, QUATRIEME)
    expect(lacunes.size).toBeGreaterThan(0)
    for (const id of lacunes) {
      const s = getSkill(id)!
      expect(levelRank(s.school_level)).toBeLessThan(QUATRIEME)
      expect(isCleared({}, id)).toBe(false)
      expect(s.prerequisites.every((p) => isCleared({}, p))).toBe(true)
    }
  })

  it('rien a debloquer quand tout le passe est acquis', () => {
    expect(lacunesRacines(avant(QUATRIEME), QUATRIEME).size).toBe(0)
  })

  it('avant le test de depart, on ne sait rien : aucune lacune annoncee', () => {
    expect(lacunesRacines({}, QUATRIEME, false).size).toBe(0)
  })
})

describe('etatPoint', () => {
  it('acquis, a debloquer, en cours, a faire', () => {
    const progress: ProgressMap = {
      ...avant(QUATRIEME),
      G040: { ...emptyProgress('G040'), attempts: 2 },
    }
    const lacunes = new Set(['G017'])
    expect(etatPoint(progress, 'G017', new Set())).toBe('acquis')
    expect(etatPoint({}, 'G017', lacunes)).toBe('debloquer')
    expect(etatPoint(progress, 'G040', new Set())).toBe('cours')
    expect(etatPoint(progress, 'G041', new Set())).toBe('faire')
  })
})

describe('resumeDesDomaines', () => {
  it('les treize domaines dans l ordre de la maquette (H apres G depuis la seconde, Q en dernier), comptes jusqu a la classe', () => {
    const lacunes = lacunesRacines({}, QUATRIEME)
    const liste = resumeDesDomaines(avant(QUATRIEME), QUATRIEME, lacunes)
    // Depuis la 1re (etape 15, 4 decembre 2026), M, N et I existent : listes, a 0 pour un eleve de 4e
    // (les ecrans ne montrent que les domaines non vides).
    expect(liste.map((d) => d.id)).toEqual(['A', 'B', 'C', 'D', 'E', 'F', 'J', 'M', 'N', 'I', 'G', 'H', 'P', 'K', 'L', 'Q'])
    for (const d of liste) {
      const jusqua = skills.filter((s) => s.domain === d.id && levelRank(s.school_level) <= QUATRIEME).length
      expect(d.total).toBe(jusqua)
      expect(d.acquises).toBe(skills.filter((s) => s.domain === d.id && levelRank(s.school_level) < QUATRIEME).length)
    }
  })

  it('la pastille « à débloquer » suit les lacunes du domaine', () => {
    const liste = resumeDesDomaines({}, QUATRIEME, new Set(['G017']))
    expect(liste.find((d) => d.id === 'G')!.aDebloquer).toBe(true)
    expect(liste.find((d) => d.id === 'A')!.aDebloquer).toBe(false)
  })
})

describe('placerDomaine', () => {
  const options = { rangClasse: QUATRIEME, tout: false, grille: GRILLE_TELEPHONE, lacunes: new Set<string>() }

  it('jusqu a ma classe par defaut : la classe en haut, les racines en bas', () => {
    const g = placerDomaine('G', {}, options)
    const duDomaine = skills.filter((s) => s.domain === 'G' && levelRank(s.school_level) <= QUATRIEME)
    expect(g.points).toHaveLength(duDomaine.length)
    expect(g.titres[0]).toMatchObject({ texte: '4e · ta classe', saClasse: true })
    expect(g.titres[g.titres.length - 1].texte).toBe('CP')
    // Une classe plus haute est toujours plus haut a l'ecran.
    for (const a of g.points) {
      for (const b of g.points) {
        if (levelRank(a.skill.school_level) > levelRank(b.skill.school_level)) expect(a.y).toBeLessThan(b.y)
      }
    }
  })

  it('bascule vers tout le domaine', () => {
    const g = placerDomaine('G', {}, { ...options, tout: true })
    expect(g.points).toHaveLength(skills.filter((s) => s.domain === 'G').length)
    expect(g.titres[0].texte).toBe('3e')
  })

  for (const [nom, grille] of [['telephone', GRILLE_TELEPHONE], ['ordinateur', GRILLE_ORDINATEUR]] as const) {
    it(`${nom} : ${grille.parLigne} points par ligne au plus, dans la largeur, jamais deux au meme endroit`, () => {
      const g = placerDomaine('G', {}, { ...options, grille, tout: true })
      expect(g.largeur).toBe(grille.parLigne * grille.cellule)
      const parLigne = new Map<number, number>()
      for (const p of g.points) parLigne.set(p.y, (parLigne.get(p.y) ?? 0) + 1)
      expect(Math.max(...parLigne.values())).toBeLessThanOrEqual(grille.parLigne)
      for (const p of g.points) {
        expect(p.x - grille.cellule / 2).toBeGreaterThanOrEqual(0)
        expect(p.x + grille.cellule / 2).toBeLessThanOrEqual(g.largeur)
      }
      expect(new Set(g.points.map((p) => `${p.x}|${p.y}`)).size).toBe(g.points.length)
      expect(g.hauteur).toBeGreaterThan(Math.max(...g.points.map((p) => p.y)))
    })
  }

  it('ne trace que les prerequis du domaine ; les autres deviennent la pastille « +N »', () => {
    const g = placerDomaine('G', {}, { ...options, tout: true })
    const ici = new Set(g.points.map((p) => p.skill.id))
    for (const l of g.liens) {
      expect(ici.has(l.de) && ici.has(l.vers)).toBe(true)
      expect(getSkill(l.vers)!.prerequisites).toContain(l.de)
    }
    for (const p of g.points) {
      const ailleurs = p.skill.prerequisites.filter((id) => getSkill(id)?.domain !== 'G')
      expect(p.autres.map((s) => s.id).sort()).toEqual([...ailleurs].sort())
    }
    // Pythagore demande des carres en Calcul (retour de Gauthier du 8 novembre).
    const pythagore = g.points.find((p) => p.skill.id === 'G040')!
    expect(pythagore.autres.length).toBeGreaterThan(0)
  })

  it('la pastille passe a l orange quand un prerequis d un autre domaine est a debloquer', () => {
    const pythagore = getSkill('G040')!
    const ailleurs = pythagore.prerequisites.find((id) => getSkill(id)?.domain !== 'G')!
    const g = placerDomaine('G', {}, { ...options, lacunes: new Set([ailleurs]) })
    expect(g.points.find((p) => p.skill.id === 'G040')!.autreADebloquer).toBe(true)
    const sans = placerDomaine('G', {}, options)
    expect(sans.points.find((p) => p.skill.id === 'G040')!.autreADebloquer).toBe(false)
  })
})

describe('point touche', () => {
  it('le chemin vers la racine en orange, ce qu il ouvre en bleu', () => {
    const s = surbrillanceDe('G040')
    expect([...s.chemin].sort()).toEqual(ancestorsOf('G040').sort())
    const g = placerDomaine('G', {}, { rangClasse: QUATRIEME, tout: true, grille: GRILLE_TELEPHONE, lacunes: new Set() })
    const types = g.liens.map((l) => ({ l, t: typeDeLien(l, 'G040', s) }))
    expect(types.some(({ t }) => t === 'chemin')).toBe(true)
    expect(types.some(({ t }) => t === 'ouvre')).toBe(true)
    for (const { l, t } of types) {
      if (t === 'ouvre') expect(l.de).toBe('G040')
      if (t === 'chemin') expect(s.chemin.has(l.de)).toBe(true)
    }
  })

  it('la fiche : avant dans le domaine, aussi ailleurs, ce que ca ouvre', () => {
    const f = ficheDe('G040', {}, new Set())!
    const prerequis = getSkill('G040')!.prerequisites
    expect([...f.avant, ...f.autres].map((p) => p.skill.id).sort()).toEqual([...prerequis].sort())
    expect(f.avant.every((p) => p.skill.domain === 'G')).toBe(true)
    expect(f.autres.every((p) => p.skill.domain !== 'G')).toBe(true)
    expect(f.ouvre.every((d) => d.prerequisites.includes('G040'))).toBe(true)
  })

  it('« Commencer par » : la premiere lacune racine, qui peut etre dans un autre domaine', () => {
    const f = ficheDe('G040', {}, new Set())!
    expect(f.racine).not.toBeNull()
    expect(ancestorsOf('G040')).toContain(f.racine!.id)
    expect(f.racine!.prerequisites.every((p) => isCleared({}, p))).toBe(true)

    // Tout le passe de G040 acquis sauf un prerequis de Calcul : c'est lui.
    const ailleurs = getSkill('G040')!.prerequisites.find((id) => getSkill(id)?.domain !== 'G')!
    const progress = acquises(ancestorsOf('G040').filter((id) => id !== ailleurs))
    const f2 = ficheDe('G040', progress, new Set())!
    expect(f2.racine?.id).toBe(ailleurs)
  })

  it('pas de « Commencer par » sur un point acquis, ni sur la prochaine marche elle-meme', () => {
    expect(ficheDe('G017', acquises(['G017']), new Set())!.racine).toBeNull()
    const progress = acquises(ancestorsOf('G040'))
    expect(ficheDe('G040', progress, new Set())!.racine).toBeNull()
  })

  it('une competence inconnue n a pas de fiche', () => {
    expect(ficheDe('Z999', {}, new Set())).toBeNull()
  })
})

describe('domaineAOuvrir', () => {
  const liste = [
    { id: 'A', nom: 'A', acquises: 0, total: 3, aDebloquer: false },
    { id: 'B', nom: 'B', acquises: 0, total: 0, aDebloquer: true },
    { id: 'C', nom: 'C', acquises: 1, total: 4, aDebloquer: true },
  ]
  it('ouvre le domaine de la priorite du jour', () => {
    const prio = skills.find((s) => s.domain === 'A')!
    expect(domaineAOuvrir(liste, prio.id)).toBe('A')
  })
  it('sinon le premier domaine a debloquer qui a du contenu', () => {
    expect(domaineAOuvrir(liste, null)).toBe('C')
  })
  it('ignore une priorite dans un domaine vide, et rend null sans contenu', () => {
    const prio = skills.find((s) => s.domain === 'B')
    expect(domaineAOuvrir(liste, prio?.id ?? null)).toBe('C')
    expect(domaineAOuvrir([], null)).toBeNull()
  })
  it('sans rien a debloquer, le premier de la liste', () => {
    expect(domaineAOuvrir([liste[0], { ...liste[2], aDebloquer: false }], null)).toBe('A')
  })
})

describe('niveau de maitrise et renvois vers les autres domaines', () => {
  it('le point porte son niveau sur 5, et compte les prerequis acquis ailleurs', () => {
    const avecRenvoi = skills.find((s) => s.prerequisites.some((p) => getSkill(p)?.domain !== s.domain))!
    const ailleurs = avecRenvoi.prerequisites.filter((p) => getSkill(p)?.domain !== avecRenvoi.domain)
    const progress: ProgressMap = {}
    for (const s of skills) progress[s.id] = emptyProgress(s.id)
    progress[avecRenvoi.id] = { ...progress[avecRenvoi.id], niveau: 2, attempts: 2 }
    // Le premier prerequis d'un autre domaine, et tout ce qui le precede, acquis.
    for (const id of [...ancestorsOf(ailleurs[0]), ailleurs[0]]) progress[id] = { ...progress[id], status: 'mastered', niveau: 4 }
    const graphe = placerDomaine(avecRenvoi.domain, progress, { rangClasse: rangDeClasse('3e'), tout: true, grille: GRILLE_ORDINATEUR, lacunes: new Set() })
    const point = graphe.points.find((p) => p.skill.id === avecRenvoi.id)!
    expect(point.niveau).toBe(2)
    expect(point.autres).toHaveLength(ailleurs.length)
    expect(point.autresAcquis).toBeGreaterThanOrEqual(1)
    expect(ficheDe(avecRenvoi.id, progress, new Set())?.niveau).toBe(2)
  })
})
