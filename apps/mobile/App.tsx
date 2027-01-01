import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context'
import { JetBrainsMono_400Regular } from '@expo-google-fonts/jetbrains-mono/400Regular'
import './global.css'
import { useState, useSyncExternalStore } from 'react'
import { KeyboardAvoidingView, Platform, ScrollView, View, Text } from 'react-native'
import { useFonts } from 'expo-font'
import { Inter_400Regular } from '@expo-google-fonts/inter/400Regular'
import { Inter_600SemiBold } from '@expo-google-fonts/inter/600SemiBold'
import { VocabularyClient } from '@repo/shared/vocabulary'
import {
  VocabularyWorkspace,
  BrandLockup,
  Card,
  TextField,
  PasswordField,
  Button,
} from '@repo/ui-native'

export default function App() {
  const [ready, error] = useFonts({ JetBrainsMono_400Regular, Inter_400Regular, Inter_600SemiBold })
  const [client] = useState(() => {
    const url = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3000'
    return new VocabularyClient(
      Platform.OS === 'android' ? url.replace(/^http:\/\/localhost:/, 'http://10.0.2.2:') : url
    )
  })
  const signedIn = useSyncExternalStore(client.subscribe, client.account)
  if (error) throw error
  if (!ready) return null
  if (signedIn)
    return (
      <SafeAreaProvider>
        <SafeAreaView style={{ flex: 1 }}>
          <VocabularyWorkspace client={client} />
        </SafeAreaView>
      </SafeAreaProvider>
    )
  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      className="flex-1 bg-background"
    >
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{ flexGrow: 1, justifyContent: 'center' }}
      >
        <View className="w-full max-w-[480px] self-center px-5 py-12">
          <Card variant="elevated" padding="roomy">
            <SignIn client={client} />
          </Card>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  )
}
function SignIn({ client }: { client: VocabularyClient }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  async function submit() {
    if (busy) return
    setBusy(true)
    setError('')
    try {
      await client.login(email, password)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to sign in')
    } finally {
      setBusy(false)
    }
  }
  return (
    <>
      <BrandLockup />
      <Text
        accessibilityRole="header"
        className="mt-8 font-button text-[32px] leading-[40px] text-ink"
      >
        Admin sign-in
      </Text>
      <Text className="mt-2 font-field text-[16px] leading-[24px] text-muted">
        Use your work email to access the workspace.
      </Text>
      <View className="mt-8 gap-4">
        <TextField
          label="Email address"
          type="email"
          placeholder="admin@example.com"
          autoComplete="username"
          value={email}
          onChangeText={(value) => {
            setEmail(value)
            setError('')
          }}
        />
        <PasswordField
          label="Password"
          value={password}
          returnKeyType="go"
          onSubmitEditing={submit}
          onChangeText={(value) => {
            setPassword(value)
            setError('')
          }}
        />
        {error && (
          <Text
            accessibilityRole="alert"
            accessibilityLiveRegion="polite"
            className="font-field text-field text-error"
          >
            {error}
          </Text>
        )}
      </View>
      <View className="mt-8">
        <Button onPress={submit} size="large" loading={busy} fullWidth>
          Sign in
        </Button>
      </View>
      <Text className="mt-6 font-field text-field text-muted">
        Need access? Contact your workspace owner.
      </Text>
    </>
  )
}
