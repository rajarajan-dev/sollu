import { Modal, Pressable, ScrollView, View, Text } from 'react-native'
import type { ActionMenuProps } from '@repo/shared'
import colors from '@repo/shared/design/colors.json'
import { Icon } from './Icon'

type Props = Pick<ActionMenuProps, 'label' | 'actions' | 'onAction'> & {
  selected?: string
  onClose: () => void
}
export function ChoiceSheet({ label, actions, selected, onClose, onAction }: Props) {
  return (
    <Modal transparent visible animationType="slide" onRequestClose={onClose}>
      <View className="flex-1 justify-end bg-overlay" accessibilityViewIsModal>
        <Pressable accessible={false} onPress={onClose} className="absolute inset-0" />
        <View className="max-h-[80%] rounded-t-card bg-surface px-4 pb-12 pt-3">
          <View className="flex-row items-center justify-between border-b border-border">
            <Text
              accessibilityRole="header"
              className="flex-1 font-button text-brand-name text-ink"
            >
              {label}
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close"
              onPress={onClose}
              className="h-control-md w-control-md items-center justify-center"
            >
              <Icon name="close" />
            </Pressable>
          </View>
          <ScrollView keyboardShouldPersistTaps="handled">
            {actions.map((a) => {
              const active = selected === a.value
              return (
                <Pressable
                  key={a.value}
                  disabled={a.disabled}
                  accessibilityRole={selected === undefined ? 'button' : 'radio'}
                  accessibilityState={
                    selected === undefined
                      ? { disabled: a.disabled }
                      : { disabled: a.disabled, checked: active }
                  }
                  onPress={() => {
                    onClose()
                    onAction(a.value)
                  }}
                  className={
                    'min-h-control-lg flex-row items-center rounded-control px-3 active:bg-selected ' +
                    (active ? 'bg-selected ' : '') +
                    (a.disabled ? 'opacity-50' : '')
                  }
                >
                  <Text
                    className={
                      'flex-1 font-field text-[16px] ' +
                      (a.destructive ? 'text-error' : active ? 'text-primary' : 'text-ink')
                    }
                  >
                    {a.label}
                  </Text>
                  {active && <Icon name="check" color={colors.primary} />}
                </Pressable>
              )
            })}
          </ScrollView>
        </View>
      </View>
    </Modal>
  )
}
