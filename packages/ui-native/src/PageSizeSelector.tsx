import { View } from 'react-native'
import { type PageSizeSelectorProps, pageSizeOptions } from '@repo/shared'
import { Select } from './Select'
export function PageSizeSelector(props: PageSizeSelectorProps) {
  return (
    <View className="w-[156px]">
      <Select
        variant="filter"
        label="Rows per page"
        value={String(props.value)}
        disabled={props.disabled}
        options={pageSizeOptions(props)}
        onChange={(v) => props.onChange(Number(v))}
      />
    </View>
  )
}
