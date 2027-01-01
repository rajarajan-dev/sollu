import { useState, useSyncExternalStore } from 'react'
import { Pressable, View, ScrollView, Text } from 'react-native'
import { getDocumentAsync } from 'expo-document-picker'
import { File } from 'expo-file-system'
import type { VocabularyClient } from '@repo/shared/vocabulary'
import { Button } from './Button'
import { PageHeader } from './AdminLayout'

export function ImportFiles({ store }: { store: VocabularyClient }) {
  const { busy, batch, error, notice } = useSyncExternalStore(store.subscribe, store.snapshot)
  const summary = store.importSummary()
  const [failure, setFailure] = useState('')
  async function choose() {
    setFailure('')
    try {
      const result = await getDocumentAsync({ multiple: true, copyToCacheDirectory: true })
      if (!result.canceled)
        await store.selectFiles(
          result.assets.map(({ name, size, uri }) => ({
            name,
            size,
            text: () => new File(uri).text(),
          }))
        )
    } catch {
      setFailure('Could not open files. Try choosing them again.')
    }
  }
  return (
    <ScrollView>
      <View className="gap-4 py-6">
        <PageHeader
          title="Import Files"
          description="Add one or more Markdown files to your library."
        />
        <View className="rounded-card border border-border bg-surface p-4">
          <View className="items-center rounded-control bg-selected px-3 py-8 gap-4">
            <Text className="font-button text-xl text-ink">Select Markdown files</Text>
            <Text className="text-center text-muted font-field">
              Choose one or more .md files from your device
            </Text>
            <Button disabled={busy} onPress={choose}>
              Choose files
            </Button>
          </View>
        </View>
        <View className="gap-4 rounded-card border border-border bg-surface p-5">
          {notice ? (
            <>
              <Text className="font-button text-ink">{notice}</Text>
              <Button fullWidth onPress={() => store.dispatch({ go: 'review' })}>
                Review Queue
              </Button>
            </>
          ) : (
            <>
              <Text className="text-xl text-ink font-button">{summary.selected}</Text>
              <Text className="text-base font-button text-ink">{summary.duplicateCount}</Text>
              {!!summary.names && <Text className="font-field text-muted">{summary.names}</Text>}
              <View accessibilityRole="radiogroup">
                {['Skip duplicates', 'Replace existing files'].map((label, i) => (
                  <Pressable
                    key={label}
                    disabled={busy}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: batch.replace === !!i }}
                    className="min-h-11 flex-row items-center gap-3"
                    onPress={() => store.setReplace(!!i)}
                  >
                    <View
                      className={
                        'h-4 w-4 rounded-full border-2 border-primary ' +
                        (batch.replace === !!i ? 'bg-primary' : '')
                      }
                    />
                    <Text className="text-primary font-button text-base">{label}</Text>
                  </Pressable>
                ))}
              </View>
              {summary.repeated && (
                <Text className="text-muted">
                  Only the first file for each word in this batch is used.
                </Text>
              )}
              <Text accessibilityLiveRegion="polite" className="text-muted">
                {batch.progress || 'Imports go to the Review Queue for approval.'}
              </Text>
              <Button fullWidth disabled={summary.disabled} onPress={store.importFiles}>
                {summary.action}
              </Button>
            </>
          )}
          {!!(failure || error || batch.errors.length) && (
            <Text accessibilityRole="alert" className="text-error">
              {[failure, error, ...batch.errors].filter(Boolean).join('\n')}
            </Text>
          )}
        </View>
      </View>
    </ScrollView>
  )
}
