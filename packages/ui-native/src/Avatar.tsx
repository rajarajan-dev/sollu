import { View, Text } from 'react-native'
import { avatarInitials, type AvatarProps } from '@repo/shared'
export function Avatar(props: AvatarProps) {
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={props.name.trim() || 'Unknown user'}
      className="flex h-[48px] w-[48px] shrink-0 items-center justify-center self-start rounded-control bg-primary"
    >
      <Text className="font-button text-[16px] leading-[24px] text-surface">
        {avatarInitials(props)}
      </Text>
    </View>
  )
}
