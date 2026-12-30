import { View } from 'react-native'
import type { Meta, StoryObj } from '@storybook/react-native'
import { BrandLockup } from './BrandLockup'
export default { title: 'Foundations/Brand', component: BrandLockup } satisfies Meta<
  typeof BrandLockup
>
export const Sollu: StoryObj<typeof BrandLockup> = {
  render: () => (
    <View className="flex-1 justify-center bg-background px-4">
      <BrandLockup />
    </View>
  ),
}
