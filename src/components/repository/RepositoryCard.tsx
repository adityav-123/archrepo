import { ArrowUpRight, FolderGit2, LockKeyhole, Globe2 } from 'lucide-react'
import { Link } from 'react-router'
import type { Repository } from '../../types'

export function RepositoryCard({ repo, compact = false }: { repo: Repository; compact?: boolean }) {
  return <article className={`repo-card ${compact ? 'repo-card-compact' : ''}`}><div className="repo-card-top"><span className="repo-icon"><FolderGit2 size={19} /></span><span className="visibility">{repo.visibility === 'Private' ? <LockKeyhole size={13} /> : <Globe2 size={13} />}{repo.visibility}</span></div><div><p className="repo-owner">{repo.owner} /</p><h3>{repo.name}</h3><p className="repo-description">{repo.description || 'No repository description.'}</p></div><div className="repo-card-bottom"><span className="language"><span className={`language-dot language-${repo.language.toLowerCase().replace(/[^a-z0-9-]/g, '-')}`} />{repo.language}</span><span className="repo-source">GitHub</span></div><Link className="repo-open" to={`/workspace/${repo.id}`}>Open repository <ArrowUpRight size={16} /></Link></article>
}
