import { getSkill } from '@/content'
import { competencesQuiResistent, reussite, semaines } from '@/lib/eleveDansLeTemps'
import { Card } from '@/components/ui/Card'
import type { ExerciseAttempt } from '@/types/domain'

// « Ses 4 dernières semaines » sur la fiche d'un eleve suivi (R9, P2) : une barre
// par semaine (exercices), la reussite et les minutes ecrites dessous, puis les
// competences qui resistent. Une seule serie, a la couleur d'accent : pas de
// legende, le titre la nomme ; chaque valeur est aussi ecrite (lecture sans survol).

const HAUTEUR = 96

function libelleSemaine(debut: string, derniere: boolean): string {
  if (derniere) return 'Cette semaine'
  const [, m, j] = debut.split('-').map(Number)
  return `Sem. du ${j}/${m}`
}

export function EleveDansLeTemps({ tentatives, prenom, className }: { tentatives: ExerciseAttempt[]; prenom: string; className?: string }) {
  const s = semaines(tentatives)
  const resistent = competencesQuiResistent(tentatives)
  const max = Math.max(1, ...s.map((x) => x.exercices))

  return (
    <Card className={className}>
      <section aria-label={`Les 4 dernières semaines de ${prenom}`} className="flex flex-col gap-4">
        <h2 className="text-[16px] font-semibold text-ink">Les 4 dernières semaines de {prenom}</h2>
        <p className="text-[14px] text-ink-muted">Exercices faits chaque semaine, part de réussite et temps passé.</p>
        <ol className="grid grid-cols-4 items-end gap-2" style={{ minHeight: HAUTEUR + 64 }}>
          {s.map((x, k) => {
            const r = reussite(x)
            const derniere = k === s.length - 1
            const texte = `${libelleSemaine(x.debut, derniere)} : ${x.exercices} exercice${x.exercices > 1 ? 's' : ''}${r === null ? '' : `, ${r} % de réussite`}, ${x.minutes} min`
            return (
              <li key={x.debut} title={texte} aria-label={texte} className="flex flex-col items-center gap-1">
                <span className="text-[14px] font-semibold text-ink">{x.exercices}</span>
                <span className="flex w-full justify-center" style={{ height: HAUTEUR }} aria-hidden>
                  <span
                    className="mt-auto w-[60%] max-w-[44px] rounded-t-[4px] bg-accent"
                    style={{ height: x.exercices === 0 ? 2 : Math.max(4, Math.round((HAUTEUR * x.exercices) / max)) }}
                  />
                </span>
                <span className="text-center text-[14px] leading-[18px] text-ink-muted">{libelleSemaine(x.debut, derniere)}</span>
                <span className="text-center text-[14px] leading-[18px] text-ink-soft">
                  {r === null ? '–' : `${r} %`} · {x.minutes} min
                </span>
              </li>
            )
          })}
        </ol>
        <div className="flex flex-col gap-1.5 border-t border-divider pt-3">
          <h3 className="text-[15px] font-semibold text-ink">Ce qui résiste</h3>
          {resistent.length === 0 ? (
            <p className="text-[14px] text-ink-muted">Aucune compétence ne bloque sur les 4 dernières semaines.</p>
          ) : (
            <ul className="flex flex-col gap-1">
              {resistent.map((c) => (
                <li key={c.skillId} className="text-[14px] text-ink">
                  <span className="font-semibold">{getSkill(c.skillId)?.label ?? c.skillId}</span>
                  <span className="text-ink-muted">
                    {' '}
                    · {c.erreurs} erreurs sur {c.essais} essais
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </Card>
  )
}
