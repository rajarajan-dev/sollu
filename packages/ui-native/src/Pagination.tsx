import { View, Text, Pressable } from 'react-native'
import { pageInfo, type PaginationProps } from '@repo/shared'
import colors from '@repo/shared/design/colors.json'
import { PageSizeSelector } from './PageSizeSelector'
import { Icon } from './Icon'
export function Pagination(props: PaginationProps) {
  const { current, count, range } = pageInfo(props)
  const { pageSize, onPageChange, onPageSizeChange, sizes, disabled } = props
  function arrow(next: boolean) {
    const blocked = !!disabled || (next ? current === count : current === 1)
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={next ? 'Next page' : 'Previous page'}
        disabled={blocked}
        accessibilityState={{ disabled: blocked }}
        className="h-control-md w-control-md items-center justify-center rounded-control active:bg-selected"
        onPress={() => onPageChange(current + (next ? 1 : -1))}
      >
        <Icon name={next ? 'next' : 'back'} color={blocked ? colors.disabled : colors.primary} />
      </Pressable>
    )
  }
  return (
    <View className="w-full gap-2 py-3">
      <View className="flex-row flex-wrap items-center justify-between gap-2">
        <Text accessibilityLiveRegion="polite" className="font-field text-field text-muted">
          {range}
        </Text>
        {onPageSizeChange && (
          <PageSizeSelector
            sizes={sizes}
            value={pageSize}
            disabled={disabled}
            onChange={onPageSizeChange}
          />
        )}
      </View>
      <View className="flex-row items-center justify-center gap-3">
        {arrow(false)}
        <Text className="font-button text-field-label text-ink">
          Page {current.toLocaleString('en-US')} of {count.toLocaleString('en-US')}
        </Text>
        {arrow(true)}
      </View>
    </View>
  )
}
