import { Plus, Search, SlidersHorizontal } from 'lucide-react'
import { useState } from 'react'
import { Button } from '../components/common/Button'
import { EmptyState } from '../components/common/EmptyState'
import { PageHeader } from '../components/common/PageHeader'
import { ConnectRepositoryModal } from '../components/repository/ConnectRepositoryModal'
import { RepositoryCard } from '../components/repository/RepositoryCard'
import { useRepositories } from '../contexts/RepositoriesContext'

type Filter = 'All' | 'Public' | 'Private'

export function Repositories() {
  const [modalOpen, setModalOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<Filter>('All')
  const { connected, loading, error } = useRepositories()
  const filtered = connected.filter((repo) => (filter === 'All' || repo.visibility === filter) && `${repo.owner} ${repo.name} ${repo.description} ${repo.language}`.toLowerCase().includes(query.toLowerCase()))

  return <div className="page"><PageHeader eyebrow="YOUR PROJECTS" title="Repositories" description="Repositories imported from your GitHub App." action={<Button onClick={() => setModalOpen(true)}><Plus size={17} /> Import repository</Button>} />
    <section className="content-section"><div className="section-toolbar repo-toolbar"><label className="search-field"><Search size={17} /><span className="sr-only">Search repositories</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search by name or language..." /></label><div className="filter-group" aria-label="Filter by visibility"><SlidersHorizontal size={16} />{(['All', 'Public', 'Private'] as const).map((option) => <button key={option} className={filter === option ? 'selected' : ''} aria-pressed={filter === option} onClick={() => setFilter(option)}>{option}</button>)}</div></div>
      {connected.length === 0 ? <EmptyState title={loading ? 'Loading repositories' : 'Your list is empty'} description={loading ? 'Checking your GitHub App installations.' : error || 'Import a repository your GitHub App can access.'} action={!loading && <Button onClick={() => setModalOpen(true)}><Plus size={16} /> Import repository</Button>} /> : filtered.length ? <div className="repo-grid">{filtered.map((repo) => <RepositoryCard key={repo.id} repo={repo} />)}</div> : <EmptyState title="No matching repositories" description="Try another search or visibility filter." />}
    </section>{modalOpen && <ConnectRepositoryModal onClose={() => setModalOpen(false)} />}
  </div>
}
