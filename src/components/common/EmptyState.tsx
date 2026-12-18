import { FolderGit2 } from 'lucide-react'
import type { ReactNode } from 'react'

export function EmptyState({ title, description, action }: { title: string; description: string; action?: ReactNode }) {
  return <div className="empty-state"><div className="empty-icon"><FolderGit2 size={22} /></div><h2>{title}</h2><p className="muted">{description}</p>{action}</div>
}
