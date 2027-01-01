import { reviewBadges, type BadgeProps } from '@repo/shared'
export function Badge({ status }: BadgeProps) {
  const badge = reviewBadges[status]
  return (
    <span
      className={
        'inline-flex min-h-[30px] min-w-[104px] self-start items-center rounded-control px-[16px] py-[6px] ' +
        badge.surface
      }
    >
      <span className={'font-button font-action text-[12px] leading-[18px] ' + badge.text}>
        {badge.label}
      </span>
    </span>
  )
}
