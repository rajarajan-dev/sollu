import { Pressable, View, Text, ScrollView } from 'react-native'
import { useState, useSyncExternalStore } from 'react'
import {
  backupLabel,
  restoreWarning,
  destination,
  fileSize,
  usageLabel,
  type VocabularyClient,
} from '@repo/shared/vocabulary'
import { TextField } from './TextField'
import { Button } from './Button'
import { PageHeader } from './AdminLayout'
export function Settings({ store }: { store: VocabularyClient }) {
  const {
    loading,
    error,
    busy,
    notice,
    migrationError,
    backups,
    backupError,
    backupNotice,
    operation,
  } = useSyncExternalStore(store.subscribe, store.snapshot)
  const data = store.storageData()
  const [history, setHistory] = useState(false)
  const [selected, select] = useState('')
  const chosen = backups.find((b) => b.id === selected)
  function cancelRestore() {
    setHistory(false)
    select('')
  }
  async function restore() {
    if (chosen && (await store.saveBackup(chosen))) cancelRestore()
  }
  const last = backups[0]
    ? 'Last backup ' + new Date(backups[0].createdAt).toLocaleString()
    : 'No backups yet'
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState(false)
  const [folder, setFolder] = useState('')
  const target = data ? destination(data.parent, folder) : ''
  const valid = !!target && target !== data?.directory
  function reset() {
    setEditing(false)
    setFolder('')
  }
  async function confirm() {
    if (await store.changeFolder(folder)) reset()
  }
  const explanation =
    'Choose a new or empty folder on the server. Pause direct edits until verification finishes. Originals will stay in place.'
  const confirmation = valid
    ? 'Copy and verify ' +
      data?.files +
      ' Markdown ' +
      (data?.files === 1 ? 'file' : 'files') +
      ' to ' +
      target
    : ''
  const issue = folder && !valid ? 'Enter a different folder name without slashes.' : undefined
  const toggle = open ? 'Hide details' : 'View details'
  const card = 'rounded-card border border-border bg-surface gap-3 p-5'
  const title = 'font-button text-lg text-ink'
  return (
    <ScrollView keyboardShouldPersistTaps="handled">
      <View className="gap-4 py-6">
        <PageHeader title="Settings" description="Manage local files and workspace preferences." />
        {error ? (
          <View className={card}>
            <Text accessibilityRole="alert" className="text-error">
              {error}
            </Text>
            <Button compact onPress={() => store.load()}>
              Retry
            </Button>
          </View>
        ) : loading || !data ? (
          <Text className="text-muted">Checking storage…</Text>
        ) : (
          <>
            <View className={card}>
              <Text className={title}>Storage directory</Text>
              <Text selectable className="font-field text-muted">
                {data.directory}
              </Text>
              {!editing ? (
                <Button
                  variant="outline"
                  fullWidth
                  disabled={busy || history}
                  onPress={() => setEditing(true)}
                >
                  Change folder
                </Button>
              ) : (
                <>
                  <Text className="font-field text-muted">{explanation}</Text>
                  <Text className="text-muted" selectable>
                    Parent folder · {data.parent}
                  </Text>
                  <TextField
                    label="Folder name"
                    value={folder}
                    disabled={busy}
                    autoCorrect={false}
                    autoCapitalize="none"
                    onChangeText={setFolder}
                    error={issue}
                  />
                  {!!confirmation && <Text className="text-ink">{confirmation}</Text>}
                  {!!migrationError && (
                    <Text accessibilityRole="alert" className="text-error">
                      {migrationError}
                    </Text>
                  )}
                  <Button fullWidth disabled={!valid || busy} onPress={confirm}>
                    {busy ? 'Copying and verifying…' : 'Copy and switch'}
                  </Button>
                  <Button fullWidth variant="outline" disabled={busy} onPress={reset}>
                    Cancel
                  </Button>
                </>
              )}
              {!!notice && !editing && (
                <Text accessibilityLiveRegion="polite" className="text-success">
                  {notice}
                </Text>
              )}
            </View>
            <View className={card}>
              <Text className={title}>Storage usage</Text>
              <Text className="font-field text-muted">{usageLabel(data)}</Text>
              <Button variant="outline" fullWidth onPress={() => setOpen(!open)}>
                {toggle}
              </Button>
              <Button
                variant="ghost"
                fullWidth
                disabled={busy}
                onPress={() => {
                  reset()
                  void store.load()
                }}
              >
                Refresh usage
              </Button>
              {open &&
                (data.files === 0 ? (
                  <Text className="text-muted">No Markdown files in the vocabulary folders.</Text>
                ) : (
                  <>
                    <Text className="font-button text-ink">By folder</Text>
                    {data.folders.map((f) => (
                      <Text key={f.name} className="text-muted">
                        {f.name} · {usageLabel(f)}
                      </Text>
                    ))}
                    <Text className="font-button text-ink">Largest Markdown files</Text>
                    {data.largest.map((f) => (
                      <Text key={f.name} className="text-muted">
                        {f.name} · {fileSize(f.bytes)}
                      </Text>
                    ))}
                  </>
                ))}
            </View>
            <View className={card}>
              <Text className={title}>Backups</Text>
              <Text className="font-field text-muted">{last}</Text>
              {!history ? (
                <>
                  <Button
                    fullWidth
                    variant="outline"
                    disabled={busy || editing || !backups.length}
                    onPress={() => setHistory(true)}
                  >
                    Restore
                  </Button>
                  <Button
                    fullWidth
                    variant="outline"
                    disabled={busy || editing}
                    onPress={() => store.saveBackup()}
                  >
                    {operation === 'backup' ? 'Backing up…' : 'Back up now'}
                  </Button>
                </>
              ) : (
                <>
                  <Text className="font-button text-ink">Choose a backup</Text>
                  {backups.map((b) => (
                    <Pressable
                      key={b.id}
                      accessibilityRole="radio"
                      accessibilityState={{ checked: b.id === selected }}
                      disabled={busy}
                      onPress={() => select(b.id)}
                      className="py-3"
                    >
                      <Text
                        className={b.id === selected ? 'font-button text-primary' : 'text-muted'}
                      >
                        {b.id === selected ? '● ' : '○ '}
                        {backupLabel(b)}
                      </Text>
                    </Pressable>
                  ))}
                  {!!chosen && <Text className="text-ink">{restoreWarning}</Text>}
                  <Button fullWidth disabled={busy || !chosen} onPress={restore}>
                    {operation === 'restore' ? 'Restoring…' : 'Confirm restore'}
                  </Button>
                  <Button fullWidth variant="outline" disabled={busy} onPress={cancelRestore}>
                    Cancel
                  </Button>
                </>
              )}
              {!!backupError && (
                <Text accessibilityRole="alert" className="text-error">
                  {backupError}
                </Text>
              )}
              {!!backupNotice && !history && (
                <Text accessibilityLiveRegion="polite" className="text-success">
                  {backupNotice}
                </Text>
              )}
            </View>
          </>
        )}
        <View className={card}>
          <Text className={title}>Cloud storage</Text>
          <Text className="text-muted">Sync across devices</Text>
          <Text className="text-ink font-button bg-background rounded-control py-3 text-center">
            Coming soon
          </Text>
        </View>
      </View>
    </ScrollView>
  )
}
