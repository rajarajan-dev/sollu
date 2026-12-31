// Local prototype only. This client-side check grants no server permissions.
export function demoAdminError(email: string, password: string) {
  if (!email.trim()) return 'Enter your email address'
  if (!password) return 'Enter your password'
  if (email.trim().toLowerCase() !== 'admin@example.com' || password !== 'Sollu123')
    return 'Incorrect email address or password'
  return ''
}
