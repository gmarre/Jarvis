import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'

import { RepositoryError, repository, useMockData, type Catalog, type Session } from '@/data'
import { appliquerParcours, getSkill } from '@/content'
import { needsParentalConsent } from '@/lib/age'
import { parcoursContenuDe } from '@/lib/parcoursLycee'
import { descenteVers, emptyProgress, nextReviewDate, type ProgressMap } from '@/lib/dag'
import { apresDefi } from '@/lib/defis'
import { valideeParLeTest } from '@/lib/maitrise'
import { atMinutes } from '@/lib/schedule'
import type { PublicExercise } from '@/types/content'
import type { Profile, SkillProgress } from '@/types/domain'
import {
  SessionContext,
  type AnswerResult,
  type SessionStatus,
  type SessionValue,
  type SyncError,
} from './session'

// Etat applicatif de la session : profil, progression sur le DAG, tentatives et
// reservations. Tout passe par le repository, jamais par un appel direct.
//
// Modele d'ecriture (sprint 2a). L'ancienne version sauvegardait la session
// entiere dans un useEffect a chaque changement d'etat. Contre Postgres, une
// seule reponse d'exercice aurait reecrit les 38 lignes de progression et tout
// l'historique. Desormais chaque intention fait sa propre ecriture ciblee.
//
// Le motif est partout le meme : on met l'etat local a jour tout de suite pour
// que l'interface reste vive, puis on ecrit. Si l'ecriture echoue, on le dit.

const EMPTY_CATALOG: Catalog = { teachers: [], slots: [], offers: [] }

/** Met en forme un echec d'ecriture, en distinguant refus de regle et panne. */
function echec(prefixe: string, cause: unknown): SyncError {
  const detail = cause instanceof Error ? cause.message : String(cause)
  return {
    message: `${prefixe} ${detail}`,
    refus: cause instanceof RepositoryError && cause.refus,
  }
}

export function SessionProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<SessionStatus>('loading')
  const [session, setSession] = useState<Session | null>(null)
  const [catalog, setCatalog] = useState<Catalog>(EMPTY_CATALOG)
  const [syncError, setSyncError] = useState<SyncError | null>(null)

  // Le parcours de 1re ou de terminale de l'eleve connecte masque les notions
  // des autres parcours (decision du 3 decembre 2026). Pose pendant le rendu,
  // avant que les enfants calculent graphe, plan et test : l'appel ne fait rien
  // si le parcours n'a pas change.
  appliquerParcours(parcoursContenuDe(session?.profile))

  const dismissSyncError = useCallback(() => setSyncError(null), [])

  // Derniere session connue, lue apres l'attente de la correction : la session
  // capturee au moment du clic peut avoir change pendant l'aller-retour.
  const sessionRef = useRef(session)
  useEffect(() => {
    sessionRef.current = session
  }, [session])

  /**
   * Lance une ecriture sans bloquer l'interface, et signale son echec.
   *
   * On ne restaure pas l'etat precedent : l'eleve a vu sa reponse corrigee, la
   * lui retirer sous les yeux serait pire que de l'avertir. Le message lui dit
   * quoi faire, et un rechargement relit la verite du serveur.
   */
  const ecrire = useCallback((operation: () => Promise<unknown>, quoi: string) => {
    void operation().catch((cause: unknown) => {
      setSyncError(echec(`${quoi} n'a pas pu être enregistré.`, cause))
    })
  }, [])

  /** Compte dont le catalogue est deja charge : pas de seconde lecture. */
  const dejaCharge = useRef<string | null>(null)

  // Hydratation : la session persistee, puis le catalogue si quelqu'un est
  // connecte. Le catalogue (professeurs, creneaux, offres) n'est lisible que
  // connecte (RLS, migration 0018) : le lire sur la page de connexion
  // affichait un refus de la base comme une panne.
  useEffect(() => {
    let annule = false

    void (async () => {
      try {
        const restauree = await repository.getSession()
        const catalogueCharge = restauree ? await repository.getCatalog() : EMPTY_CATALOG
        if (annule) return
        dejaCharge.current = restauree?.profile.id ?? null
        setCatalog(catalogueCharge)
        setSession(restauree)
        setStatus(restauree ? 'authenticated' : 'anonymous')
      } catch (cause: unknown) {
        if (annule) return
        setSyncError(echec('Connexion au serveur impossible.', cause))
        setStatus('anonymous')
      }
    })()

    return () => {
      annule = true
    }
  }, [])

  // A chaque connexion (mot de passe, inscription, retour de Google), le
  // catalogue du compte ; a la deconnexion, plus rien.
  const connecte = session?.profile.id ?? null
  useEffect(() => {
    if (!connecte) {
      dejaCharge.current = null
      setCatalog(EMPTY_CATALOG)
      return
    }
    if (dejaCharge.current === connecte) return
    dejaCharge.current = connecte
    repository
      .getCatalog()
      .then(setCatalog)
      .catch((cause: unknown) => setSyncError(echec('Les cours n’ont pas pu être chargés.', cause)))
  }, [connecte])

  // Changements d'authentification : deconnexion depuis un autre onglet,
  // rafraichissement de jeton, et surtout retour de redirection Google.
  useEffect(() => {
    return repository.onAuthChange((suivante) => {
      setSession(suivante)
      setStatus(suivante ? 'authenticated' : 'anonymous')
    })
  }, [])

  // --- Authentification ---------------------------------------------------

  const signInWithGoogle = useCallback(async () => {
    // Redirige le navigateur : la suite se passe au retour, via onAuthChange.
    await repository.signInWithGoogle()
  }, [])

  const signInWithPassword = useCallback(async (email: string, motDePasse: string) => {
    setStatus('loading')
    try {
      const suivante = await repository.signInWithPassword(email, motDePasse)
      setSession(suivante)
      setStatus('authenticated')
    } catch (cause) {
      setStatus('anonymous')
      throw cause
    }
  }, [])

  const signUp = useCallback<SessionValue['signUp']>(async (input) => {
    setStatus('loading')
    try {
      const suivante = await repository.signUp(input)
      if (!suivante) {
        // Compte cree, adresse a confirmer : personne n'est connecte.
        setStatus('anonymous')
        return 'confirmation_requise'
      }
      setSession(suivante)
      setStatus('authenticated')
      return 'connecte'
    } catch (cause) {
      setStatus('anonymous')
      throw cause
    }
  }, [])

  const resendConfirmation = useCallback(
    (email: string) => repository.resendConfirmation(email),
    [],
  )

  const signOut = useCallback(async () => {
    await repository.signOut()
    // Un test d'entree en pause (reponses et corriges d'un mineur) ne reste
    // pas sur un appareil partage (revue C4, R6).
    try {
      for (const cle of Object.keys(window.localStorage)) {
        if (cle.startsWith('racine.positionnement.')) window.localStorage.removeItem(cle)
      }
    } catch {
      // Stockage indisponible : rien a effacer.
    }
    setSession(null)
    setStatus('anonymous')
  }, [])

  /**
   * Envoie l'email de consentement si le profil l'exige. Ne bloque jamais
   * l'eleve : un echec s'affiche dans le bandeau, et /travail propose de
   * renvoyer l'email.
   */
  const envoyerConsentementSiRequis = useCallback((profile: Profile) => {
    if (
      profile.role !== 'eleve' ||
      profile.consentement_parental_at ||
      !profile.email_parent ||
      !needsParentalConsent(profile.role, profile.date_naissance ?? '')
    ) {
      return
    }
    void repository.demanderConsentement().catch((cause: unknown) => {
      setSyncError(echec("L'email à ton parent n'est pas parti.", cause))
    })
  }, [])

  const completeProfile = useCallback<SessionValue['completeProfile']>(
    async (completion) => {
      const profile = await repository.completeProfile(completion)
      setSession((current) => (current ? { ...current, profile } : current))
      envoyerConsentementSiRequis(profile)
    },
    [envoyerConsentementSiRequis],
  )

  // --- Mutations ----------------------------------------------------------

  const corriger = useCallback<SessionValue['corriger']>(
    (exerciseId, raw, mode) => repository.corriger(exerciseId, raw, mode),
    [],
  )

  const answerExercise = useCallback(
    async (exercise: PublicExercise, raw: string, durationS: number): Promise<AnswerResult> => {
      // Le serveur corrige, enregistre la tentative et fait avancer la
      // progression (sprint 6) : l'application n'a ni la reponse ni le droit
      // d'ecrire sa progression. Un echec remonte a l'ecran, qui laisse
      // l'eleve valider a nouveau ; rien n'est alors enregistre.
      const r = await repository.repondre(exercise, raw, durationS)
      const current = sessionRef.current
      const descendTo = current ? descenteVers(current.progress, exercise.skill_id, r.ligne) : []
      if (current) {
        const suivante = {
          ...current,
          progress: { ...current.progress, [exercise.skill_id]: r.ligne },
          attempts: [r.tentative, ...current.attempts],
        }
        sessionRef.current = suivante
        setSession(suivante)
      }

      return {
        ...r.correction,
        justMastered: r.vientDEtreAcquise,
        controle: r.controle,
        niveau: r.ligne.niveau,
        prochainControle: r.ligne.prochain_controle,
        attendEpreuve: r.attendEpreuve,
        nonComptee: r.nonComptee,
        rappelAvance: r.rappelAvance,
        shouldDescend: descendTo.length > 0,
        descendTo,
      }
    },
    [],
  )

  const reviewSkill = useCallback(
    (skillId: string) => {
      const current = session
      const entry = current?.progress[skillId]
      if (!current || !entry) return

      const nextBox = Math.min(entry.review_box + 1, 4)
      const progress: SkillProgress = {
        ...entry,
        review_box: nextBox,
        next_review_at: nextReviewDate(nextBox).toISOString(),
        updated_at: new Date().toISOString(),
      }

      setSession({ ...current, progress: { ...current.progress, [skillId]: progress } })
      ecrire(() => repository.saveProgress(progress), 'Ta révision')
    },
    [session, ecrire],
  )

  const reviserDefi = useCallback<SessionValue['reviserDefi']>(
    (carte, savait) => {
      const current = sessionRef.current
      if (!current) return
      const progress = apresDefi(current.defis[carte.id], carte, savait, new Date())
      const suivante = { ...current, defis: { ...current.defis, [carte.id]: progress } }
      sessionRef.current = suivante
      setSession(suivante)
      ecrire(() => repository.saveDefi(progress), 'Ta carte défi')
    },
    [ecrire],
  )

  const rendreSuper = useCallback<SessionValue['rendreSuper']>(async (sx, reponses, dureeS) => {
    // Le serveur corrige la copie et compte les points (sprint 6). Un echec
    // remonte a l'ecran, qui garde les reponses pour un nouvel envoi.
    const r = await repository.rendreSuper(sx, reponses, dureeS)
    const current = sessionRef.current
    const niveauAvant = current?.progress[sx.skill_id]?.niveau ?? 0
    if (current) {
      const suivante = {
        ...current,
        superAttempts: [r.passage, ...current.superAttempts],
        progress: r.ligne ? { ...current.progress, [sx.skill_id]: r.ligne } : current.progress,
      }
      sessionRef.current = suivante
      setSession(suivante)
    }
    return {
      corrections: r.corrections,
      effet: {
        niveauAvant,
        niveauApres: r.ligne?.niveau ?? niveauAvant,
        justMastered: r.vientDEtreAcquise,
      },
    }
  }, [])

  const terminerPositionnement = useCallback<SessionValue['terminerPositionnement']>(
    async (result, etat) => {
      const current = session
      if (!current) throw new RepositoryError('Aucune session ouverte')
      const acquises = await repository.terminerPositionnement(result, etat)

      // Meme ecriture que terminer_positionnement : niveau 4 valide par le test ;
      // controle a J+14 pour une reussite, aucun pour une supposition ; une
      // competence deja acquise par le travail n'est pas touchee.
      const maintenant = new Date()
      const fusion: ProgressMap = { ...current.progress }
      for (const id of acquises) {
        if ((current.progress[id]?.niveau ?? 0) >= 4) continue
        const reussie = etat.correct.includes(id)
        const skill = getSkill(id)
        fusion[id] = {
          ...emptyProgress(id),
          status: 'mastered',
          score: skill?.mastery_threshold.required ?? 0,
          attempts: skill?.mastery_threshold.out_of ?? 0,
          review_box: 1,
          updated_at: maintenant.toISOString(),
          ...valideeParLeTest(maintenant),
          ...(reussie ? {} : { prochain_controle: null, suppose: true }),
        }
      }
      setSession({
        ...current,
        placement: { ...result, competences_maitrisees: acquises.length },
        progress: fusion,
        objectifSkillId: result.objectif_skill_id,
      })
      return acquises
    },
    [session],
  )

  const bookSlot = useCallback(
    (slotId: string, skillId: string | null) => {
      const current = session
      if (!current) return
      if (current.bookings.some((b) => b.slot_id === slotId)) return

      // Ici on attend le serveur avant de mettre l'etat a jour : c'est lui qui
      // attribue l'identifiant, et surtout c'est lui qui refuse un creneau
      // complet. Afficher une reservation qui vient d'etre rejetee serait un
      // mensonge sur un acte payant.
      void repository
        .createBooking(slotId, skillId)
        .then(async (booking) => {
          setSession((etat) =>
            etat ? { ...etat, bookings: [...etat.bookings, booking] } : etat,
          )
          setCatalog(await repository.getCatalog())
        })
        .catch(async (cause: unknown) => {
          setSyncError(echec('La réservation a échoué.', cause))
          // L'ecran montrait une place libre qui n'existe plus : on relit les
          // places reelles pour qu'il cesse de proposer ce creneau.
          if (cause instanceof RepositoryError && cause.refus) {
            const frais = await repository.getCatalog().catch(() => null)
            if (frais) setCatalog(frais)
          }
        })
    },
    [session],
  )

  const cancelBooking = useCallback(
    (bookingId: string) => {
      const current = session
      if (!current) return

      setSession({ ...current, bookings: current.bookings.filter((b) => b.id !== bookingId) })

      void repository
        .deleteBooking(bookingId)
        .then(async () => setCatalog(await repository.getCatalog()))
        .catch((cause: unknown) => {
          setSyncError(echec("L'annulation a échoué.", cause))
        })
    },
    [session],
  )

  const updateProfile = useCallback<SessionValue['updateProfile']>(
    (patch) => {
      const current = session
      if (!current) return

      setSession({ ...current, profile: { ...current.profile, ...patch } })
      ecrire(() => repository.updateProfile(patch), 'Ton profil')
    },
    [session, ecrire],
  )

  const modifierProfil = useCallback<SessionValue['modifierProfil']>(
    async (patch) => {
      const avant = sessionRef.current?.profile
      const profile = await repository.updateProfile(patch)
      setSession((current) => (current ? { ...current, profile } : current))
      // Consentement remis a zero par la base (nouveau parent, ou date sous
      // 15 ans) : on previent le parent sans attendre un clic de plus.
      if (avant?.consentement_parental_at || avant?.email_parent !== profile.email_parent) {
        envoyerConsentementSiRequis(profile)
      }
      return profile
    },
    [envoyerConsentementSiRequis],
  )

  const prevoirControle = useCallback<SessionValue['prevoirControle']>(async (controle, id) => {
    const enregistre = await repository.prevoirControle(controle, id)
    setSession((current) =>
      current
        ? {
            ...current,
            controles: [...current.controles.filter((c) => c.id !== enregistre.id), enregistre].sort((a, b) =>
              a.date_controle.localeCompare(b.date_controle),
            ),
          }
        : current,
    )
    return enregistre
  }, [])

  const accepterPlanRevision = useCallback<SessionValue['accepterPlanRevision']>(async (passageId, etapes, parSemaine) => {
    const plan = await repository.accepterPlanRevision(passageId, etapes, parSemaine)
    setSession((current) => (current ? { ...current, planRevision: plan } : current))
    return plan
  }, [])

  const terminerPlanRevision = useCallback<SessionValue['terminerPlanRevision']>(async () => {
    await repository.terminerPlanRevision()
    setSession((current) => (current ? { ...current, planRevision: null } : current))
  }, [])

  const retirerControle = useCallback<SessionValue['retirerControle']>(async (id) => {
    await repository.retirerControle(id)
    setSession((current) => (current ? { ...current, controles: current.controles.filter((c) => c.id !== id) } : current))
  }, [])

  const enregistrerTestControle = useCallback<SessionValue['enregistrerTestControle']>(async (id, resultat) => {
    const enregistre = await repository.enregistrerTestControle(id, resultat)
    setSession((current) =>
      current ? { ...current, controles: current.controles.map((c) => (c.id === id ? enregistre : c)) } : current,
    )
    return enregistre
  }, [])

  const noterControle = useCallback<SessionValue['noterControle']>(async (id, ressenti, note, noteSur) => {
    await repository.noterControle(id, ressenti, note, noteSur)
    const maintenant = new Date().toISOString()
    setSession((current) =>
      current
        ? {
            ...current,
            controles: current.controles.map((c) =>
              c.id === id
                ? { ...c, ressenti, note, note_sur: note === null ? null : (noteSur ?? 20), ressenti_le: maintenant }
                : c,
            ),
          }
        : current,
    )
  }, [])

  const aUnMotDePasse = useCallback(() => repository.aUnMotDePasse(), [])
  const changerMotDePasse = useCallback(
    (ancien: string, nouveau: string) => repository.changerMotDePasse(ancien, nouveau),
    [],
  )
  const creerMotDePasse = useCallback((nouveau: string) => repository.creerMotDePasse(nouveau), [])
  const changerEmail = useCallback(async (nouvelEmail: string) => {
    await repository.changerEmail(nouvelEmail)
    // Le mock change l'adresse tout de suite ; Supabase attend le clic sur le
    // lien. Relire la session donne la verite dans les deux cas.
    const fraiche = await repository.getSession()
    if (fraiche) setSession(fraiche)
  }, [])
  const demanderConsentement = useCallback(() => repository.demanderConsentement(), [])
  const demanderModification = useCallback<SessionValue['demanderModification']>(
    (champ, valeur) => repository.demanderModification(champ, valeur),
    [],
  )
  const getModificationsEnAttente = useCallback(() => repository.getModificationsEnAttente(), [])
  const lireAccord = useCallback((jeton: string) => repository.lireAccord(jeton), [])
  const repondreAccord = useCallback<SessionValue['repondreAccord']>(
    (jeton, reponse) => repository.repondreAccord(jeton, reponse),
    [],
  )

  const openSlots = useCallback<SessionValue['openSlots']>(
    async (dayIso, starts, domaines, offre, ouvertA = 'tous') => {
      const profId = session?.profile.id
      if (!profId) return 0

      const nouveaux = starts.map((minutes) => {
        return {
          prof_id: profId,
          start_at: atMinutes(new Date(dayIso), minutes).toISOString(),
          duree_min: offre?.duree_min ?? 90,
          capacite: offre?.places ?? 3,
          prix_eur: offre?.prix_eur ?? 20,
          domaines: offre ? [...new Set(offre.skill_ids.map((id) => id.slice(0, 1)))].sort() : domaines,
          offer_id: offre?.id ?? null,
          reserve_suivi: ouvertA === 'mentores',
          ouvert_a: ouvertA,
        }
      })

      // L'ecran n'annonce la publication qu'apres la reponse du serveur :
      // le 22 octobre 2026, il affichait « publie » alors que la base refusait.
      try {
        const crees = await repository.createSlots(nouveaux)
        setCatalog(await repository.getCatalog())
        return crees.length
      } catch (cause) {
        setSyncError(echec("L'ouverture des créneaux a échoué.", cause))
        return 0
      }
    },
    [session],
  )

  const rechargerCatalogue = useCallback<SessionValue['rechargerCatalogue']>(async () => {
    try {
      setCatalog(await repository.getCatalog())
    } catch (cause) {
      setSyncError(echec('Le catalogue n’a pas pu être relu.', cause))
    }
  }, [])

  const value = useMemo<SessionValue>(
    () => ({
      status,
      session,
      catalog,
      syncError,
      dismissSyncError,
      isDemo: useMockData,
      signInWithGoogle,
      signInWithPassword,
      signUp,
      resendConfirmation,
      signOut,
      completeProfile,
      answerExercise,
      corriger,
      reviewSkill,
      reviserDefi,
      rendreSuper,
      terminerPositionnement,
      bookSlot,
      cancelBooking,
      updateProfile,
      modifierProfil,
      prevoirControle,
      accepterPlanRevision,
      terminerPlanRevision,
      retirerControle,
      enregistrerTestControle,
      noterControle,
      aUnMotDePasse,
      changerMotDePasse,
      creerMotDePasse,
      changerEmail,
      demanderConsentement,
      demanderModification,
      getModificationsEnAttente,
      lireAccord,
      repondreAccord,
      openSlots,
      rechargerCatalogue,
    }),
    [
      status,
      session,
      catalog,
      syncError,
      dismissSyncError,
      signInWithGoogle,
      signInWithPassword,
      signUp,
      resendConfirmation,
      signOut,
      completeProfile,
      answerExercise,
      corriger,
      reviewSkill,
      reviserDefi,
      rendreSuper,
      terminerPositionnement,
      bookSlot,
      cancelBooking,
      updateProfile,
      modifierProfil,
      prevoirControle,
      accepterPlanRevision,
      terminerPlanRevision,
      retirerControle,
      enregistrerTestControle,
      noterControle,
      aUnMotDePasse,
      changerMotDePasse,
      creerMotDePasse,
      changerEmail,
      demanderConsentement,
      demanderModification,
      getModificationsEnAttente,
      lireAccord,
      repondreAccord,
      openSlots,
      rechargerCatalogue,
    ],
  )

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
}
