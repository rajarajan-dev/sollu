import type { ReactNode } from 'react'
export type CardProps = {
  children: ReactNode
  variant?: 'outlined' | 'elevated'
  padding?: 'none' | 'normal' | 'roomy'
}
const paddingClasses = { none: '', normal: 'p-card-pad', roomy: 'p-card-pad sm:p-card-roomy' }
export function Card({ children, variant = 'outlined', padding = 'normal' }: CardProps) {
  const surface = variant === 'outlined' ? 'border border-border' : 'shadow-card'
  return (
    <div className={['w-full rounded-card bg-surface', surface, paddingClasses[padding]].join(' ')}>
      {children}
    </div>
  )
}
