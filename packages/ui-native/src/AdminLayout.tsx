import { useState, type ReactNode } from 'react'
import { View, Text, Pressable, Modal, ScrollView, Keyboard } from 'react-native'
import type {
  AdminLayoutProps,
  NavigationProps,
  WorkspaceHeaderProps,
  PageHeaderProps,
} from '@repo/shared'
import { BrandLockup } from './BrandLockup'
import { SearchField } from './SearchField'
import { Avatar } from './Avatar'
import { Button } from './Button'

export function WorkspaceHeader({ workspace, user, search, onOpenMenu }: WorkspaceHeaderProps) {
  return (
    <View className="gap-3 bg-surface px-4 py-3">
      <View className="flex-row items-center gap-2">
        {onOpenMenu && (
          <Button variant="icon-only" icon="menu" label="Open navigation" onPress={onOpenMenu} />
        )}
        <View className="flex-1">
          <BrandLockup />
          <Text className="mt-1 font-field text-xs text-muted" numberOfLines={1}>
            {workspace}
          </Text>
        </View>
        <Avatar {...user} />
      </View>
      {search && <SearchField {...search} scope="workspace" />}
    </View>
  )
}

export function NavigationItem({
  label,
  active,
  disabled,
  onSelect,
}: {
  label: string
  active: boolean
  disabled?: boolean
  onSelect: () => void
}) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      accessibilityState={{ selected: active, disabled }}
      onPress={onSelect}
      className={
        'min-h-[48px] justify-center rounded-control px-5 py-2 active:bg-selected ' +
        (active ? 'bg-selected ' : '') +
        (disabled ? 'opacity-50' : '')
      }
    >
      <Text
        className={
          active ? 'text-primary font-button text-[16px]' : 'text-muted font-field text-[16px]'
        }
      >
        {label}
      </Text>
    </Pressable>
  )
}

export function Sidebar({ items, activeId, onNavigate }: NavigationProps) {
  return (
    <ScrollView className="flex-1 bg-surface" keyboardShouldPersistTaps="handled">
      <View className="gap-2 px-3 py-6">
        <Text accessibilityRole="header" className="px-4 text-xs font-button uppercase text-muted">
          Workspace
        </Text>
        {items.map((item) => (
          <NavigationItem
            key={item.id}
            label={item.label}
            disabled={item.disabled}
            active={activeId === item.id}
            onSelect={() => onNavigate(item.id)}
          />
        ))}
      </View>
    </ScrollView>
  )
}

export function PageHeader({ title, description, action }: PageHeaderProps<ReactNode>) {
  return (
    <View className="gap-4">
      <View className="gap-2">
        <Text
          accessibilityRole="header"
          className="font-button text-[28px] leading-[36px] text-ink"
        >
          {title}
        </Text>
        {!!description && <Text className="font-field text-[16px] text-muted">{description}</Text>}
      </View>
      {action}
    </View>
  )
}

export function AdminLayout({
  workspace,
  user,
  search,
  children,
  ...navigation
}: AdminLayoutProps<ReactNode>) {
  const [open, setOpen] = useState(false)
  const close = () => setOpen(false)
  return (
    <View className="flex-1 bg-background">
      <WorkspaceHeader
        workspace={workspace}
        user={user}
        search={search}
        onOpenMenu={() => {
          Keyboard.dismiss()
          setOpen(true)
        }}
      />
      <Modal visible={open} transparent animationType="fade" onRequestClose={close}>
        <View accessibilityViewIsModal onAccessibilityEscape={close} className="flex-1 bg-overlay">
          <Pressable accessible={false} className="absolute inset-0" onPress={close} />
          <View className="h-full w-[85%] max-w-[340px] bg-surface pt-4 pb-8">
            <View className="flex-row items-center justify-between px-4">
              <BrandLockup />
              <Button variant="icon-only" label="Close navigation" icon="close" onPress={close} />
            </View>
            <Sidebar
              {...navigation}
              onNavigate={(id) => {
                close()
                navigation.onNavigate(id)
              }}
            />
          </View>
        </View>
      </Modal>
      <View className="flex-1 px-4">{children}</View>
    </View>
  )
}
