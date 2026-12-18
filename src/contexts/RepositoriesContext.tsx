import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { useAuth } from './AuthContext'
import { mockRepositories } from '../data/mockData'
import type { Repository } from '../types'

type RepositoriesState = {
  connected: Repository[]
  available: Repository[]
  loading: boolean
  error: string | null
  installationCount: number | null
  truncated: boolean
  refresh: () => Promise<void>
  connect: (id: string) => void
  disconnect: (id: string) => void
}

const RepositoriesContext = createContext<RepositoriesState | null>(null)
const KEY = 'archrepo.mock-repositories'

function readIds(userId: number | undefined): string[] {
  if (!userId) return []
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(`${KEY}.${userId}`) ?? '[]')
    return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === 'string') : []
  } catch { return [] }
}

export function RepositoriesProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  const userId = user?.id
  const [ids, setIds] = useState<string[]>(() => readIds(userId))
  const [available, setAvailable] = useState<Repository[]>([])
  const [fetching, setFetching] = useState(false)
  const [loadedUserId, setLoadedUserId] = useState<number | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [installationCount, setInstallationCount] = useState<number | null>(null)
  const [truncated, setTruncated] = useState(false)

  const refresh = useCallback(async () => {
    if (!userId) {
      setAvailable([])
      setInstallationCount(null)
      setLoadedUserId(null)
      setError(null)
      return
    }
    setFetching(true)
    setError(null)
    try {
      const response = await fetch('/api/github/repositories', { credentials: 'same-origin' })
      const body = await response.json() as { repositories?: Repository[]; installationCount?: number; truncated?: boolean; error?: string }
      if (!response.ok) throw new Error(body.error || 'Could not load GitHub repositories.')
      setAvailable(Array.isArray(body.repositories) ? body.repositories : [])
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
    if ([...available, ...mockRepositories].some((repo) => repo.id === id) && !ids.includes(id)) update([...ids, id])
  }
  const disconnect = (id: string) => update(ids.filter((item) => item !== id))
  const catalog = [...available, ...mockRepositories]
  const connected = ids.map((id) => catalog.find((repo) => repo.id === id)).filter((repo): repo is Repository => Boolean(repo))
  const loading = fetching || Boolean(userId && loadedUserId !== userId)

  return <RepositoriesContext.Provider value={{ connected, available, loading, error, installationCount, truncated, refresh, connect, disconnect }}>{children}</RepositoriesContext.Provider>
}

export function useRepositories() {
  const value = useContext(RepositoriesContext)
  if (!value) throw new Error('useRepositories must be used inside RepositoriesProvider')
  return value
}
