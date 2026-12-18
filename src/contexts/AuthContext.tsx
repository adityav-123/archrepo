import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'

export type GitHubUser = {
  id: number
  login: string
  name: string
  avatarUrl: string
  profileUrl: string
}

type AuthState = {
  user: GitHubUser | null
  isSignedIn: boolean
  isLoading: boolean
  hasOnboarded: boolean
  signIn: () => void
  signOut: () => Promise<void>
  finishOnboarding: () => void
}

const AuthContext = createContext<AuthState | null>(null)
const ONBOARDING_KEY = 'archrepo.onboarded'

function readOnboarding(userId: number) {
  try { return localStorage.getItem(`${ONBOARDING_KEY}.${userId}`) === 'true' } catch { return false }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<GitHubUser | null>(null)
  const [isLoading, setLoading] = useState(true)
  const [hasOnboarded, setOnboarded] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    fetch('/api/session', { credentials: 'same-origin', signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error('Session check failed')
        return response.json() as Promise<{ user: GitHubUser | null }>
      })
      .then(({ user: account }) => {
        setUser(account)
        setOnboarded(account ? readOnboarding(account.id) : false)
      })
      .catch((error: unknown) => {
        if (error instanceof Error && error.name === 'AbortError') return
        setUser(null)
      })
      .finally(() => { if (!controller.signal.aborted) setLoading(false) })
    return () => controller.abort()
  }, [])

  const signIn = () => { window.location.assign('/auth/github') }
  const signOut = async () => {
    const response = await fetch('/api/logout', { method: 'POST', credentials: 'same-origin' })
    if (!response.ok) throw new Error('Could not sign out')
    setUser(null)
    setOnboarded(false)
  }
  const finishOnboarding = () => {
    if (!user) return
    setOnboarded(true)
    try { localStorage.setItem(`${ONBOARDING_KEY}.${user.id}`, 'true') } catch { /* Local preference is optional. */ }
  }

  return <AuthContext.Provider value={{ user, isSignedIn: Boolean(user), isLoading, hasOnboarded, signIn, signOut, finishOnboarding }}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const value = useContext(AuthContext)
  if (!value) throw new Error('useAuth must be used inside AuthProvider')
  return value
}
