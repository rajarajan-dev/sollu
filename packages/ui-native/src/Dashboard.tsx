import { View, Text, ScrollView } from 'react-native'
import { useState, useEffect, useSyncExternalStore } from 'react'
import { metrics, dashboardDate, elapsed, type VocabularyClient } from '@repo/shared/vocabulary'
import { PageHeader } from './AdminLayout'
import { Button } from './Button'
import { Badge } from './Badge'
export function Dashboard({ store }: { store: VocabularyClient }) {
  const { loading, error } = useSyncExternalStore(store.subscribe, store.snapshot)
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 60000)
    return () => clearInterval(timer)
  }, [])
  const data = store.dashboardData()
  const date = data ? dashboardDate(data.lastSyncedAt) : undefined
  const lists = [
    ['added', 'Recently added'],
    ['modified', 'Recently modified'],
  ] as const
  return (
    <ScrollView>
      <View className="gap-5 py-6">
        <PageHeader
          title="Dashboard"
          description={date}
          action={
            <View className="flex-row flex-wrap gap-2">
              <Button
                compact
                size="medium"
                variant="outline"
                onPress={() => store.dispatch({ go: 'import' })}
              >
                Import files
              </Button>
              <Button compact size="medium" onPress={() => store.dispatch({ go: 'add' })}>
                + Add vocabulary
              </Button>
            </View>
          }
        />
        {error ? (
          <View>
            <Text accessibilityRole="alert" className="text-error">
              {error}
            </Text>
            <Button compact onPress={() => store.load()}>
              Retry
            </Button>
          </View>
        ) : loading || !data ? (
          <Text className="text-muted">Loading dashboard…</Text>
        ) : (
          <>
            <View className="gap-3">
              {[0, 2].map((start) => (
                <View key={start} className="flex-row gap-3">
                  {metrics.slice(start, start + 2).map(([key, label]) => (
                    <View
                      key={key}
                      className="flex-1 rounded-card border border-border bg-surface p-4 gap-4"
                    >
                      <Text className="font-field text-muted">{label}</Text>
                      <Text
                        adjustsFontSizeToFit
                        numberOfLines={1}
                        className={
                          'font-button text-2xl ' + (key === 'total' ? 'text-primary' : 'text-ink')
                        }
                      >
                        {data[key].toLocaleString('en-US')}
                      </Text>
                    </View>
                  ))}
                </View>
              ))}
            </View>
            {lists.map(([key, title]) => (
              <View key={key} className="gap-5 rounded-card border border-border bg-surface p-5">
                <Text accessibilityRole="header" className="font-button text-xl text-ink">
                  {title}
                </Text>
                {!data[key].length && (
                  <Text className="text-muted">
                    {key === 'added' ? 'No vocabulary added yet.' : 'No changes yet.'}
                  </Text>
                )}
                {data[key].map((row) => (
                  <View key={row.id} className="flex-row items-center gap-3">
                    <View className="flex-1 gap-1">
                      <Text className="font-button text-base text-ink">{row.word}</Text>
                      <Text className="font-field text-sm text-muted">{elapsed(row.at, now)}</Text>
                    </View>
                    <View>
                      <Badge status={row.status} />
                    </View>
                  </View>
                ))}
              </View>
            ))}
          </>
        )}
      </View>
    </ScrollView>
  )
}
