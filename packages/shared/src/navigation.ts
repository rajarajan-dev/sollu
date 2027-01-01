import type { AvatarProps, SearchFieldProps } from './index'

export type NavigationEntry = { id: string; label: string; disabled?: boolean }
export type NavigationProps = {
  items: readonly NavigationEntry[]
  activeId: string
  onNavigate: (id: string) => void
}
export type WorkspaceHeaderProps = {
  workspace: string
  user: AvatarProps
  search?: Omit<SearchFieldProps, 'scope'>
  onOpenMenu?: () => void
}
export type PageHeaderProps<Node> = { title: string; description?: string; action?: Node }
export type AdminLayoutProps<Node> = NavigationProps &
  Omit<WorkspaceHeaderProps, 'onOpenMenu'> & { children: Node }
