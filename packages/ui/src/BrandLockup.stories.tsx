import type { Meta, StoryObj } from '@storybook/react-vite'
import { BrandLockup } from './BrandLockup'
export default { title: 'Foundations/Brand', component: BrandLockup } satisfies Meta<
  typeof BrandLockup
>
export const Sollu: StoryObj<typeof BrandLockup> = {
  render: () => (
    <div className="w-[min(90vw,480px)]">
      <BrandLockup />
    </div>
  ),
}
