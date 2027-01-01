import { Text, View, ScrollView, Pressable } from 'react-native'
import { useEffect, useState, useSyncExternalStore } from 'react'
import { info } from '@repo/shared/catalog'
import type { Draft } from '@repo/shared/editor'
import type { VocabularyClient } from '@repo/shared/vocabulary'
import { Button } from './Button'
import { Checkbox } from './Checkbox'
import { Badge } from './Badge'
import { PageHeader } from './AdminLayout'
import { MarkdownPreview } from './MarkdownEditor'
import { Pagination } from './Pagination'

export function ReviewQueue({ store }: { store: VocabularyClient }) {
  const s = useSyncExternalStore(store.subscribe, store.snapshot)
  const { rows, total } = store.queue()
  const [focus, setFocus] = useState('')
  const [detail, setDetail] = useState<Draft>()
  const [failure, setFailure] = useState('')
  const active = rows.find((d) => info(d).id === focus) ?? rows[0]
  const disabled = s.loading || s.busy
  useEffect(() => {
    let live = true
    setDetail(undefined)
    setFailure('')
    if (active && !s.loading)
      store.reviewDetail(active).then(
        (d) => {
          if (live) setDetail(d)
        },
        (e) => {
          if (live) setFailure(e.message)
        }
      )
    return () => {
      live = false
    }
  }, [store, active, s.loading])
  const ready =
    active && detail && info(detail).id === info(active).id && detail.version === active.version
  const count =
    total.toLocaleString('en-US') + (total === 1 ? ' pending entry' : ' pending entries')
  const message = s.loading
    ? 'Loading queue…'
    : s.error || (!rows.length ? (s.query ? 'No matching entries' : 'No pending entries') : '')
  const pagination =
    total > s.filters.pageSize ? (
      <Pagination
        page={s.pageNumber}
        total={total}
        pageSize={s.filters.pageSize}
        disabled={disabled}
        onPageChange={(page) => {
          setFocus('')
          store.load(page)
        }}
      />
    ) : null
  const title = 'Approve selected (' + s.checked.length + ')'

  const [reading, setReading] = useState(false)
  if (reading && active && !message)
    return (
      <View className="flex-1 gap-3 py-4">
        <View className="flex-row items-center justify-between">
          <Button compact variant="ghost" onPress={() => setReading(false)}>
            Back to queue
          </Button>
          <Badge status="pending" />
        </View>
        <Text className="text-muted font-field">{info(active).filename}</Text>
        {failure ? (
          <View>
            <Text className="text-error">{failure}</Text>
            <Button compact onPress={() => store.load()}>
              Refresh
            </Button>
          </View>
        ) : ready ? (
          <View className="flex-1 rounded-card border border-border bg-surface">
            {!/^#\s/m.test(detail.text) && (
              <Text className="font-button text-ink text-2xl p-4">{detail.name}</Text>
            )}
            <MarkdownPreview key={info(active).id} value={detail.text} />
          </View>
        ) : (
          <Text>Loading entry…</Text>
        )}
        <View className="flex-row gap-3">
          <View className="flex-1">
            <Button
              fullWidth
              variant="outline"
              disabled={!ready || disabled}
              onPress={() => store.open(active, 'edit')}
            >
              Edit
            </Button>
          </View>
          <View className="flex-1">
            <Button
              fullWidth
              disabled={!ready || disabled}
              onPress={() => {
                setReading(false)
                store.approveReview(active)
              }}
            >
              Approve
            </Button>
          </View>
        </View>
      </View>
    )
  return (
    <ScrollView keyboardShouldPersistTaps="handled">
      <View className="gap-4 py-6">
        <PageHeader
          title="Review Queue"
          description={count}
          action={
            <Button
              fullWidth
              disabled={!s.checked.length || disabled}
              onPress={() => store.approveReview()}
            >
              {title}
            </Button>
          }
        />
        {!!s.notice && (
          <Text accessibilityLiveRegion="polite" className="text-success">
            {s.notice}
          </Text>
        )}
        {!!s.reviewError && (
          <Text accessibilityRole="alert" className="text-error">
            {s.reviewError}
          </Text>
        )}
        {message ? (
          <View>
            <Text className="text-muted">{message}</Text>
            {!!s.error && (
              <Button compact onPress={() => store.load()}>
                Retry
              </Button>
            )}
          </View>
        ) : (
          <View className="gap-2 p-2 rounded-card border border-border bg-surface">
            {rows.map((d) => {
              const { id, word, filename } = info(d)
              return (
                <View
                  key={id}
                  className={
                    'flex-row items-start rounded-control py-2 ' +
                    (id === focus ? 'bg-selected' : '')
                  }
                >
                  <Checkbox
                    label={'Select ' + word}
                    hideLabel
                    disabled={disabled}
                    checked={s.checked.some((c) => info(c).id === id && c.version === d.version)}
                    onCheckedChange={(v) => store.toggleReview(d, v)}
                  />
                  <Pressable
                    accessibilityRole="button"
                    disabled={disabled}
                    onPress={() => {
                      setFocus(id)
                      setReading(true)
                    }}
                    className="flex-1 gap-1 py-2"
                  >
                    <Text className="text-ink text-[17px] font-button">{word}</Text>
                    <Text className="font-field text-muted text-field">{filename}</Text>
                  </Pressable>
                </View>
              )
            })}
            {pagination}
          </View>
        )}
      </View>
    </ScrollView>
  )
}
