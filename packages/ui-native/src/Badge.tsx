import { View, Text } from 'react-native'
import { reviewBadges, type BadgeProps } from '@repo/shared'
export function Badge({ status }: BadgeProps) {
  const badge = reviewBadges[status]
  return (
    <View
      className={
        'min-h-[30px] min-w-[104px] self-start justify-center rounded-control px-[16px] py-[6px] ' +
        badge.surface
      }
    >
      <Text className={'font-button text-[12px] leading-[18px] ' + badge.text}>{badge.label}</Text>
    </View>
  )
}
