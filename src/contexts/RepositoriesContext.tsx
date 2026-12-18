import { createContext, useContext, useState, type ReactNode } from 'react'
import { mockRepositories } from '../data/mockData'
import type { Repository } from '../types'

type RepositoriesState = {
  connected: Repository[]
  connect: (id: string) => void
  disconnect: (id: string) => void
}

const RepositoriesContext = createContext<RepositoriesState | null>(null)
const KEY = 'archrepo.mock-repositories'

function readIds(): string[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]')
    return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === 'string') : []
  } catch { return [] }
}

export function RepositoriesProvider({ children }: { children: ReactNode }) {
  const [ids, setIds] = useState<string[]>(readIds)
  const update = (next: string[]) => {
    setIds(next)
    try { localStorage.setItem(KEY, JSON.stringify(next)) } catch { /* Local mock still works in memory. */ }
  }
  const connect = (id: string) => {
    if (mockRepositories.some((repo) => repo.id === id) && !ids.includes(id)) update([...ids, id])
  }
  const disconnect = (id: string) => update(ids.filter((item) => item !== id))
  const connected = mockRepositories.filter((repo) => ids.includes(repo.id))

  return <RepositoriesContext.Provider value={{ connected, connect, disconnect }}>{children}</RepositoriesContext.Provider>
}

export function useRepositories() {
  const value = useContext(RepositoriesContext)
  if (!value) throw new Error('useRepositories must be used inside RepositoriesProvider')
  return value
}
