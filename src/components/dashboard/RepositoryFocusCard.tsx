import { ArrowUpRight, FolderGit2, LockKeyhole, Globe2, Star } from 'lucide-react'
import { Link } from 'react-router'
import type { Repository, RepositoryInsight } from '../../types'

export function RepositoryFocusCard({ repo, insight }: { repo: Repository; insight: RepositoryInsight | null }) {
  return <section className="analytics-card focus-card" aria-labelledby="focus-title"><div className="analytics-card-heading"><div><span className="analytics-kicker"><FolderGit2 size={14} /> SELECTED PROJECT</span><h2 id="focus-title">Repository focus</h2><p>Imported from GitHub</p></div></div><div className="focus-repo-icon"><FolderGit2 size={23} /></div><p className="focus-owner">{repo.owner} /</p><h3>{repo.name}</h3><p className="focus-description">{repo.description || 'No repository description.'}</p><div className="focus-meta"><span>{repo.visibility === 'Private' ? <LockKeyhole size={13} /> : <Globe2 size={13} />}{repo.visibility}</span><span>{repo.language}</span><span><Star size={13} />{insight?.stars ?? repo.stars ?? '—'} stars</span></div><Link className="focus-action" to={`/workspace/${repo.id}`}>Open workspace <ArrowUpRight size={16} /></Link></section>
}
