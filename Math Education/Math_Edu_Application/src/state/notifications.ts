import { useEffect } from 'react'

import { getSkill } from '@/content'
import { repository, type Session } from '@/data'
import { ageFrom } from '@/lib/age'
import { planifierNotifications, type NotificationPrevue } from '@/lib/notificationsTelephone'
import {
  annulerNotifications,
  estApplication,
  programmerNotifications,
  reglageNotifications,
} from '@/lib/telephone'
import { useSession } from './session'
import { useDailyPlan } from './usePlan'

/** Les notifications des 14 prochains jours pour cet eleve. */
export function prevuesPourSession(session: Session, journeeFaite: boolean, heure: string): NotificationPrevue[] {
  const controles = Object.values(session.progress)
    .filter((p) => p.niveau === 4 && p.prochain_controle)
    .map((p) => ({ competence: getSkill(p.skill_id)?.label ?? p.skill_id, echeance: p.prochain_controle as string }))
  return planifierNotifications({
    joursTravail: session.profile.jours_travail,
    heure,
    controles,
    journeeFaite,
    maintenant: new Date(),
    datesTravail: session.attempts.map((a) => a.created_at),
    sansPerte: moinsDe15(session),
  })
}

/** Moins de 15 ans, ou age inconnu : on ne parle pas de perte (Q7 de l'audit UX). */
function moinsDe15(session: Session): boolean {
  const age = session.profile.date_naissance ? ageFrom(session.profile.date_naissance) : null
  return age === null || age < 15
}

/** Avant 15 ans, le parent doit avoir accepte les rappels (meme regle que l'email). */
export function demandeAccordParent(session: Session): boolean {
  const age = session.profile.date_naissance ? ageFrom(session.profile.date_naissance) : null
  return age !== null && age < 15
}

/**
 * Reprogramme les notifications du telephone a chaque changement de progression
 * ou de jours de travail : une journee faite annule celle du jour, un controle
 * reussi deplace la suivante. Monte une fois dans AppShell.
 */
export function useProgrammationNotifications(): void {
  const { session } = useSession()
  const plan = useDailyPlan()

  useEffect(() => {
    if (!session || session.profile.role !== 'eleve' || !estApplication()) return
    const { activees, heure } = reglageNotifications()
    if (!activees) return
    let annule = false
    const programmer = async () => {
      // Le parent a pu arreter les rappels depuis le dernier passage.
      if (demandeAccordParent(session)) {
        const rappel = await repository.getRappel()
        if (rappel?.etat !== 'actif') {
          if (!annule) await annulerNotifications()
          return
        }
      }
      if (!annule) await programmerNotifications(prevuesPourSession(session, plan.isDayDone, heure))
    }
    // Sans effet sur le travail de l'eleve : un echec laisse les notifications
    // precedentes, et le reglage de /profil le dira a la prochaine activation.
    programmer().catch((cause) => console.warn('Notifications du telephone non reprogrammees', cause))
    return () => {
      annule = true
    }
  }, [session, plan.isDayDone])
}
