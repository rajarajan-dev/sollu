import { useRef, useState, useMemo, useDeferredValue, type ReactNode } from 'react'
import {
  Text,
  View,
  TextInput,
  Pressable,
  ScrollView,
  Linking,
  Image,
  Keyboard,
  Modal,
  KeyboardAvoidingView,
  Platform,
} from 'react-native'
import {
  blocks,
  format,
  tools,
  safeUrl,
  type Tool,
  type EditorProps,
  type MarkedToken,
  type Token,
} from '@repo/shared/editor'
import colors from '@repo/shared/design/colors.json'
const mono = { fontFamily: 'JetBrainsMono_400Regular' }
function inline(tokens: Token[]): ReactNode {
  return tokens.map((token, i) => {
    const t = token as MarkedToken
    switch (t.type) {
      case 'strong':
        return (
          <Text key={i} className="font-button">
            {inline(t.tokens)}
          </Text>
        )
      case 'em':
        return (
          <Text key={i} className="italic">
            {inline(t.tokens)}
          </Text>
        )
      case 'del':
        return (
          <Text key={i} className="line-through">
            {inline(t.tokens)}
          </Text>
        )
      case 'codespan':
        return (
          <Text key={i} style={mono}>
            {t.text}
          </Text>
        )
      case 'br':
        return '\n'
      case 'link':
        return (
          <Text
            accessibilityRole="link"
            key={i}
            className="text-primary underline"
            onPress={() => {
              if (safeUrl(t.href)) void Linking.openURL(t.href).catch(() => undefined)
            }}
          >
            {inline(t.tokens)}
          </Text>
        )
      case 'image':
        return safeUrl(t.href) ? (
          <Image
            key={i}
            source={{ uri: t.href }}
            accessibilityLabel={t.text}
            className="h-32 w-48"
            resizeMode="contain"
          />
        ) : (
          t.text
        )
      case 'text':
        return t.tokens ? inline(t.tokens) : t.text
      default:
        return t.raw
    }
  })
}
function render(tokens: Token[]): ReactNode {
  return tokens.map((token, i) => {
    const t = token as MarkedToken
    switch (t.type) {
      case 'heading':
        return (
          <Text
            key={i}
            accessibilityRole="header"
            className={
              'font-button text-ink ' +
              (t.depth === 1 ? 'text-[32px] leading-[40px]' : 'text-[20px] leading-[28px]')
            }
          >
            {inline(t.tokens)}
          </Text>
        )
      case 'blockquote':
        return (
          <View key={i} className="border-l-4 border-primary pl-4">
            {render(t.tokens)}
          </View>
        )
      case 'list':
        return (
          <View key={i}>
            {t.items.map((el, j) => (
              <View key={j} className="flex-row gap-2">
                <Text className="text-[16px] leading-6 text-ink">
                  {t.ordered ? Number(t.start) + j + '.' : '•'}
                </Text>
                <View className="flex-1">{render(el.tokens)}</View>
              </View>
            ))}
          </View>
        )
      case 'table':
        return (
          <ScrollView horizontal key={i}>
            <View>
              {[t.header, ...t.rows].map((row, j) => (
                <View key={j} className={'flex-row ' + (!j ? 'bg-background' : '')}>
                  {row.map((cell, k) => (
                    <Text
                      key={k}
                      className={
                        'w-36 p-2 text-[16px] text-ink ' + (!j ? 'font-button' : 'font-field')
                      }
                    >
                      {inline(cell.tokens)}
                    </Text>
                  ))}
                </View>
              ))}
            </View>
          </ScrollView>
        )
      case 'code':
        return (
          <Text key={i} className="bg-background p-3 text-ink" style={mono}>
            {t.text}
          </Text>
        )
      case 'hr':
        return <View key={i} className="border-t border-border" />
      case 'def':
      case 'space':
        return null
      default:
        return (
          <Text key={i} className="font-field text-[16px] leading-6 text-ink">
            {inline([token])}
          </Text>
        )
    }
  })
}
export function MarkdownPreview({ value }: { value: string }) {
  const deferred = useDeferredValue(value)
  const body = useMemo(() => render(blocks(deferred)), [deferred])
  return (
    <ScrollView>
      <View className="gap-5 p-4">
        {deferred.trim() ? (
          body
        ) : (
          <Text className="font-field text-[16px] text-muted">Your preview will appear here.</Text>
        )}
      </View>
    </ScrollView>
  )
}
export function MarkdownToolbar({
  apply,
  full,
  toggle,
}: {
  apply: (tool: Tool) => void
  full: boolean
  toggle: () => void
}) {
  return (
    <View className="flex-row items-center border-b border-border">
      <ScrollView
        horizontal
        keyboardShouldPersistTaps="always"
        showsHorizontalScrollIndicator={false}
      >
        {tools.map((t) => (
          <Pressable
            key={t[0]}
            accessibilityLabel={t[1]}
            accessibilityRole="button"
            className="h-11 min-w-[44px] items-center justify-center px-2 active:bg-selected"
            onPress={() => apply(t)}
          >
            <Text
              className={
                'font-button text-muted ' +
                (t[0] === 'S' ? 'line-through' : t[0] === 'I' ? 'italic' : '')
              }
            >
              {t[0]}
            </Text>
          </Pressable>
        ))}
      </ScrollView>
      <Pressable
        accessibilityRole="button"
        onPress={toggle}
        className="h-11 justify-center border-l border-border px-3"
      >
        <Text className="font-button text-primary">{full ? 'Exit' : 'Full screen'}</Text>
      </Pressable>
    </View>
  )
}
export function MarkdownEditor({ value, onChange, readOnly }: EditorProps) {
  const input = useRef<TextInput>(null)
  const range = useRef({ start: 0, end: 0 })
  const [full, setFull] = useState(false)
  const [preview, setPreview] = useState(false)
  function apply(t: Tool) {
    const result = format(value, range.current, t)
    setPreview(false)
    onChange(result.text)
    range.current = { start: result.start, end: result.end }
    requestAnimationFrame(() => {
      input.current?.focus()
      input.current?.setSelection(result.start, result.end)
    })
  }
  const content = (
    <View className="flex-1 overflow-hidden rounded-control border border-border bg-surface">
      <MarkdownToolbar
        full={full}
        toggle={() => {
          Keyboard.dismiss()
          setFull(!full)
        }}
        apply={apply}
      />
      <View className="flex-row bg-background">
        {['Markdown', 'Live preview'].map((label, i) => (
          <Pressable
            key={label}
            accessibilityRole="tab"
            accessibilityState={{ selected: preview === !!i }}
            className={
              'h-11 flex-1 items-center justify-center ' +
              (preview === !!i ? 'border-b-2 border-primary' : '')
            }
            onPress={() => {
              Keyboard.dismiss()
              setPreview(!!i)
            }}
          >
            <Text
              className={
                'font-button uppercase ' + (preview === !!i ? 'text-primary' : 'text-muted')
              }
            >
              {label}
            </Text>
          </Pressable>
        ))}
      </View>
      {preview ? (
        <MarkdownPreview value={value} />
      ) : (
        <TextInput
          editable={!readOnly}
          ref={input}
          multiline
          autoCapitalize="none"
          autoCorrect={false}
          accessibilityLabel="Markdown source"
          textAlignVertical="top"
          placeholder="Write Markdown in any structure..."
          placeholderTextColor={colors.muted}
          value={value}
          onChangeText={onChange}
          onSelectionChange={(e) => {
            range.current = e.nativeEvent.selection
          }}
          style={mono}
          className="flex-1 p-4 text-[14px] leading-6 text-ink"
        />
      )}
    </View>
  )
  return full ? (
    <Modal onRequestClose={() => setFull(false)}>
      <KeyboardAvoidingView
        className="flex-1 bg-surface pb-8 pt-16"
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {content}
      </KeyboardAvoidingView>
    </Modal>
  ) : (
    content
  )
}
