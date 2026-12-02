import { forwardRef, type ButtonHTMLAttributes } from 'react'
import { Link, type LinkProps } from 'react-router-dom'

import { cn } from '@/lib/cn'

// Boutons du design system (maquette 1a).
// Hauteur minimale 44px sur toutes les variantes : le public commence a 6 ans,
// on ne descend jamais sous la cible tactile recommandee.

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'dark' | 'hero' | 'disabled'
export type ButtonSize = 'sm' | 'md' | 'lg'

const VARIANTS: Record<ButtonVariant, string> = {
  primary: 'bg-accent text-on-accent hover:bg-accent-600 active:bg-accent-700',
  secondary: 'bg-surface border border-line text-ink hover:bg-muted',
  ghost: 'bg-transparent text-ink-muted hover:bg-muted',
  dark: 'bg-ink text-on-ink hover:bg-ink-soft',
  // Bouton principal d'un bandeau (fond hero) : sa couleur change avec l'ambiance.
  hero: 'bg-hero-btn text-on-hero-btn hover:bg-hero-btn/90 active:bg-hero-btn/80',
  disabled: 'bg-muted text-ink-faint cursor-not-allowed',
}

const SIZES: Record<ButtonSize, string> = {
  // Trois roles, trois hauteurs (decision du 2 decembre 2026) : compact 44,
  // standard 48, principal 56. Une hauteur minimale et non fixe : le texte du
  // telephone peut grandir de 20 % (MainActivity), un libelle coupe serait
  // pire qu'un bouton plus haut ; on ecrit donc des libelles courts, qui
  // tiennent sur une ligne a 120 %.
  // Arrondi de l'ambiance (--radius-btn, themes.css) : 10, 12 et 14 px en
  // Racine clair, plus rond en Vif et colore.
  sm: 'min-h-btn-compact px-4 text-petit rounded-[calc(var(--radius-btn)-2px)]',
  md: 'min-h-btn-standard px-5 text-corps rounded-btn',
  lg: 'min-h-btn-principal px-7 text-corps rounded-[calc(var(--radius-btn)+2px)]',
}

const BASE =
  'inline-flex items-center justify-center gap-2 font-semibold leading-none transition-colors disabled:cursor-not-allowed disabled:opacity-60'

interface CommonProps {
  variant?: ButtonVariant
  size?: ButtonSize
  fullWidth?: boolean
}

export type ButtonProps = CommonProps & ButtonHTMLAttributes<HTMLButtonElement>

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'primary', size = 'md', fullWidth, className, type = 'button', ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      className={cn(BASE, VARIANTS[variant], SIZES[size], fullWidth && 'w-full', className)}
      {...props}
    />
  )
})

export type ButtonLinkProps = CommonProps & LinkProps

/** Meme apparence, mais c'est une navigation : le lien reste un lien. */
export function ButtonLink({
  variant = 'primary',
  size = 'md',
  fullWidth,
  className,
  ...props
}: ButtonLinkProps) {
  return (
    <Link
      className={cn(BASE, VARIANTS[variant], SIZES[size], fullWidth && 'w-full', className)}
      {...props}
    />
  )
}
