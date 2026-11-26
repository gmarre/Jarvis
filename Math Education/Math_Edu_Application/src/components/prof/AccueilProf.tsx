import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'

import { IconCalendar, IconCheck, IconMessage, IconPath, IconSearch } from '@/components/ui/icons'
import { repository } from '@/data'
import { activiteCours } from '@/lib/activiteProf'
import { cn } from '@/lib/cn'
import { useNonLus } from '@/state/useNonLus'
import type { AvailabilitySlot } from '@/types/domain'

// Retours du 25 novembre 2026 (P1, P5) : un espace professeur plus chaleureux,
// ou l'on voit tout de suite ce qu'on peut faire, et des chiffres plus riches.
// Chaque chiffre vient d'une lecture reelle ; une lecture ratee n'affiche pas
// de faux zero, la tuile disparait.

const debutDuMois = (d: Date) => new Date(d.getFullYear(), d.getMonth(), 1)

export function AccueilProf({ profId, prenom, creneaux }: { profId: string; prenom: string; creneaux: AvailabilitySlot[] }) {
  const { total: nonLus } = useNonLus()
  const [mentores, setMentores] = useState<number | null>(null)
  const [anciens, setAnciens] = useState<number | null>(null)
  const [note, setNote] = useState<{ moyenne: number; nombre: number } | null | undefined>(undefined)

  useEffect(() => {
    let actif = true
    repository
      .getMentorats()
      .then((l) => actif && setMentores(l.filter((m) => m.prof_id === profId && m.etat === 'actif').length))
      .catch(() => undefined)
    repository
      .getAnciensEleves()
      .then((l) => actif && setAnciens(l.length))
      .catch(() => undefined)
    repository
      .getNoteMoyenneProf(profId)
      .then((n) => actif && setNote(n))
      .catch(() => actif && setNote(null))
    return () => {
      actif = false
    }
  }, [profId])

  const ceMois = useMemo(() => {
    const maintenant = new Date()
    return activiteCours(creneaux, profId, debutDuMois(maintenant), maintenant, maintenant)
  }, [creneaux, profId])
  const aVenir = creneaux.filter((s) => s.prof_id === profId && new Date(s.start_at).getTime() > Date.now()).length

  const heure = new Date().getHours()
  const salut = heure < 18 ? 'Bonjour' : 'Bonsoir'

  const chiffres = [
    mentores !== null && { valeur: String(mentores), libelle: mentores > 1 ? 'mentorés en cours' : 'mentoré en cours' },
    anciens !== null && { valeur: String(anciens), libelle: anciens > 1 ? 'anciens élèves' : 'ancien élève' },
    { valeur: String(ceMois.cours), libelle: ceMois.cours > 1 ? 'cours donnés ce mois-ci' : 'cours donné ce mois-ci' },
    note !== undefined && {
      valeur: note ? `★ ${note.moyenne.toLocaleString('fr-FR')}` : '—',
      libelle: note ? `sur 5, ${note.nombre} avis` : 'note publique dès 3 avis',
    },
  ].filter(Boolean) as { valeur: string; libelle: string }[]

  const actions = [
    { to: '/prof/cours', titre: 'Ouvrir des créneaux', detail: aVenir > 0 ? `${aVenir} à venir` : 'Aucun à venir', icone: IconCalendar },
    { to: '/prof/eleves', titre: 'Mes élèves', detail: 'Mentorés, suivis, anciens élèves', icone: IconPath },
    { to: '/mentorat', titre: 'Mentorat', detail: 'Neuf semaines, trois bilans', icone: IconCheck },
    { to: '/messages', titre: 'Messages', detail: nonLus > 0 ? `${nonLus} non lu${nonLus > 1 ? 's' : ''}` : 'À jour', icone: IconMessage, alerte: nonLus > 0 },
    { to: '/prof/trouver', titre: 'Trouver des élèves', detail: 'Ceux qui cherchent un professeur', icone: IconSearch },
  ]

  return (
    <section aria-label="Bienvenue" className="mb-6 flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        {/* Un paragraphe, pas un titre : « Mon agenda » reste le seul titre principal de l'ecran. */}
        <p className="font-display text-[28px] font-semibold leading-tight text-ink">
          {salut} {prenom} 👋
        </p>
        <p className="text-[15px] text-ink-muted">Merci d’aider tes élèves à remonter à leurs racines. Voici où tu en es.</p>
      </div>

      <ul aria-label="Mes chiffres" className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        {chiffres.map((c) => (
          <li key={c.libelle} className="flex flex-col gap-0.5 rounded-card border border-line bg-surface px-3.5 py-3">
            <span className="font-display text-[24px] font-semibold text-accent-700">{c.valeur}</span>
            <span className="text-[14px] leading-tight text-ink-subtle">{c.libelle}</span>
          </li>
        ))}
      </ul>

      <nav aria-label="Ce que tu peux faire" className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
        {actions.map((a) => (
          <Link
            key={a.to}
            to={a.to}
            className={cn(
              'flex min-h-[64px] items-center gap-3 rounded-card border bg-surface px-3.5 py-3 transition hover:border-accent hover:shadow-card',
              a.alerte ? 'border-2 border-accent' : 'border-line',
            )}
          >
            <span className={cn('grid h-10 w-10 shrink-0 place-items-center rounded-full', a.alerte ? 'bg-accent text-on-accent' : 'bg-accent-50 text-accent-700')}>
              <a.icone size={20} />
            </span>
            <span className="flex min-w-0 flex-col">
              <span className="text-[15px] font-semibold text-ink">{a.titre}</span>
              <span className="text-[14px] text-ink-subtle">{a.detail}</span>
            </span>
          </Link>
        ))}
      </nav>
    </section>
  )
}
