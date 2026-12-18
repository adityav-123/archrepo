import { Check, FolderGit2, Plus, RefreshCw, Search } from 'lucide-react'
import { useState } from 'react'
import { useRepositories } from '../../contexts/RepositoriesContext'
import { Modal } from '../common/Modal'

export function ConnectRepositoryModal({ onClose }: { onClose: () => void }) {
  const { available, connected, connect, loading, error, installations, installationCount, truncated, refresh } = useRepositories()
  const [query, setQuery] = useState('')
  const matches = available.filter((repo) => `${repo.owner} ${repo.name} ${repo.description} ${repo.language}`.toLowerCase().includes(query.toLowerCase()))

  return <Modal title="Import a repository" eyebrow="GITHUB / REPOSITORIES" onClose={onClose}>
    <p className="muted modal-copy">Import repositories available to your GitHub App. Your selection is saved in this browser.</p>
    <label className="search-field modal-search"><Search size={15} /><span className="sr-only">Search available repositories</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search repositories..." /></label>
    <div className="modal-section-heading"><strong>AVAILABLE REPOSITORIES</strong><button type="button" onClick={() => void refresh()} disabled={loading}><RefreshCw size={14} /> Refresh</button></div>
    {loading ? <p className="modal-status">Loading repositories from GitHub…</p>
      : error ? <p className="modal-status" role="alert">{error}</p>
      : installationCount === 0 ? <div className="modal-guidance"><strong>Install your GitHub App first</strong><p>In GitHub, open Developer settings → GitHub Apps → your app → Install App. Choose the account and repositories you want ArchRepo to access, then refresh.</p></div>
      : available.length === 0 ? <p className="modal-status">No repositories are available to this app. Check the selected repositories in its installation, then refresh.</p>
      : matches.length === 0 ? <p className="modal-status">No repositories match your search.</p>
      : <div className="modal-repo-list">{matches.map((repo) => {
        const imported = connected.some((item) => item.id === repo.id)
        return <div className="modal-repo" key={repo.id}><div className="repo-icon"><FolderGit2 size={17} /></div><div className="modal-repo-info"><strong>{repo.owner} / {repo.name}</strong><span>{repo.language} · {repo.visibility}</span></div><button className="button button-secondary button-small" disabled={imported} onClick={() => connect(repo.id)}>{imported ? <><Check size={15} /> Imported</> : <><Plus size={15} /> Import</>}</button></div>
      })}</div>}
    {installations.length > 0 && <div className="modal-guidance modal-installations"><strong>Missing a private repository?</strong><p>Open its account’s installation below and add that repository under Repository access. “Only select repositories” includes only those selected. If the repo belongs to another organization, install the app there too.</p>{installations.map((installation) => <div className="modal-installation" key={installation.id}><span>{installation.account} · {installation.selection === 'all' ? 'All repositories' : 'Selected repositories'}{!installation.contentsRead ? ' · Contents permission needed' : ''}</span>{installation.manageUrl && <a href={installation.manageUrl} target="_blank" rel="noreferrer">Manage access ↗</a>}</div>)}</div>}
    {truncated && <p className="modal-status">GitHub returned more repositories than this picker can show. Narrower paging is coming later.</p>}
  </Modal>
}
