import { useState, useSyncExternalStore } from 'react'
import { VocabularyClient } from '@repo/shared/vocabulary'
import { VocabularyWorkspace, BrandLockup, Card, TextField, PasswordField, Button } from '@repo/ui'

export default function App() {
  const [client] = useState(
    () => new VocabularyClient(import.meta.env.VITE_API_URL ?? 'http://localhost:3000')
  )
  const signedIn = useSyncExternalStore(client.subscribe, client.account)
  if (signedIn) return <VocabularyWorkspace client={client} />
  return (
    <main className="flex min-h-dvh items-center justify-center bg-background px-5 py-10">
      <div className="w-full max-w-[480px]">
        <Card variant="elevated" padding="roomy">
          <SignIn client={client} />
        </Card>
      </div>
    </main>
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
    <form
      onSubmit={(event) => {
        event.preventDefault()
        submit()
      }}
      noValidate
    >
      <BrandLockup />
      <h1 className="mt-10 font-button font-action text-[32px]/[40px] sm:text-[36px]/[44px] text-ink">
        Admin sign-in
      </h1>
      <p className="mt-2 font-field text-base leading-6 text-muted">
        Use your work email to access the workspace.
      </p>
      <div className="mt-9 flex flex-col gap-4">
        <TextField
          label="Email address"
          name="email"
          type="email"
          placeholder="admin@example.com"
          autoComplete="username"
          required
          value={email}
          onChange={(e) => {
            setEmail(e.target.value)
            setError('')
          }}
        />
        <PasswordField
          label="Password"
          name="password"
          required
          value={password}
          onChange={(e) => {
            setPassword(e.target.value)
            setError('')
          }}
        />
        {error && (
          <p role="alert" className="font-field text-field text-error">
            {error}
          </p>
        )}
      </div>
      <div className="mt-8">
        <Button type="submit" size="large" loading={busy} fullWidth>
          Sign in
        </Button>
      </div>
      <p className="mt-6 font-field text-field text-muted">
        Need access? Contact your workspace owner.
      </p>
    </form>
  )
}
