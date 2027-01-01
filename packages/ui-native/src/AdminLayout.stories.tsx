import { useState } from 'react'
import { View, ScrollView } from 'react-native'
import type { Meta, StoryObj } from '@storybook/react-native'
import { AdminLayout, WorkspaceHeader, Sidebar, NavigationItem, PageHeader } from './AdminLayout'
import { Button } from './Button'
import { destinations, workspaceDemo } from '../../shared/src/navigation.fixture'

function Example({
  initial = 'library',
  part = 'layout',
}: {
  initial?: string
  part?: 'layout' | 'sidebar' | 'header' | 'page' | 'items'
}) {
  const [activeId, navigate] = useState(initial)
  const [value, onChange] = useState('')
  const [query, setQuery] = useState('')
  function onNavigate(id: string) {
    navigate(id)
    setQuery('')
    onChange('')
  }
  const navigation = { activeId, onNavigate, items: destinations }
  const search = { value, onChange, onSearch: setQuery }
  const library = activeId === 'library'
  const title = destinations.find((item) => item.id === activeId)?.label ?? ''
  const page = (
    <PageHeader
      title={query ? 'Search results' : title}
      description={
        query
          ? 'Workspace search for “' + query + '”'
          : library
            ? '86,420 words in your local collection'
            : undefined
      }
      action={
        library && !query ? (
          <Button icon="plus" fullWidth onPress={() => onNavigate('add')}>
            Add vocabulary
          </Button>
        ) : undefined
      }
    />
  )
  if (part === 'header') return <WorkspaceHeader {...workspaceDemo} search={search} />
  if (part === 'sidebar')
    return (
      <View className="flex-1">
        <Sidebar {...navigation} />
      </View>
    )
  if (part === 'items')
    return (
      <View className="w-[240px] gap-2 bg-surface p-3">
        {destinations.slice(0, 3).map((item, i) => (
          <NavigationItem
            key={item.id}
            label={item.label}
            active={activeId === item.id}
            disabled={i === 2}
            onSelect={() => onNavigate(item.id)}
          />
        ))}
      </View>
    )
  if (part === 'page') return <View className="bg-background p-4">{page}</View>
  return (
    <AdminLayout {...workspaceDemo} {...navigation} search={search}>
      <ScrollView>
        <View className="py-6">{page}</View>
      </ScrollView>
    </AdminLayout>
  )
}
const meta: Meta<typeof Example> = {
  title: 'Layout/Admin Layout',
  component: Example,
  parameters: { layout: 'fullscreen' },
}
export default meta
type Story = StoryObj<typeof Example>
export const VocabularyLibrary: Story = {}
export const Dashboard: Story = { args: { initial: 'dashboard' } }
export const WorkspaceHeaderPreview: Story = { name: 'Workspace Header', args: { part: 'header' } }
export const SidebarPreview: Story = { name: 'Sidebar', args: { part: 'sidebar' } }
export const NavigationItems: Story = { args: { part: 'items' } }
export const PageHeaderPreview: Story = { name: 'Page Header', args: { part: 'page' } }
