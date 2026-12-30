import { View, Text } from 'react-native'
export function BrandLockup() {
  return (
    <View className="flex flex-row items-center gap-3">
      <View className="flex h-brand-mark w-brand-mark items-center justify-center rounded-control bg-primary">
        <Text
          accessible={false}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          className="font-button text-brand-mark text-surface"
        >
          S
        </Text>
      </View>
      <Text className="font-button text-brand-name text-ink">Sollu</Text>
    </View>
  )
}
