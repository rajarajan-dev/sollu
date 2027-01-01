import { useState, useReducer, useEffect } from 'react'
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
  startEditor,
  editorState,
  sections,
  type Draft,
  type AddProps,
  type Screen,
} from '@repo/shared/editor'
import { MarkdownEditor } from './MarkdownEditor'
import { AdminLayout, PageHeader } from './AdminLayout'
import { Button } from './Button'

export function AddVocabulary({
  value,
  onChange,
  onCancel,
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
      <MarkdownEditor value={value} onChange={onChange} />
      <View className="flex-row justify-between gap-2">
        <Button compact size="medium" variant="outline" onPress={onCancel}>
          Cancel
        </Button>
        <Button compact size="medium" variant="outline" onPress={onSave}>
          Save
        </Button>
        <Button compact size="medium" onPress={onApprove}>
          Approve
        </Button>
      </View>
    </View>
  )
}

export function VocabularyWorkspace({ initial }: { initial?: string }) {
  const [s, dispatch] = useReducer(editorState, initial, startEditor)
  const [query, setQuery] = useState('')
  const dirty = isDirty(s)
  function go(page: Screen, draft?: Draft) {
    const leave = () => {
      setQuery('')
      dispatch({ go: page, draft })
    }
    if (!dirty) return leave()
    Alert.alert('Discard unsaved changes?', 'Your last saved version will be kept.', [
      { text: 'Keep editing', style: 'cancel' },
      { text: 'Discard', style: 'destructive', onPress: leave },
    ])
  }
  const review = s.page === 'review'
  const rows = (review ? s.pending : s.published).filter((d) =>
    (d.name + ' ' + d.text).toLowerCase().includes(query.toLowerCase())
  )
  const header = (
    <PageHeader
      title={review ? 'Review Queue' : 'Vocabulary Library'}
      description="Local preview · Entries clear on reload"
      action={
        <Button fullWidth icon="plus" onPress={() => go('add')}>
          Add vocabulary
        </Button>
      }
    />
  )
  const editor = (
    <AddVocabulary
      value={s.draft.text}
      name={s.draft.name}
      onName={(name) => dispatch({ edit: { name } })}
      onChange={(text) => dispatch({ edit: { text } })}
      onCancel={() => go(s.pending.includes(s.saved) ? 'review' : 'library')}
      onApprove={() => dispatch({ commit: 'approve' })}
      onSave={() => dispatch({ commit: 'save' })}
      dirty={dirty}
      notice={s.notice ? s.notice + ' · Session only' : ''}
      error={s.error}
    />
  )
  const list = (
    <ScrollView keyboardShouldPersistTaps="handled">
      <View className="gap-4 py-6">
        {header}
        {!!s.notice && <Text className="text-success">{s.notice}</Text>}
        {!rows.length && (
          <Text className="font-field text-muted">
            {query ? 'No matches' : review ? 'No pending entries' : 'No approved entries'}
          </Text>
        )}
        {rows.map((d) => {
          const info = identify(d.text, d.name)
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
        user={{ name: 'Raja Abathsagayam' }}
        items={sections}
        activeId={s.page}
        onNavigate={(id) => {
          if (id !== s.page) go(id as Screen)
        }}
        search={
          s.page === 'add'
            ? undefined
            : {
                value: query,
                onChange: setQuery,
                onSearch: () => {
                  if (s.page === 'add' && !dirty) dispatch({ go: 'library' })
                },
              }
        }
      >
        {s.page === 'add' ? editor : list}
      </AdminLayout>
    </KeyboardAvoidingView>
  )
}
