import { View } from 'react-native'
import type { ReactNode } from 'react'
export type CardProps = {
  children: ReactNode
  variant?: 'outlined' | 'elevated'
  padding?: 'none' | 'normal' | 'roomy'
}
const paddingClasses = { none: '', normal: 'p-card-pad', roomy: 'p-card-pad' }
export function Card({ children, variant = 'outlined', padding = 'normal' }: CardProps) {
  const surface = variant === 'outlined' ? 'border border-border' : 'shadow-card'
  return (
    <View
      className={['w-full rounded-card bg-surface', surface, paddingClasses[padding]].join(' ')}
    >
      {children}
    </View>
  )
}
