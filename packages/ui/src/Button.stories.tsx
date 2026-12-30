import type { Meta, StoryObj } from '@storybook/react-vite'
import { ButtonView } from './Button'
import { variants, buttonStates, buttonSizes, type Variant, type PreviewState } from '@repo/shared'

const meta: Meta<typeof ButtonView> = {
  title: 'Buttons/Primary',
  component: ButtonView,
  args: { children: 'Save changes', size: 'medium' },
  argTypes: {
    size: { control: 'select', options: buttonSizes },
    variant: { control: 'select', options: variants.filter((v) => v !== 'icon-only') },
  },
}
export default meta
type Story = StoryObj<typeof ButtonView>
export const Default: Story = { args: { children: 'Save changes' } }
export const Hover: Story = { args: { children: 'Save changes', previewState: 'hover' } }
export const Pressed: Story = { args: { children: 'Save changes', previewState: 'pressed' } }
export const Focused: Story = { args: { children: 'Save changes', previewState: 'focused' } }
export const Disabled: Story = { args: { children: 'Save changes', disabled: true } }
export const Loading: Story = { args: { children: 'Save changes', loading: true } }
export const SignIn: Story = {
  args: { children: 'Sign in', size: 'large', fullWidth: true },
  render: (args) => (
    <div className="w-[min(384px,90vw)]">
      <ButtonView {...args} />
    </div>
  ),
}

function sample(variant: Variant, size: (typeof buttonSizes)[number], state: PreviewState) {
  const props = {
    size,
    disabled: state === 'disabled',
    loading: state === 'loading',
    previewState: state === 'default' ? undefined : state,
  }
  return variant === 'icon-only' ? (
    <ButtonView {...props} variant="icon-only" icon="plus" label="Add" />
  ) : (
    <ButtonView {...props} variant={variant}>
      {variant === 'destructive'
        ? 'Delete'
        : variant === 'text-link'
          ? 'View details'
          : 'Save changes'}
    </ButtonView>
  )
}

export const AllVariants: Story = {
  args: { children: 'Save changes' },
  render: () => (
    <main className="w-[94vw] space-y-10 py-8 font-button text-ink">
      {variants.map((variant) => (
        <section key={variant}>
          <h2 className="mb-4 text-xl capitalize">{variant}</h2>
          <div className="flex gap-6 overflow-x-auto p-2">
            {buttonStates.map((state) => (
              <div key={state} className="flex flex-col items-start gap-4">
                <span className="capitalize text-muted">{state}</span>
                {buttonSizes.map((size) => (
                  <div key={size}>{sample(variant, size, state)}</div>
                ))}
              </div>
            ))}
          </div>
        </section>
      ))}
    </main>
  ),
}
