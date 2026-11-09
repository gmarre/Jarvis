import { Field, Select } from '@/components/ui/Field'
import {
  ceQueRacineSuit,
  choixDeLaClasse,
  choixDuParcours,
  demandeLeParcours,
  erreurDeParcours,
  parcoursDuChoix,
  SERIES_TECHNO,
  type ChoixParcours,
  type ParcoursLycee,
  type SerieTechno,
} from '@/lib/parcoursLycee'

// La voie et les maths d'un eleve de 1re ou de terminale, a l'inscription et
// dans le profil (retours de Gauthier du 9 novembre 2026, Q5). Rien ne
// s'affiche avant la 1re : la 2nde est commune a tous.

export function ChoixParcoursLycee({
  classe,
  value,
  onChange,
  error,
  idPrefixe,
}: {
  classe: string | null | undefined
  value: ParcoursLycee
  onChange: (p: ParcoursLycee) => void
  error?: string
  idPrefixe: string
}) {
  if (!demandeLeParcours(classe)) return null
  const choix = choixDuParcours(value)
  const options = choixDeLaClasse(classe)
  const choixValide = options.some((o) => o.value === choix) ? choix : ''
  // L'erreur de la derniere validation s'efface des que le choix est complet :
  // sinon elle restait a la place de la phrase sur ce que Racine suit.
  const erreurActuelle = error && erreurDeParcours(classe, value) ? error : undefined
  const erreurSerie = erreurActuelle && choixValide === 'techno' && !value.serie_techno ? erreurActuelle : undefined
  return (
    <>
      <Field
        label="Ta voie et tes maths"
        htmlFor={`${idPrefixe}-voie`}
        error={erreurSerie ? undefined : erreurActuelle}
        hint={choixValide ? ceQueRacineSuit(classe, value) : undefined}
        className="sm:col-span-2"
      >
        <Select
          id={`${idPrefixe}-voie`}
          value={choixValide}
          onChange={(e) => onChange(parcoursDuChoix(e.target.value as ChoixParcours | '', value.serie_techno))}
        >
          <option value="">Choisir…</option>
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </Select>
      </Field>
      {choixValide === 'techno' && (
        <Field label="Ta série" htmlFor={`${idPrefixe}-serie`} error={erreurSerie} className="sm:col-span-2">
          <Select
            id={`${idPrefixe}-serie`}
            value={value.serie_techno ?? ''}
            onChange={(e) => onChange(parcoursDuChoix('techno', (e.target.value || null) as SerieTechno | null))}
          >
            <option value="">Choisir…</option>
            {SERIES_TECHNO.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </Select>
        </Field>
      )}
    </>
  )
}
