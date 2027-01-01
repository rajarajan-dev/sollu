import { avatarInitials, type AvatarProps } from '@repo/shared'
export function Avatar(props: AvatarProps) {
  return (
    <div
      role="img"
      aria-label={props.name.trim() || 'Unknown user'}
      className="inline-flex h-[48px] w-[48px] shrink-0 items-center justify-center self-start rounded-control bg-primary"
    >
      <span className="font-button font-action text-[16px] leading-[24px] text-surface">
        {avatarInitials(props)}
      </span>
    </div>
  )
}
