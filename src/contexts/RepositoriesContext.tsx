import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { useAuth } from './AuthContext'
import type { GitHubInstallation, Repository } from '../types'

type RepositoriesState = {
  connected: Repository[]
  available: Repository[]
  installations: GitHubInstallation[]
  loading: boolean
  error: string | null
  installationCount: number | null
  truncated: boolean
  refresh: () => Promise<void>
  connect: (id: string) => void
  disconnect: (id: string) => void
}

const RepositoriesContext = createContext<RepositoriesState | null>(null)
const KEY = 'archrepo.imported-repositories'
const LEGACY_KEY = 'archrepo.mock-repositories'

function readIds(userId: number | undefined): string[] {
  if (!userId) return []
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(`${KEY}.${userId}`) ?? localStorage.getItem(`${LEGACY_KEY}.${userId}`) ?? '[]')
    return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === 'string' && /^github:\d+$/.test(id)) : []
  } catch { return [] }
}

export function RepositoriesProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  const userId = user?.id
  const [ids, setIds] = useState<string[]>(() => readIds(userId))
  const [available, setAvailable] = useState<Repository[]>([])
  const [installations, setInstallations] = useState<GitHubInstallation[]>([])
  const [fetching, setFetching] = useState(false)
  const [loadedUserId, setLoadedUserId] = useState<number | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [installationCount, setInstallationCount] = useState<number | null>(null)
  const [truncated, setTruncated] = useState(false)

  const refresh = useCallback(async () => {
    if (!userId) {
      setAvailable([])
      setInstallations([])
      setInstallationCount(null)
      setLoadedUserId(null)
      setError(null)
      return
    }
    setFetching(true)
    setError(null)
    try {
      const response = await fetch('/api/github/repositories', { credentials: 'same-origin' })
      const body = await response.json() as { repositories?: Repository[]; installations?: GitHubInstallation[]; installationCount?: number; truncated?: boolean; error?: string }
      if (!response.ok) throw new Error(body.error || 'Could not load GitHub repositories.')
      setAvailable(Array.isArray(body.repositories) ? body.repositories : [])
      setInstallations(Array.isArray(body.installations) ? body.installations : [])
      setInstallationCount(typeof body.installationCount === 'number' ? body.installationCount : null)
      setTruncated(Boolean(body.truncated))
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not load GitHub repositories.')
    } finally {
      setFetching(false)
      setLoadedUserId(userId)
    }
  }, [userId])

  useEffect(() => {
    setIds(readIds(userId))
    void refresh()
  }, [userId, refresh])

  const update = (next: string[]) => {
    setIds(next)
    if (userId) try { localStorage.setItem(`${KEY}.${userId}`, JSON.stringify(next)) } catch { /* Local selection still works in memory. */ }
  }
  const connect = (id: string) => {
    if (available.some((repo) => repo.id === id) && !ids.includes(id)) update([...ids, id])
  }
  const disconnect = (id: string) => update(ids.filter((item) => item !== id))
  const connected = ids.map((id) => available.find((repo) => repo.id === id)).filter((repo): repo is Repository => Boolean(repo))
  const loading = fetching || Boolean(userId && loadedUserId !== userId)

  return <RepositoriesContext.Provider value={{ connected, available, installations, loading, error, installationCount, truncated, refresh, connect, disconnect }}>{children}</RepositoriesContext.Provider>
}

export function useRepositories() {
  const value = useContext(RepositoriesContext)
  if (!value) throw new Error('useRepositories must be used inside RepositoriesProvider')
  return value
}
