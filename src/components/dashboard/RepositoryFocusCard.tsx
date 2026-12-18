import { ArrowUpRight, FolderGit2, LockKeyhole, Globe2, Plus } from 'lucide-react'
import { Link } from 'react-router'
import type { Repository } from '../../types'

export function RepositoryFocusCard({ repo, connected, onConnect }: { repo: Repository; connected: boolean; onConnect: () => void }) {
  return <section className="analytics-card focus-card" aria-labelledby="focus-title"><div className="analytics-card-heading"><div><span className="analytics-kicker"><FolderGit2 size={14} /> SELECTED PROJECT</span><h2 id="focus-title">Repository focus</h2><p>Explore a sample project</p></div></div><div className="focus-repo-icon"><FolderGit2 size={23} /></div><p className="focus-owner">{repo.owner} /</p><h3>{repo.name}</h3><p className="focus-description">{repo.description}</p><div className="focus-meta"><span>{repo.visibility === 'Private' ? <LockKeyhole size={13} /> : <Globe2 size={13} />}{repo.visibility}</span><span>{repo.language}</span><span>{connected ? 'Connected' : 'Preview only'}</span></div>{connected ? <Link className="focus-action" to={`/workspace/${repo.id}`}>Open workspace <ArrowUpRight size={16} /></Link> : <button className="focus-action" onClick={onConnect}>Connect this sample <Plus size={16} /></button>}</section>
}
