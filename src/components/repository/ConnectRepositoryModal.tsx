import { Check, FolderGit2, Plus, RefreshCw, Search } from 'lucide-react'
import { useState } from 'react'
import { mockRepositories } from '../../data/mockData'
import { useRepositories } from '../../contexts/RepositoriesContext'
import type { Repository } from '../../types'
import { Modal } from '../common/Modal'

function RepositoryOption({ repo, imported, onImport }: { repo: Repository; imported: boolean; onImport: () => void }) {
  return <div className="modal-repo"><div className="repo-icon"><FolderGit2 size={17} /></div><div className="modal-repo-info"><strong>{repo.owner} / {repo.name}</strong><span>{repo.language} · {repo.visibility}</span></div><button className="button button-secondary button-small" disabled={imported} onClick={onImport}>{imported ? <><Check size={15} /> Imported</> : <><Plus size={15} /> Import</>}</button></div>
}

export function ConnectRepositoryModal({ onClose }: { onClose: () => void }) {
  const { available, connected, connect, loading, error, installationCount, truncated, refresh } = useRepositories()
  const [query, setQuery] = useState('')
  const matches = (repo: Repository) => `${repo.owner} ${repo.name} ${repo.description} ${repo.language}`.toLowerCase().includes(query.toLowerCase())
  const githubMatches = available.filter(matches)
  const sampleMatches = mockRepositories.filter(matches)
  const option = (repo: Repository) => <RepositoryOption key={repo.id} repo={repo} imported={connected.some((item) => item.id === repo.id)} onImport={() => connect(repo.id)} />

  return <Modal title="Import a repository" eyebrow="GITHUB / REPOSITORIES" onClose={onClose}>
    <p className="muted modal-copy">Choose a repository your GitHub App can access. Your selection is saved in this browser.</p>
    <label className="search-field modal-search"><Search size={15} /><span className="sr-only">Search available repositories</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search repositories..." /></label>
    <div className="modal-section-heading"><strong>FROM GITHUB</strong><button type="button" onClick={() => void refresh()} disabled={loading}><RefreshCw size={14} /> Refresh</button></div>
    {loading ? <p className="modal-status">Loading repositories from GitHub…</p>
      : error ? <p className="modal-status" role="alert">{error}</p>
      : installationCount === 0 ? <div className="modal-guidance"><strong>Install your GitHub App first</strong><p>In GitHub, open Settings → Developer settings → GitHub Apps → your app → Install App. Choose the account and repositories you want ArchRepo to access, then refresh this list. Enable Repository permissions → Contents: Read-only to show the file tree.</p></div>
      : available.length === 0 ? <p className="modal-status">No repositories are available to this app. Check its installation and selected repositories, then refresh.</p>
      : githubMatches.length === 0 ? <p className="modal-status">No GitHub repositories match your search.</p>
      : <div className="modal-repo-list">{githubMatches.map(option)}</div>}
    {truncated && <p className="modal-status">Showing the first 1,000 repositories. Narrowing this list will be added later.</p>}
    <div className="modal-section-heading"><strong>SAMPLE PROJECTS</strong></div>
    {sampleMatches.length ? <div className="modal-repo-list">{sampleMatches.map(option)}</div> : <p className="modal-status">No sample projects match your search.</p>}
  </Modal>
}
