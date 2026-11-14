import { useState } from 'react'

import { domains } from '@/content'
import { repository, RepositoryError } from '@/data'
import { Button } from '@/components/ui/Button'
import { Card, CardTitle } from '@/components/ui/Card'
import { Field, TextInput } from '@/components/ui/Field'
import { Avatar, Notice } from '@/components/ui/Misc'
import { cn } from '@/lib/cn'
import { classeEnClair } from '@/lib/format'
import { reduirePhoto } from '@/lib/photo'
import { useSession } from '@/state/session'
import type { ProfilProf } from '@/types/domain'

// Profil public du professeur (sprint 3, point 3 ; migration 0018) : ce que
// l'eleve lit avant de reserver, en touchant l'icone du professeur. Photo
// depuis le sprint C3 (migration 0028), reduite avant l'envoi (lib/photo.ts),
// visible des eleves une fois validee par l'administrateur (0031).

// Le lycee depuis le 9 novembre 2026 : Racine couvrira toutes ses classes.
const NIVEAUX = ['CP', 'CE1', 'CE2', 'CM1', 'CM2', '6e', '5e', '4e', '3e', '2nde', '1ere', 'Terminale']

export function ProfilPublicCard() {
  const { session, catalog, rechargerCatalogue } = useSession()
  const moi = catalog.teachers.find((t) => t.id === session?.profile.id)
  const [profil, setProfil] = useState<ProfilProf>({
    titre: moi?.titre ?? '',
    experience: moi?.experience ?? '',
    methode: moi?.methode ?? '',
    niveaux: moi?.niveaux ?? [],
    domaines: moi?.domaines ?? [],
    ville: moi?.ville ?? '',
  })
  const [enCours, setEnCours] = useState(false)
  const [retour, setRetour] = useState<{ ton: 'mastered' | 'progress'; texte: string } | null>(null)
  const [photoEnCours, setPhotoEnCours] = useState(false)
  const [retourPhoto, setRetourPhoto] = useState<{ ton: 'mastered' | 'progress'; texte: string } | null>(null)

  async function changerPhoto(action: () => Promise<void>, reussite: string) {
    setPhotoEnCours(true)
    setRetourPhoto(null)
    try {
      await action()
      await rechargerCatalogue()
      setRetourPhoto({ ton: 'mastered', texte: reussite })
    } catch (cause) {
      setRetourPhoto({
        ton: 'progress',
        texte: cause instanceof Error ? cause.message : 'La photo n’a pas pu être enregistrée.',
      })
    } finally {
      setPhotoEnCours(false)
    }
  }

  const basculer = (cle: 'niveaux' | 'domaines', valeur: string) =>
    setProfil((p) => ({
      ...p,
      [cle]: p[cle].includes(valeur) ? p[cle].filter((v) => v !== valeur) : [...p[cle], valeur],
    }))

  async function enregistrer() {
    setEnCours(true)
    setRetour(null)
    try {
      const { ville, ...reste } = profil
      const villeNette = (ville ?? '').trim()
      await repository.saveProfilProf({
        ...reste,
        titre: profil.titre.trim(),
        ...(villeNette !== (moi?.ville ?? '') ? { ville: villeNette } : {}),
      })
      await rechargerCatalogue()
      setRetour({ ton: 'mastered', texte: 'Profil public enregistré.' })
    } catch (cause) {
      setRetour({
        ton: 'progress',
        texte: cause instanceof RepositoryError ? cause.message : 'Le profil n’a pas pu être enregistré.',
      })
    } finally {
      setEnCours(false)
    }
  }

  const puce = (actif: boolean) =>
    cn(
      'inline-flex min-h-[36px] items-center rounded-full px-3.5 text-[14px] font-semibold transition',
      actif ? 'bg-accent-50 text-accent-700' : 'border border-dashed border-locked-200 text-ink-faint hover:bg-muted',
    )

  return (
    <Card>
      <CardTitle>Mon profil public</CardTitle>
      {moi && !moi.verifie && (
        <Notice tone="progress" className="mb-4">
          Ton profil attend la vérification de l'équipe. Tant qu'il n'est pas vérifié, les élèves ne voient ni ton
          profil, ni tes offres, ni tes créneaux.
        </Notice>
      )}
      <div className="mb-5 flex flex-wrap items-center gap-4">
        <Avatar
          initials={(moi?.nom_court ?? 'P').replace(/[^A-ZÀ-Ý]/g, '').slice(0, 2)}
          photo={moi?.photo_url}
          size="xl"
        />
        <div className="flex flex-wrap gap-2">
          <label
            className={cn(
              'inline-flex min-h-[44px] cursor-pointer items-center rounded-xl border border-line px-4 text-[14px] font-semibold text-ink hover:bg-muted',
              photoEnCours && 'pointer-events-none opacity-60',
            )}
          >
            {photoEnCours ? 'Envoi…' : moi?.photo_url || moi?.photo_attente_url ? 'Changer la photo' : 'Ajouter une photo'}
            <input
              type="file"
              accept="image/*"
              className="sr-only"
              disabled={photoEnCours}
              onChange={(e) => {
                const fichier = e.target.files?.[0]
                e.target.value = ''
                if (fichier) {
                  void changerPhoto(
                    async () => repository.envoyerPhotoProf(await reduirePhoto(fichier)),
                    'Photo envoyée : elle sera visible des élèves une fois validée par l’équipe.',
                  )
                }
              }}
            />
          </label>
          {(moi?.photo_url || moi?.photo_attente_url) && (
            <Button
              size="sm"
              variant="secondary"
              disabled={photoEnCours}
              onClick={() => void changerPhoto(() => repository.retirerPhotoProf(), 'Photo retirée.')}
            >
              Retirer la photo
            </Button>
          )}
        </div>
        {moi?.photo_attente_url && (
          <div className="flex w-full items-center gap-3 rounded-xl bg-progress-50 p-3">
            <Avatar initials="" photo={moi.photo_attente_url} size="lg" />
            <p className="text-[14px] leading-relaxed text-progress-700">
              Nouvelle photo en attente de validation par l’équipe. D’ici là, les élèves voient{' '}
              {moi.photo_url ? 'l’ancienne' : 'tes initiales'}.
            </p>
          </div>
        )}
        {retourPhoto && <Notice tone={retourPhoto.ton} className="w-full">{retourPhoto.texte}</Notice>}
      </div>
      <div className="flex flex-col gap-3">
        <Field label="Titre" htmlFor="prof-titre" hint="Par exemple : professeure certifiée, étudiant en master MEEF.">
          <TextInput
            id="prof-titre"
            maxLength={80}
            value={profil.titre}
            onChange={(e) => setProfil((p) => ({ ...p, titre: e.target.value }))}
          />
        </Field>
        <Field label="Ville" htmlFor="prof-ville" hint="Les élèves peuvent choisir un professeur de leur ville, même pour un cours en visio.">
          <TextInput
            id="prof-ville"
            maxLength={60}
            autoComplete="address-level2"
            value={profil.ville ?? ''}
            onChange={(e) => setProfil((p) => ({ ...p, ville: e.target.value.replace(/[<>]/g, '') }))}
          />
        </Field>
        <Field label="Expérience" htmlFor="prof-experience">
          <textarea
            id="prof-experience"
            maxLength={600}
            rows={3}
            value={profil.experience}
            onChange={(e) => setProfil((p) => ({ ...p, experience: e.target.value }))}
            className="w-full rounded-xl border border-line bg-surface px-3.5 py-2.5 text-[14px] text-ink"
          />
        </Field>
        <Field label="Méthode" htmlFor="prof-methode">
          <textarea
            id="prof-methode"
            maxLength={600}
            rows={3}
            value={profil.methode}
            onChange={(e) => setProfil((p) => ({ ...p, methode: e.target.value }))}
            className="w-full rounded-xl border border-line bg-surface px-3.5 py-2.5 text-[14px] text-ink"
          />
        </Field>
        <div>
          <p className="mb-2 text-[14px] font-semibold text-ink-soft">Classes</p>
          <div className="flex flex-wrap gap-2">
            {NIVEAUX.map((n) => (
              <button key={n} type="button" aria-pressed={profil.niveaux.includes(n)} onClick={() => basculer('niveaux', n)} className={puce(profil.niveaux.includes(n))}>
                {classeEnClair(n)}
              </button>
            ))}
          </div>
        </div>
        <div>
          <p className="mb-2 text-[14px] font-semibold text-ink-soft">Domaines</p>
          <div className="flex flex-wrap gap-2">
            {domains.map((d) => (
              <button key={d.id} type="button" aria-pressed={profil.domaines.includes(d.id)} onClick={() => basculer('domaines', d.id)} className={puce(profil.domaines.includes(d.id))}>
                {d.name}
              </button>
            ))}
          </div>
        </div>
        <div>
          <Button size="sm" disabled={enCours} onClick={() => void enregistrer()}>
            Enregistrer
          </Button>
        </div>
        {retour && <Notice tone={retour.ton}>{retour.texte}</Notice>}
      </div>
    </Card>
  )
}
