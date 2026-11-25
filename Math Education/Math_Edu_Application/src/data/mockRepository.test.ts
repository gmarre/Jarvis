import { beforeEach, describe, expect, it, vi } from 'vitest'

import { emptyProgress } from '@/lib/dag'
import { getExercisesForSkill, getSuperForSkill, skills } from '@/content'
import { activerRecetteMock, mockRepository, resetMockRepository } from './mockRepository'
import { RepositoryError, isProfileComplete, type SignUpInput } from './repository'
import type { PlacementResult, Profile, SkillProgress } from '@/types/domain'

// Ces tests decrivent le CONTRAT du repository, pas les details du mock. Le
// repository Supabase implemente la meme interface : ce fichier dit ce que les
// deux doivent faire, et c'est la reference quand un comportement diverge entre
// le mode demonstration et la production.
//
// Ce qui est verifie ici tient surtout au changement de modele du sprint 2a :
// les ecritures sont granulaires, chaque mutation touche une entite et une
// seule, et la capacite d'un creneau est refusee par la couche de donnees et
// non par l'interface.

// Le mock lit et ecrit le localStorage, absent de l'environnement Node.
const memoire = new Map<string, string>()
vi.stubGlobal('localStorage', {
  getItem: (k: string) => memoire.get(k) ?? null,
  setItem: (k: string, v: string) => void memoire.set(k, v),
  removeItem: (k: string) => void memoire.delete(k),
  clear: () => memoire.clear(),
})
vi.stubGlobal('window', { localStorage: globalThis.localStorage })

const INSCRIPTION: SignUpInput = {
  role: 'eleve',
  prenom: 'Nina',
  nom: 'Martin',
  email: 'nina@test.fr',
  motDePasse: 'motdepasse123',
}

const COMPLETION = {
  role: 'eleve' as const,
  prenom: 'Nina',
  nom: '',
  niveau_scolaire: 'CM1' as const,
  voie_lycee: null,
  serie_techno: null,
  options_maths: [],
  date_naissance: '2015-04-02',
  email_parent: 'parent@test.fr',
}

/** Inscription qui ouvre une session, comme Supabase sans confirmation d'email. */
async function inscrire() {
  const session = await mockRepository.signUp(INSCRIPTION)
  if (!session) throw new Error('Le mock doit ouvrir une session a l inscription')
  return session
}

beforeEach(() => {
  memoire.clear()
  resetMockRepository()
})

describe('authentification', () => {
  it('n a pas de session au depart', async () => {
    expect(await mockRepository.getSession()).toBeNull()
  })

  it('ouvre une session a l inscription', async () => {
    const session = await inscrire()

    expect(session.profile.prenom).toBe('Nina')
    expect(session.profile.role).toBe('eleve')
  })

  it('cree un eleve incomplet, a completer sur /bienvenue comme un compte Google', async () => {
    // L'inscription ne porte que l'identite. Avec la confirmation d'email
    // active, aucune session n'existe a la creation du compte : rien d'autre ne
    // pourrait etre ecrit. Le profil incomplet envoie l'eleve sur /bienvenue.
    const session = await inscrire()

    expect(session.profile.niveau_scolaire).toBeNull()
    expect(session.profile.date_naissance).toBeNull()
    expect(session.profile.email_parent).toBeNull()
    expect(isProfileComplete(session.profile)).toBe(false)
  })

  it('ne considere JAMAIS le consentement parental comme acquis', async () => {
    // Donner l'email d'un parent vaut demande, pas accord. Seul le parent peut
    // confirmer, par email. C'est une regle juridique, elle ne doit pas deriver.
    await inscrire()
    const profile = await mockRepository.completeProfile(COMPLETION)

    expect(profile.email_parent).toBe('parent@test.fr')
    expect(profile.consentement_parental_at).toBeNull()
  })

  it('part d une progression vierge et sans positionnement', async () => {
    const session = await inscrire()

    expect(session.placement).toBeNull()
    expect(session.objectifSkillId).toBeNull()
    expect(session.attempts).toEqual([])
    expect(Object.keys(session.progress)).toHaveLength(skills.length)
  })

  it('restitue la session apres un rechargement', async () => {
    await mockRepository.signUp(INSCRIPTION)
    // Pas de reset : on simule un simple rechargement de page, la session doit
    // etre relue depuis le stockage.
    const session = await mockRepository.getSession()
    expect(session?.profile.prenom).toBe('Nina')
  })

  it('ferme la session a la deconnexion', async () => {
    await mockRepository.signUp(INSCRIPTION)
    await mockRepository.signOut()

    expect(await mockRepository.getSession()).toBeNull()
  })

  it('previent les abonnes des changements d authentification', async () => {
    const vues: (string | null)[] = []
    const desabonner = mockRepository.onAuthChange((s) => vues.push(s?.profile.prenom ?? null))

    await mockRepository.signUp(INSCRIPTION)
    await mockRepository.signOut()
    desabonner()
    await mockRepository.signUp(INSCRIPTION)

    // Deux notifications avant le desabonnement, aucune apres.
    expect(vues).toEqual(['Nina', null])
  })

  it('refuse une adresse inconnue en mode demonstration', async () => {
    await expect(mockRepository.signInWithPassword('inconnu@test.fr', 'x')).rejects.toThrow(
      RepositoryError,
    )
  })

  it('ouvre le compte de demonstration sur une adresse connue', async () => {
    const session = await mockRepository.signInWithPassword('lea.d@email.fr', 'peu importe')

    expect(session.profile.prenom).toBe('Léa')
    expect(session.placement).not.toBeNull()
  })

  it('annonce que la connexion Google demande le backend', async () => {
    // Plutot que d'echouer silencieusement ou de faire semblant.
    await expect(mockRepository.signInWithGoogle()).rejects.toThrow(RepositoryError)
  })

  it('refuse toute mutation sans session ouverte', async () => {
    await expect(mockRepository.updateProfile({ prenom: 'X' })).rejects.toThrow(RepositoryError)
  })
})

describe('isProfileComplete', () => {
  const base: Profile = {
    id: 'p1',
    role: 'eleve',
    prenom: 'Nina',
    nom: '',
    email: 'n@test.fr',
    niveau_scolaire: 'CM1',
    voie_lycee: null,
    serie_techno: null,
    options_maths: [],
    date_naissance: '2015-04-02',
    email_parent: null,
    consentement_parental_at: null,
    consentement_refuse_le: null,
    role_choisi_le: null,
    cree_le: new Date().toISOString(),
    partage_progression_prof: true,
    resume_hebdo_parent: false,
    rappels_revision: true,
    abonnement: null,
    chemins_choisis: [],
    rythme_jours: 3,
    jours_travail: [],
    theme: null,
    tableau: null,
    visible_profs: false,
  }

  it('accepte un eleve renseigne', () => {
    expect(isProfileComplete(base)).toBe(true)
  })

  it('refuse un eleve sans niveau ou sans date de naissance', () => {
    // C'est l'etat d'un compte tout juste cree par Google : on ne peut ni batir
    // son parcours, ni appliquer la regle des 15 ans.
    expect(isProfileComplete({ ...base, niveau_scolaire: null })).toBe(false)
    expect(isProfileComplete({ ...base, date_naissance: null })).toBe(false)
  })

  it('refuse un profil sans prenom, quel que soit le role', () => {
    expect(isProfileComplete({ ...base, prenom: '  ' })).toBe(false)
    expect(isProfileComplete({ ...base, role: 'prof', prenom: '' })).toBe(false)
  })

  it('n exige ni niveau ni date de naissance d un prof ou d un parent', () => {
    const prof: Profile = { ...base, role: 'prof', niveau_scolaire: null, date_naissance: null }
    expect(isProfileComplete(prof)).toBe(true)
    expect(isProfileComplete({ ...prof, role: 'parent' })).toBe(true)
  })
})

describe('mutations granulaires', () => {
  it('enregistre une reponse sans toucher aux autres competences', async () => {
    const session = await inscrire()
    const avant = session.progress
    const exercice = getExercisesForSkill('A010')[0]

    // Comme le serveur (sprint 6) : correction, tentative et progression en
    // un seul appel. Une reponse vide est fausse.
    const r = await mockRepository.repondre(exercice, '', 12)
    const apres = await mockRepository.getSession()

    expect(r.correction.isCorrect).toBe(false)
    expect(r.tentative).toMatchObject({ exercise_id: exercice.id, skill_id: 'A010', duration_s: 12 })
    expect(apres?.progress.A010).toEqual(r.ligne)
    expect(apres?.progress.A010.status).toBe('in_progress')
    expect(apres?.attempts).toHaveLength(1)
    // Toutes les autres lignes sont inchangees : c'est tout l'objet du passage
    // aux mutations granulaires.
    const autres = Object.keys(avant).filter((id) => id !== 'A010')
    for (const id of autres) {
      expect(apres?.progress[id]).toEqual(avant[id])
    }
  })

  it('rend un super exercice : copie corrigee, passage enregistre, porteuse inchangee si rate', async () => {
    await inscrire()
    const sx = getSuperForSkill('C012')[0]
    const r = await mockRepository.rendreSuper(sx, {}, 600)
    const apres = await mockRepository.getSession()

    expect(Object.keys(r.corrections).sort()).toEqual(sx.questions.map((q) => q.key).sort())
    expect(r.passage).toMatchObject({ super_id: sx.id, skill_id: 'C012', score: 0, reussi: false, duree_s: 600 })
    expect(r.ligne).toBeNull()
    expect(apres?.superAttempts).toHaveLength(1)
  })

  it('avance l echeance de revision sans creer de tentative', async () => {
    await mockRepository.signUp(INSCRIPTION)
    const progress: SkillProgress = {
      ...emptyProgress('C001'),
      status: 'mastered',
      review_box: 2,
      next_review_at: new Date('2026-10-05').toISOString(),
    }

    await mockRepository.saveProgress(progress)
    const session = await mockRepository.getSession()

    expect(session?.progress.C001.review_box).toBe(2)
    expect(session?.attempts).toHaveLength(0)
  })

  it('cloture le positionnement et fixe l objectif', async () => {
    await mockRepository.signUp(INSCRIPTION)
    const result: PlacementResult = {
      questions_posees: 9,
      competences_maitrisees: 1,
      competences_totales: skills.length,
      lacunes_racines: ['C003'],
      objectif_skill_id: 'C007',
      estimation_semaines: 3,
    }
    const progress: SkillProgress[] = [{ ...emptyProgress('A001'), status: 'mastered' }]

    await mockRepository.savePlacement(result, progress)
    const session = await mockRepository.getSession()

    expect(session?.placement?.objectif_skill_id).toBe('C007')
    expect(session?.objectifSkillId).toBe('C007')
    expect(session?.progress.A001.status).toBe('mastered')
    // Les competences non evaluees restent presentes et vierges.
    expect(session?.progress.C003.status).toBe('locked')
  })

  it('met a jour le profil sans effacer le reste', async () => {
    await inscrire()
    await mockRepository.completeProfile(COMPLETION)

    const profile = await mockRepository.updateProfile({ rappels_revision: false })

    expect(profile.rappels_revision).toBe(false)
    expect(profile.prenom).toBe('Nina')
    expect(profile.niveau_scolaire).toBe('CM1')
  })

  it('complete un profil sur /bienvenue', async () => {
    await inscrire()

    const profile = await mockRepository.completeProfile({
      ...COMPLETION,
      niveau_scolaire: '6e',
      date_naissance: '2014-01-01',
    })

    expect(isProfileComplete(profile)).toBe(true)
    expect(profile.niveau_scolaire).toBe('6e')
  })

  it('refuse de changer un role deja fixe a l inscription par email', async () => {
    // Le formulaire d'inscription a fixe le role : comme le trigger de 0010.
    await inscrire()
    await expect(
      mockRepository.completeProfile({ ...COMPLETION, role: 'prof' }),
    ).rejects.toThrow(RepositoryError)
  })

  it('ne fabrique pas de nom de famille a partir du prenom', async () => {
    // Recette du 3 octobre 2026 : le nom recevait le prenom quand il etait
    // inconnu, et l'ecran affichait "Gauthier G.". Un nom absent reste vide.
    const session = await mockRepository.signUp({ ...INSCRIPTION, nom: '' })
    expect(session?.profile.nom).toBe('')

    const profile = await mockRepository.completeProfile(COMPLETION)
    expect(profile.nom).toBe('')
  })

  it("garde le nom de famille donne a l'inscription", async () => {
    const session = await inscrire()
    expect(session.profile.nom).toBe('Martin')
  })
})

/** Les creneaux de demonstration commencent aussi plus tot dans la journee. */
const aVenir = (debut: string) => new Date(debut).getTime() > Date.now()

describe('reservations', () => {
  it('refuse un cours deja commence', async () => {
    await mockRepository.signUp(INSCRIPTION)
    const { slots } = await mockRepository.getCatalog()
    const libre = slots.find((s) => s.places_prises < s.capacite && aVenir(s.start_at))
    if (!libre) throw new Error('Aucun creneau libre')
    // Une minute apres son debut, le meme creneau n'accepte plus d'inscription.
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(libre.start_at).getTime() + 60_000)
    try {
      await expect(mockRepository.createBooking(libre.id, null)).rejects.toThrow('déjà commencé')
    } finally {
      vi.useRealTimers()
    }
  })

  it('reserve un creneau et compte la place prise', async () => {
    await mockRepository.signUp(INSCRIPTION)
    const { slots } = await mockRepository.getCatalog()
    const libre = slots.find((s) => s.places_prises < s.capacite && aVenir(s.start_at))
    if (!libre) throw new Error('Aucun creneau libre dans les donnees factices')

    const booking = await mockRepository.createBooking(libre.id, 'C003')
    const apres = await mockRepository.getCatalog()

    expect(booking.slot_id).toBe(libre.id)
    expect(booking.paid_at).toBeNull()
    expect(apres.slots.find((s) => s.id === libre.id)?.places_prises).toBe(
      libre.places_prises + 1,
    )
  })

  it('refuse de reserver deux fois le meme creneau', async () => {
    await mockRepository.signUp(INSCRIPTION)
    const { slots } = await mockRepository.getCatalog()
    const libre = slots.find((s) => s.places_prises < s.capacite && aVenir(s.start_at))
    if (!libre) throw new Error('Aucun creneau libre')

    await mockRepository.createBooking(libre.id, null)
    await expect(mockRepository.createBooking(libre.id, null)).rejects.toMatchObject({
      name: 'RepositoryError',
      refus: true,
    })
  })

  it('refuse un creneau complet, comme le fait la base', async () => {
    await mockRepository.signUp(INSCRIPTION)
    const { slots } = await mockRepository.getCatalog()
    const complet = slots.find((s) => s.places_prises >= s.capacite)
    if (!complet) return

    // Un refus de regle, pas une panne : l'ecran ne doit pas renvoyer l'eleve
    // verifier sa connexion (recette du 3 octobre 2026).
    await expect(mockRepository.createBooking(complet.id, null)).rejects.toMatchObject({
      name: 'RepositoryError',
      refus: true,
    })
  })

  it('distingue une panne d un refus de regle', async () => {
    // Sans session, l'echec n'est pas un refus metier.
    await expect(mockRepository.createBooking('peu-importe', null)).rejects.toMatchObject({
      name: 'RepositoryError',
      refus: false,
    })
  })

  it('libere la place a l annulation', async () => {
    await mockRepository.signUp(INSCRIPTION)
    const { slots } = await mockRepository.getCatalog()
    const libre = slots.find((s) => s.places_prises < s.capacite && aVenir(s.start_at))
    if (!libre) throw new Error('Aucun creneau libre')

    const booking = await mockRepository.createBooking(libre.id, null)
    await mockRepository.deleteBooking(booking.id)
    const apres = await mockRepository.getCatalog()

    expect(apres.slots.find((s) => s.id === libre.id)?.places_prises).toBe(libre.places_prises)
    expect((await mockRepository.getSession())?.bookings).toHaveLength(0)
  })
})

describe('ouverture de creneaux', () => {
  it('cree les creneaux demandes', async () => {
    await mockRepository.signInWithPassword('marc.b@email.fr', 'demo')
    const session = await mockRepository.getSession()
    const start = new Date('2030-11-04T14:07:00.000Z').toISOString()

    const crees = await mockRepository.createSlots([
      {
        prof_id: session!.profile.id,
        start_at: start,
        duree_min: 90,
        capacite: 3,
        prix_eur: 20,
        domaines: ['C'],
      },
    ])

    expect(crees).toHaveLength(1)
    expect(crees[0].places_prises).toBe(0)
    expect(crees[0].id).toBeTruthy()
  })

  it('ignore un horaire deja ouvert plutot que d echouer', async () => {
    await mockRepository.signInWithPassword('marc.b@email.fr', 'demo')
    const session = await mockRepository.getSession()
    const slot = {
      prof_id: session!.profile.id,
      start_at: new Date('2030-11-05T15:07:00.000Z').toISOString(),
      duree_min: 90,
      capacite: 3,
      prix_eur: 20,
      domaines: ['A'],
    }

    await mockRepository.createSlots([slot])
    const seconde = await mockRepository.createSlots([slot])

    expect(seconde).toHaveLength(0)
  })
})

describe('correction', () => {
  beforeEach(async () => {
    await mockRepository.signInWithPassword('lea.d@email.fr', 'x')
  })

  it('corrige sans que l exercice installe porte sa reponse', async () => {
    const { exercises } = await import('@/content')
    const exercise = exercises.find((e) => e.type === 'qcm')
    if (!exercise) throw new Error('Aucun QCM dans le contenu')
    expect(exercise).not.toHaveProperty('answer')

    const correction = await mockRepository.corriger(exercise.id, 'z')
    expect(correction.isCorrect).toBe(false)
    expect(correction.expectedKey).toMatch(/^[a-z]$/)
    expect(correction.solutionSteps.length).toBeGreaterThan(0)

    const juste = await mockRepository.corriger(exercise.id, correction.expectedKey as string)
    expect(juste.isCorrect).toBe(true)
  })

  it('refuse un exercice inconnu', async () => {
    await expect(mockRepository.corriger('EX-Z999-D-01', 'a')).rejects.toBeInstanceOf(RepositoryError)
  })
})

describe('seance en temps reel', () => {
  it('le professeur envoie, l eleve repond une fois, le professeur voit le verdict', async () => {
    const { exercises } = await import('@/content')
    const exercise = exercises.find((e) => e.type === 'qcm')
    if (!exercise) throw new Error('Aucun QCM dans le contenu')
    const signaux = vi.fn()

    await mockRepository.signInWithPassword('marc.b@email.fr', 'demo')
    const arret = mockRepository.ecouterSeance('creneau-seance', signaux)
    expect(await mockRepository.pousserEnSeance('creneau-seance', 'exercice', exercise.id)).toBe(1)

    await mockRepository.signInWithPassword('lea.d@email.fr', 'x')
    await expect(mockRepository.pousserEnSeance('creneau-seance', 'carte', 'MM-A-01')).rejects.toThrow(RepositoryError)
    const correction = await mockRepository.repondreEnSeance('creneau-seance', exercise.id, 'z')
    expect(correction).toMatchObject({ isCorrect: false, tour: 1 })
    await expect(mockRepository.repondreEnSeance('creneau-seance', exercise.id, 'a')).rejects.toThrow('déjà répondu')

    await mockRepository.signInWithPassword('marc.b@email.fr', 'demo')
    const reponses = await mockRepository.getReponsesSeance('creneau-seance')
    expect(reponses).toHaveLength(1)
    expect(reponses[0]).toMatchObject({ tour: 1, juste: false, reponse: 'z' })
    expect(signaux).toHaveBeenCalledTimes(2)
    arret()

    // Un nouvel envoi ouvre un nouveau tour : l'ancien exercice ne se repond plus.
    await mockRepository.pousserEnSeance('creneau-seance', 'carte', 'MM-A-01')
    await mockRepository.signInWithPassword('lea.d@email.fr', 'x')
    await expect(mockRepository.repondreEnSeance('creneau-seance', exercise.id, 'b')).rejects.toThrow('autre chose')
    expect(signaux).toHaveBeenCalledTimes(2)
  })
})

describe('recette du contenu', () => {
  beforeEach(async () => {
    await mockRepository.signInWithPassword('lea.d@email.fr', 'x')
  })

  it('un compte qui n est pas relecteur ne voit rien et ne peut rien rendre', async () => {
    expect(await mockRepository.getRecette()).toEqual({ relecteur: false, reviews: [] })
    await expect(
      mockRepository.saveReview({ item_type: 'exercise', item_id: 'EX-A001-D-01', verdict: 'accepte', commentaire: '' }),
    ).rejects.toBeInstanceOf(RepositoryError)
  })

  it('un relecteur rend un verdict, puis le change sans doublon', async () => {
    activerRecetteMock()
    await mockRepository.saveReview({
      item_type: 'exercise', item_id: 'EX-A001-D-01', verdict: 'accepte', commentaire: '',
    })
    const change = await mockRepository.saveReview({
      item_type: 'exercise', item_id: 'EX-A001-D-01', verdict: 'invalide', commentaire: '  Réponse fausse  ',
    })
    expect(change.commentaire).toBe('Réponse fausse')
    expect(change.traite_le).toBeNull()

    const { relecteur, reviews } = await mockRepository.getRecette()
    expect(relecteur).toBe(true)
    expect(reviews).toHaveLength(1)
    expect(reviews[0].verdict).toBe('invalide')
  })

  it('refuse une invalidation sans commentaire, comme la contrainte SQL', async () => {
    activerRecetteMock()
    await expect(
      mockRepository.saveReview({ item_type: 'mindmap', item_id: 'MM-A-01', verdict: 'invalide', commentaire: '   ' }),
    ).rejects.toBeInstanceOf(RepositoryError)
  })
})

describe('accord parental', () => {
  it('envoie le consentement au parent d un eleve de moins de 15 ans', async () => {
    await inscrire()
    await mockRepository.completeProfile({ ...COMPLETION, date_naissance: '2015-04-02' })
    await expect(mockRepository.demanderConsentement()).resolves.toEqual({
      envoye_a: 'parent@test.fr',
    })
  })

  it('a partir de 15 ans, le meme envoi invite le parent (retours du 25 novembre, A4)', async () => {
    await inscrire()
    await mockRepository.completeProfile({ ...COMPLETION, date_naissance: '2008-01-01' })
    await expect(mockRepository.demanderConsentement()).resolves.toEqual({ envoye_a: 'parent@test.fr' })
  })

  it('rien ne part sans adresse de parent', async () => {
    await inscrire()
    await mockRepository.completeProfile({ ...COMPLETION, date_naissance: '2008-01-01', email_parent: null })
    await expect(mockRepository.demanderConsentement()).rejects.toThrow(RepositoryError)
  })

  it('soumet au parent le changement d email d un mineur', async () => {
    await inscrire()
    await mockRepository.completeProfile(COMPLETION)
    await mockRepository.demanderModification('email', 'nina2@test.fr')
    const demandes = await mockRepository.getModificationsEnAttente()
    expect(demandes).toHaveLength(1)
    expect(demandes[0].nouvelle_valeur).toBe('nina2@test.fr')
    // Le mineur ne peut pas contourner le parent.
    await expect(mockRepository.changerEmail('nina3@test.fr')).rejects.toThrow(RepositoryError)
  })

  it('laisse un majeur changer son email sans passer par un parent', async () => {
    await inscrire()
    await mockRepository.completeProfile({ ...COMPLETION, date_naissance: '2000-01-01' })
    await expect(mockRepository.demanderModification('email', 'x@test.fr')).rejects.toThrow(
      RepositoryError,
    )
    await mockRepository.changerEmail('nina.adulte@test.fr')
    const session = await mockRepository.getSession()
    expect(session?.profile.email).toBe('nina.adulte@test.fr')
  })
})

describe('test d entree par domaine', () => {
  it('ouvre une session a la classe de l eleve et rend ce qui est acquis', async () => {
    await mockRepository.signInWithPassword('lea.d@email.fr', 'x')
    const ouverture = await mockRepository.commencerPositionnement()
    expect(ouverture.niveau).toBe('4e')
    expect(Array.isArray(ouverture.vus)).toBe(true)

    const { skills } = await import('@/content')
    const posee = skills.find((s) => s.school_level === '5e' && s.prerequisites.length > 0)
    if (!posee) throw new Error('Aucune competence de 5e avec prerequis')
    const acquises = await mockRepository.terminerPositionnement(
      {
        questions_posees: 1,
        competences_maitrisees: 0,
        competences_totales: skills.length,
        lacunes_racines: [],
        objectif_skill_id: posee.id,
        estimation_semaines: 1,
      },
      { asked: [posee.id], correct: [], failed: [posee.id] },
    )
    expect(acquises).not.toContain(posee.id)
    for (const p of posee.prerequisites) expect(acquises).toContain(p)
  })
})

// Ces tests assemblent et corrigent des sujets entiers (7 exercices, une
// cinquantaine d'etapes) : 5 s ne suffisaient pas sur une machine chargee, et le
// test coupe laissait un passage qui faisait echouer le suivant.
describe('sujets assembles (D5)', { timeout: 30_000 }, () => {
  const BASE = 'TB-DNB-2018-MET-06-1'
  const V3 = 'TB-DNB-2018-MET-06-3'
  const COMPOSITION = { ex1: BASE, ex2: BASE, ex3: BASE, ex4: BASE, ex5: V3, ex6: V3, ex7: BASE }

  it('corrige chaque etape avec la cle du frere d ou vient son exercice, et garde la composition', async () => {
    await inscrire()
    // e5q4a1 : x < -3 dans la version 1, x > -1,5 dans la version 3.
    const assemble = await mockRepository.rendreSujet(BASE, 'epreuve', null, { e5q4a1: 'x>-1.5' }, 600, COMPOSITION)
    expect(assemble.corrections.e5q4a1.isCorrect).toBe(true)
    expect(assemble.passage.composition).toEqual(COMPOSITION)
    expect(assemble.passage.sujet_id).toBe(BASE)
    // Le meme sujet servi tel quel attend la reponse de la version 1.
    const tel = await mockRepository.rendreSujet(BASE, 'epreuve', null, { e5q4a1: 'x>-1.5' }, 600)
    expect(tel.corrections.e5q4a1.isCorrect).toBe(false)
    expect(tel.passage.composition).toBeNull()
    // Les freres ont les memes points : le total ne change pas.
    expect(assemble.passage.total_corriges).toBe(tel.passage.total_corriges)
    expect(assemble.passage.total_corriges + assemble.passage.total_auto).toBe(100)
    // Les corriges servis sont ceux des sources.
    const corrige = (r: typeof tel) => r.questions.find((q) => q.exercice === 'ex5' && q.key === '4a')?.corrige.join(' ')
    expect(corrige(assemble)).toMatch(/6x \+ 9/)
    expect(corrige(tel)).not.toMatch(/6x \+ 9/)
  })

  it('refuse une source d un autre modele, un exercice manquant, et une composition en mode guide', async () => {
    await inscrire()
    await expect(mockRepository.rendreSujet(BASE, 'epreuve', null, {}, 1, { ...COMPOSITION, ex1: 'TB-DNB-2027-03' })).rejects.toThrow(
      /même modèle/,
    )
    const sansEx7: Record<string, string> = { ...COMPOSITION }
    delete sansEx7.ex7
    await expect(mockRepository.rendreSujet(BASE, 'epreuve', null, {}, 1, sansEx7)).rejects.toThrow(/ex7 sans source/)
    await expect(mockRepository.rendreSujet(BASE, 'guide', 'ex5', {}, 1, COMPOSITION)).rejects.toBeInstanceOf(RepositoryError)
    expect(await mockRepository.getMesPassagesSujets()).toEqual([])
  })

  it('l auto-evaluation d un sujet assemble relit la composition du passage', async () => {
    await inscrire()
    const r = await mockRepository.rendreSujet(BASE, 'epreuve', null, {}, 60, COMPOSITION)
    const p = await mockRepository.autoEvaluerSujet(r.passage.id, { 'ex6.1a.0': true })
    expect(p.points_auto).toBe(1)
    expect(p.total_auto).toBe(r.passage.total_auto)
    expect(p.composition).toEqual(COMPOSITION)
  })
})

describe('problemes des sujets (T0)', { timeout: 30_000 }, () => {
  it('rend la coupe des exercices demandes, sans enonce ni reponse, sujets inconnus omis', async () => {
    const lus = await mockRepository.getExercicesDesSujets(['TB-DNB-2027-01', 'INCONNU'])
    expect(lus.map((s) => s.id)).toEqual(['TB-DNB-2027-01'])
    const ex = lus[0].exercices
    expect(ex.map((e) => e.key)).toEqual(['auto', 'ex1', 'ex2', 'ex3', 'ex4'])
    expect(ex[1].partie).toBe('problemes')
    expect(ex[1].questions.flatMap((q) => q.etapes).every((e) => typeof e.points === 'number')).toBe(true)
    expect(JSON.stringify(lus)).not.toMatch(/"(answer|enonce|contexte|statement|choices|corrige|grille)"/)
    expect(await mockRepository.getExercicesDesSujets([])).toEqual([])
  })
})

describe('compte rendu de cours (0049, R9 P3)', () => {
  it('le professeur du creneau l’écrit une fois le cours commencé, le relit, le réécrit', async () => {
    await mockRepository.signInWithPassword('marc.b@email.fr', 'demo')
    const session = await mockRepository.getSession()
    const creneau = (decalageMs: number) => ({
      prof_id: session!.profile.id,
      start_at: new Date(Date.now() + decalageMs).toISOString(),
      duree_min: 90,
      capacite: 3,
      prix_eur: 20,
      domaines: ['C'],
    })
    const [passe, futur] = await mockRepository.createSlots([creneau(-3_600_000), creneau(86_400_000)])

    const cr = await mockRepository.enregistrerCompteRendu(passe.id, { travaille: 'Fractions égales.', a_revoir: null, devoir: 'C006' })
    expect(cr).toMatchObject({ slot_id: passe.id, travaille: 'Fractions égales.', devoir: 'C006' })
    await expect(mockRepository.enregistrerCompteRendu(futur.id, { travaille: 'Trop tôt', a_revoir: null, devoir: null })).rejects.toBeInstanceOf(RepositoryError)
    await expect(mockRepository.enregistrerCompteRendu(passe.id, { travaille: '  ', a_revoir: null, devoir: null })).rejects.toBeInstanceOf(RepositoryError)

    const relu = await mockRepository.enregistrerCompteRendu(passe.id, { travaille: 'Fractions égales, bande unité.', a_revoir: 'Simplifier', devoir: null })
    expect(relu.cree_le).toBe(cr.cree_le)
    expect(await mockRepository.getComptesRendus()).toEqual([relu])
  })
})

describe('devoirs d’entraînement (0049, R9 P4)', () => {
  it('le professeur donne un sujet, le redonne (nouvelle échéance), le retire', async () => {
    await mockRepository.signInWithPassword('marc.b@email.fr', 'demo')
    const d = await mockRepository.donnerDevoirSujet('eleve-x', 'DB-5E-C', '2030-01-10')
    expect(d).toMatchObject({ eleve_id: 'eleve-x', sujet_id: 'DB-5E-C', exercice: null, echeance: '2030-01-10' })
    const redonne = await mockRepository.donnerDevoirSujet('eleve-x', 'DB-5E-C', '2030-01-20')
    expect(redonne.id).toBe(d.id)
    expect(await mockRepository.getDevoirsSujetsEleve('eleve-x')).toEqual([redonne])
    await mockRepository.retirerDevoir(d.id)
    expect(await mockRepository.getDevoirsSujetsEleve('eleve-x')).toEqual([])
  })
})

describe('mentorat (0050, M1)', () => {
  it('rien à lire sans mentorat ; un mentor ne propose qu’à un élève qu’il suit activement', async () => {
    await mockRepository.signInWithPassword('marc.b@email.fr', 'demo')
    expect(await mockRepository.getMentorats()).toEqual([])
    await expect(mockRepository.proposerMentorat('suivi-inconnu', ['Les fractions'])).rejects.toBeInstanceOf(RepositoryError)
    await expect(mockRepository.ecrirePointMentorat('mentorat-inconnu', 'x')).rejects.toBeInstanceOf(RepositoryError)
  })
})
