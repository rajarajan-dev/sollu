import { useState } from 'react'
import { Pressable, Keyboard } from 'react-native'
import { type ActionMenuProps } from '@repo/shared'
import colors from '@repo/shared/design/colors.json'
import { ChoiceSheet } from './ChoiceSheet'
import { Icon } from './Icon'
export function ActionMenu({ label, actions, onAction, disabled }: ActionMenuProps) {
  const [open, setOpen] = useState(false)
  const blocked = disabled || actions.every((a) => a.disabled)
  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ disabled: blocked, expanded: open }}
        disabled={blocked}
        onPress={() => {
          Keyboard.dismiss()
          setOpen(true)
        }}
        className={
          'h-control-md w-control-md items-center justify-center rounded-control active:bg-selected ' +
          (blocked ? 'opacity-50' : '')
        }
      >
        <Icon name="ellipsis" color={colors.primary} />
      </Pressable>
      {open && !blocked && (
        <ChoiceSheet
          label={label}
          actions={actions}
          onAction={onAction}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  )
}
