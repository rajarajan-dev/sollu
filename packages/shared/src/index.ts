export const iconNames = [
  'search',
  'bookmark',
  'plus',
  'next',
  'back',
  'check',
  'close',
  'down',
  'sound',
  'upload',
  'loading',
  'menu',
  'expand',
  'book',
  'eye',
  'eye-off',
  'arrow-up',
  'arrow-down',
  'ellipsis',
] as const
export type IconName = (typeof iconNames)[number]
export type IconSize = 'small' | 'medium' | 'large'
export type IconProps = {
  name: IconName
  size?: IconSize
  color?: string
  /** Omit for decorative icons inside already labelled controls. */
  label?: string
}
export * from './button'
export * from './field'
export { demoAdminError } from './demoAdmin'
export * from './library'
export * from './filters'
export * from './presentation'
export * from './navigation'
