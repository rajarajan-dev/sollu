import { View } from 'react-native'
import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-native'
import { Pagination } from './Pagination'
import type { PaginationProps } from '@repo/shared'
function Example(props: PaginationProps) {
  const [page, setPage] = useState(props.page)
  const [size, setSize] = useState(props.pageSize)
  return (
    <Pagination
      {...props}
      page={page}
      pageSize={size}
      onPageChange={(n) => {
        setPage(n)
        props.onPageChange?.(n)
      }}
      onPageSizeChange={(n) => {
        setPage(1)
        setSize(n)
        props.onPageSizeChange?.(n)
      }}
    />
  )
}
const meta: Meta<typeof Pagination> = {
  title: 'Data Display/Pagination',
  component: Pagination,
  args: { page: 1, pageSize: 8, total: 86420 },
  argTypes: {
    page: { control: { type: 'number', min: 1, step: 1 } },
    pageSize: { control: { type: 'number', min: 1, step: 1 } },
    total: { control: { type: 'number', min: 0, step: 1 } },
  },
  render: (args) => (
    <View className="flex-1 justify-center bg-surface px-4">
      <Example key={[args.page, args.pageSize, args.total].join('-')} {...args} />
    </View>
  ),
}
export default meta
type Story = StoryObj<typeof Pagination>
export const FirstPage: Story = {}
export const MiddlePage: Story = { args: { page: 52 } }
export const LastPage: Story = { args: { page: 10803 } }
export const SinglePage: Story = { args: { total: 5 } }
export const Empty: Story = { args: { total: 0 } }
export const Disabled: Story = { args: { disabled: true } }
