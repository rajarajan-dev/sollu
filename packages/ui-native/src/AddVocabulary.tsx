import { useState, useSyncExternalStore, useEffect } from 'react'
import {
  Alert,
  View,
  Text,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  Keyboard,
  ScrollView,
} from 'react-native'
import {
  identify,
  isDirty,
  sections,
  type Draft,
  type AddProps,
  type Screen,
} from '@repo/shared/editor'
import { VocabularyClient, type WorkspaceProps } from '@repo/shared/vocabulary'
import { MarkdownEditor } from './MarkdownEditor'
import { AdminLayout, PageHeader } from './AdminLayout'
import { Button } from './Button'

export function AddVocabulary({
  value,
  onChange,
  onCancel,
  busy,
  onSave,
  onApprove,
  dirty,
  notice,
  error,
  name,
  onName,
}: AddProps) {
  const { word, filename } = identify(value, name)
  const automatic = identify(value).word
  const title = word || 'Add Vocabulary'
  const status = filename + (dirty ? '  •  Unsaved changes' : '')
  const [typing, setTyping] = useState(false)
  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', () => setTyping(true))
    const hide = Keyboard.addListener('keyboardDidHide', () => setTyping(false))
    return () => {
      show.remove()
      hide.remove()
    }
  }, [])
  return (
    <View className="flex-1 gap-2 py-2">
      {!typing && (
        <Text
          accessibilityRole="header"
          numberOfLines={1}
          className="font-button text-[26px] leading-8 text-ink"
        >
          {title}
        </Text>
      )}
      {!automatic ? (
        <View className="flex-row items-center gap-3">
          <TextInput
            accessibilityLabel="Word name"
            editable={!busy}
            value={name}
            placeholder="Word name"
            onChangeText={onName}
            className="h-11 flex-1 font-field text-[16px] text-ink"
          />
          <Text numberOfLines={1} className="flex-1 font-field text-muted">
            {filename || 'filename.md'}
          </Text>
        </View>
      ) : (
        !typing && (
          <Text numberOfLines={1} className="font-field text-muted">
            {status}
          </Text>
        )
      )}
      {!!(error || notice) && (
        <Text accessibilityLiveRegion="polite" className={error ? 'text-error' : 'text-success'}>
          {error || notice}
        </Text>
      )}
      <MarkdownEditor readOnly={busy} value={value} onChange={onChange} />
      <View className="flex-row justify-between gap-2">
        <Button compact size="medium" variant="outline" disabled={busy} onPress={onCancel}>
          Cancel
        </Button>
        <Button compact size="medium" variant="outline" disabled={busy} onPress={onSave}>
          Save
        </Button>
        <Button compact size="medium" disabled={busy} onPress={onApprove}>
          Approve
        </Button>
      </View>
    </View>
  )
}

export function VocabularyWorkspace({ initial, client }: WorkspaceProps) {
  const [preview] = useState(() => new VocabularyClient(undefined, initial))
  const store = client ?? preview
  const s = useSyncExternalStore(store.subscribe, store.snapshot)
  const { dispatch, search: setQuery } = store
  const { query } = s
  const dirty = isDirty(s)
  function go(page: Screen | 'logout', draft?: Draft, search = '') {
    if (s.busy) return
    const leave = () => (page === 'logout' ? store.logout() : dispatch({ go: page, draft }, search))
    if (!dirty) return leave()
    Alert.alert('Discard unsaved changes?', 'Your last saved version will be kept.', [
      { text: 'Keep editing', style: 'cancel' },
      { text: 'Discard', style: 'destructive', onPress: leave },
    ])
  }
  const review = s.page === 'review'
  const data = review ? s.pending : s.published
  const rows = s.loading
    ? []
    : client
      ? data
      : data.filter((d) => (d.name + ' ' + d.text).toLowerCase().includes(query.toLowerCase()))
  const header = (
    <PageHeader
      title={review ? 'Review Queue' : 'Vocabulary Library'}
      description={
        client
          ? s.loading
            ? 'Loading…'
            : s.total === 1
              ? '1 entry'
              : s.total + ' entries'
          : 'Local preview · Entries clear on reload'
      }
      action={
        <Button fullWidth icon="plus" onPress={() => go('add')}>
          Add vocabulary
        </Button>
      }
    />
  )
  const editor = (
    <AddVocabulary
      busy={s.busy}
      value={s.draft.text}
      name={s.draft.name}
      onName={(name) => dispatch({ edit: { name } })}
      onChange={(text) => dispatch({ edit: { text } })}
      onCancel={() => go(s.saved.id || s.pending.includes(s.saved) ? 'review' : 'library')}
      onApprove={() => dispatch({ commit: 'approve' })}
      onSave={() => dispatch({ commit: 'save' })}
      dirty={dirty}
      notice={client ? s.notice : s.notice ? s.notice + ' · Session only' : ''}
      error={s.error}
    />
  )
  const list = (
    <ScrollView keyboardShouldPersistTaps="handled">
      <View className="gap-4 py-6">
        {header}
        {!!s.error && (
          <Text accessibilityRole="alert" className="text-error">
            {s.error}
          </Text>
        )}
        {client && (
          <View className="flex-row flex-wrap gap-2">
            {s.pageNumber > 1 && (
              <Button
                compact
                disabled={s.loading || s.busy}
                onPress={() => store.load(s.pageNumber - 1)}
              >
                Previous
              </Button>
            )}
            <Button
              compact
              variant="outline"
              disabled={s.loading || s.busy}
              onPress={() => store.load()}
            >
              Refresh
            </Button>
            {store.next && (
              <Button
                compact
                disabled={s.loading || s.busy}
                onPress={() => store.load(s.pageNumber + 1)}
              >
                Next
              </Button>
            )}
          </View>
        )}
        {!!s.notice && <Text className="text-success">{s.notice}</Text>}
        {!s.loading && !s.error && !rows.length && (
          <Text className="font-field text-muted">
            {query ? 'No matches' : review ? 'No pending entries' : 'No approved entries'}
          </Text>
        )}
        {rows.map((d) => {
          const info = d.filename
            ? { word: d.name, filename: d.filename }
            : identify(d.text, d.name)
          return (
            <View key={info.filename} className="rounded-control bg-surface p-4">
              {review ? (
                <Button variant="ghost" fullWidth onPress={() => go('add', d)}>
                  {info.word}
                </Button>
              ) : (
                <Text className="font-button text-ink">{info.word}</Text>
              )}
              <Text className="text-muted">{info.filename}</Text>
            </View>
          )
        })}
      </View>
    </ScrollView>
  )
  return (
    <KeyboardAvoidingView
      className="flex-1"
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <AdminLayout
        workspace="Local workspace"
        user={{ name: s.account || 'Raja Abathsagayam' }}
        items={client ? [...sections, { id: 'logout', label: 'Sign out' }] : sections}
        activeId={s.page}
        onNavigate={(id) => {
          if (id !== s.page) go(id as Screen | 'logout')
        }}
        search={
          s.page === 'add'
            ? undefined
            : {
                value: query,
                onChange: setQuery,
                onSearch: () => {
                  if (!s.busy) store.load(1)
                },
              }
        }
      >
        {!!s.warning && (
          <View>
            <Text className="text-error">{s.warning}</Text>
            <Button compact onPress={store.retrySync}>
              Retry file sync
            </Button>
          </View>
        )}
        {s.page === 'add' ? editor : list}
      </AdminLayout>
    </KeyboardAvoidingView>
  )
}
