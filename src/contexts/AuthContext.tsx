import { createContext, useContext, useState, type ReactNode } from 'react'

type AuthState = {
  isSignedIn: boolean
  hasOnboarded: boolean
  signIn: () => void
  signOut: () => void
  finishOnboarding: () => void
}

const AuthContext = createContext<AuthState | null>(null)
const AUTH_KEY = 'archrepo.mock-auth'
const ONBOARDING_KEY = 'archrepo.onboarded'

function readFlag(key: string) {
  try { return localStorage.getItem(key) === 'true' } catch { return false }
}

function writeFlag(key: string, value: boolean) {
  try { localStorage.setItem(key, String(value)) } catch { /* Session still works in memory. */ }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [isSignedIn, setSignedIn] = useState(() => readFlag(AUTH_KEY))
  const [hasOnboarded, setOnboarded] = useState(() => readFlag(ONBOARDING_KEY))

  const signIn = () => { setSignedIn(true); writeFlag(AUTH_KEY, true) }
  const signOut = () => { setSignedIn(false); writeFlag(AUTH_KEY, false) }
  const finishOnboarding = () => { setOnboarded(true); writeFlag(ONBOARDING_KEY, true) }

  return <AuthContext.Provider value={{ isSignedIn, hasOnboarded, signIn, signOut, finishOnboarding }}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const value = useContext(AuthContext)
  if (!value) throw new Error('useAuth must be used inside AuthProvider')
  return value
}
