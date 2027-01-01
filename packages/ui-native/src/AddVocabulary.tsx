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
import { Settings } from './Settings'
import { Dashboard } from './Dashboard'
import { ImportFiles } from './ImportFiles'
import { ReviewQueue } from './ReviewQueue'
import { VocabularyLibrary } from './VocabularyLibrary'
import { Select } from './Select'
import { samplePage, partOptions, info } from '@repo/shared/catalog'
import { MarkdownPreview, MarkdownEditor } from './MarkdownEditor'
import { AdminLayout, PageHeader } from './AdminLayout'
import { Button } from './Button'

export function AddVocabulary({
  value,
  onChange,
  onCancel,
  busy,
  onDraft,
  onSave,
  onApprove,
  dirty,
  notice,
  error,
  name,
  onName,
  part,
  onPart,
}: AddProps) {
  const { word, filename } = identify(value, name)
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
      <View className="flex-row items-center gap-2">
        <Text className="font-field text-sm text-muted">Word name</Text>
        <TextInput
          accessibilityLabel="Word name"
          editable={!busy}
          value={name}
          placeholder="Word name"
          onChangeText={onName}
          className="h-11 flex-1 rounded-control border border-border bg-surface px-3 font-field text-[16px] text-ink"
        />
      </View>
      {!typing && (
        <Text numberOfLines={1} className="font-field text-muted">
          {filename ? status : 'filename.md'}
        </Text>
      )}
      {!!(error || notice) && (
        <Text accessibilityLiveRegion="polite" className={error ? 'text-error' : 'text-success'}>
          {error || notice}
        </Text>
      )}
      {onPart && (
        <View className="w-full">
          <Select
            variant="filter"
            disabled={busy}
            label="Part of speech"
            options={partOptions}
            value={part ?? ''}
            onChange={onPart}
          />
        </View>
      )}
      <MarkdownEditor readOnly={busy} value={value} onChange={onChange} />
      <View className="flex-row flex-wrap justify-between gap-2">
        {onDraft && (
          <Button compact size="medium" variant="outline" disabled={busy} onPress={onDraft}>
            Save draft
          </Button>
        )}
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

export function VocabularyWorkspace({ initial, client, samples, startInReview }: WorkspaceProps) {
  const [preview] = useState(() => new VocabularyClient(undefined, initial, samples, startInReview))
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
  const { rows, total } = client
    ? { rows: review ? s.pending : s.published, total: s.total }
    : samplePage(
        review ? s.pending : [...s.published, ...s.pending],
        s.filters,
        query,
        s.pageNumber
      )
  const selected = s.preview?.draft
  const header = (
    <PageHeader
      title={review ? 'Review Queue' : 'Vocabulary Library'}
      description={
        s.loading
          ? 'Loading…'
          : total.toLocaleString('en-US') +
            (review
              ? ' awaiting review'
              : (total === 1 ? ' word' : ' words') + ' in your local collection')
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
      part={s.draft.partOfSpeech}
      onPart={(partOfSpeech) => dispatch({ edit: { partOfSpeech } })}
      onName={(name) => dispatch({ edit: { name } })}
      onChange={(text) => dispatch({ edit: { text } })}
      onCancel={() => go(s.origin)}
      onApprove={() => dispatch({ commit: 'approve' })}
      onDraft={() => dispatch({ commit: 'draft' })}
      onSave={() => dispatch({ commit: 'save' })}
      dirty={dirty}
      notice={client ? s.notice : s.notice ? s.notice + ' · Session only' : ''}
      error={s.error}
    />
  )
  const list = selected ? (
    <View className="flex-1 py-4 gap-3">
      <PageHeader
        title={info(selected).word}
        description={info(selected).filename}
        action={
          <View className="flex flex-row gap-2">
            <Button compact variant="outline" onPress={store.closePreview}>
              Back
            </Button>
            <Button compact onPress={() => store.open(selected, 'edit')}>
              Edit
            </Button>
          </View>
        }
      />
      {!!s.error && <Text className="text-error">{s.error}</Text>}
      {s.preview?.source ? (
        <ScrollView>
          <Text selectable className="text-ink">
            {selected.text}
          </Text>
        </ScrollView>
      ) : (
        <MarkdownPreview value={selected.text} />
      )}
    </View>
  ) : (
    <ScrollView keyboardShouldPersistTaps="handled">
      <View className="gap-4 py-6">
        {header}
        {!!s.notice && <Text className="text-success">{s.notice}</Text>}
        <VocabularyLibrary
          key={s.page}
          rows={rows}
          total={total}
          query={query}
          filters={s.filters}
          page={s.pageNumber}
          review={review}
          demo={!client}
          busy={s.busy}
          loading={s.loading}
          error={s.error}
          onChange={store.filter}
          onSearch={store.search}
          onPage={store.load}
          open={store.open}
        />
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
          if (s.preview && id === s.page) store.closePreview()
          else if (id !== s.page) go(id as Screen | 'logout')
        }}
        search={
          s.page === 'settings' || s.page === 'add' || s.page === 'import'
            ? undefined
            : {
                value: query,
                onChange: setQuery,
                onSearch: () => {
                  if (s.page === 'dashboard') go('library', undefined, query)
                  else if (!s.busy) store.load(1)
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
        {s.page === 'add' ? (
          editor
        ) : s.page === 'settings' ? (
          <Settings store={store} />
        ) : s.page === 'dashboard' ? (
          <Dashboard store={store} />
        ) : s.page === 'import' ? (
          <ImportFiles store={store} />
        ) : review ? (
          <ReviewQueue store={store} />
        ) : (
          list
        )}
      </AdminLayout>
    </KeyboardAvoidingView>
  )
}
