import { ArrowRight, ArrowUpRight, FolderGit2, Plus, Search } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { Button } from '../components/common/Button'
import { ActivityCard } from '../components/dashboard/ActivityCard'
import { CompositionCard } from '../components/dashboard/CompositionCard'
import { ConsistencyHeatmap } from '../components/dashboard/ConsistencyHeatmap'
import { RepositoryFocusCard } from '../components/dashboard/RepositoryFocusCard'
import { ConnectRepositoryModal } from '../components/repository/ConnectRepositoryModal'
import { HalftoneBackground } from '../components/common/HalftoneBackground'
import { useAuth } from '../contexts/AuthContext'
import { useRepositories } from '../contexts/RepositoriesContext'
import { mockRepositories } from '../data/mockData'
import { getMockInsight } from '../data/mockInsights'
import '../Dashboard.css'

export function Dashboard() {
  const [modalOpen, setModalOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const { hasOnboarded } = useAuth()
  const { connected, connect } = useRepositories()
  const selectedRepo = mockRepositories.find((repo) => repo.id === selectedId) ?? connected.find((repo) => repo.source !== 'github') ?? mockRepositories[0]
  const insight = getMockInsight(selectedRepo.id)
  const selectedIsConnected = connected.some((repo) => repo.id === selectedRepo.id)
  const filtered = connected.filter((repo) => `${repo.owner} ${repo.name} ${repo.description} ${repo.language}`.toLowerCase().includes(query.toLowerCase()))

  return <div className="page dashboard-page">
    <div className="dashboard-background" aria-hidden="true"><HalftoneBackground className="dashboard-halftone" src="/landing-background.mp4" interactive={false} /></div>
    <div className="dashboard-foreground">
    <header className="dashboard-header"><div><p className="dashboard-overline">WORKSPACE / OVERVIEW <span>SAMPLE DATA</span></p><h1>Repository overview</h1><p className="dashboard-subtitle">A preview of the signals ArchRepo will surface from your codebase.</p></div><div className="dashboard-header-actions"><label className="dashboard-repo-select"><span>SAMPLE REPOSITORY</span><select value={selectedRepo.id} onChange={(event) => setSelectedId(event.target.value)}>{mockRepositories.map((repo) => <option key={repo.id} value={repo.id}>{repo.owner} / {repo.name}</option>)}</select></label><Button onClick={() => setModalOpen(true)}><Plus size={16} /> Import repository</Button></div></header>

    {!hasOnboarded && <div className="dashboard-guide"><span>NEW HERE?</span><p>Take a quick tour and connect a sample project.</p><Link to="/onboarding">Start onboarding <ArrowRight size={15} /></Link></div>}

    <div className="dashboard-analytics-grid"><ActivityCard insight={insight} /><CompositionCard insight={insight} /><ConsistencyHeatmap insight={insight} /><RepositoryFocusCard repo={selectedRepo} connected={selectedIsConnected} onConnect={() => connect(selectedRepo.id)} /></div>

    <section className="dashboard-library" aria-labelledby="dashboard-library-title"><div className="dashboard-library-heading"><div><p className="dashboard-overline">YOUR WORKSPACE</p><h2 id="dashboard-library-title">Imported repositories <span>{connected.length}</span></h2></div><label className="search-field dashboard-search"><Search size={16} /><span className="sr-only">Search imported repositories</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search repositories..." /></label></div>{connected.length === 0 ? <div className="dashboard-empty"><FolderGit2 size={22} /><div><strong>No repositories imported yet</strong><span>The cards above are sample previews. Import a GitHub repository or sample project to open its workspace.</span></div><Button variant="secondary" onClick={() => setModalOpen(true)}><Plus size={15} /> Import repository</Button></div> : filtered.length ? <div className="dashboard-repo-list">{filtered.map((repo) => <Link className="dashboard-repo-row" key={repo.id} to={`/workspace/${repo.id}`}><span className="dashboard-repo-icon"><FolderGit2 size={18} /></span><span className="dashboard-repo-name"><strong>{repo.owner} / {repo.name}</strong><small>{repo.description}</small></span><span className="dashboard-repo-meta">{repo.source === 'github' ? 'GitHub' : 'Sample'} · {repo.language} · {repo.visibility}</span><ArrowUpRight size={17} /></Link>)}</div> : <div className="dashboard-empty"><Search size={20} /><div><strong>No matching repositories</strong><span>Try another search term.</span></div></div>}</section>

    <div className="dashboard-footnote"><span>ARCHREPO / FRONTEND PREVIEW</span><span>METRICS ARE SAMPLE DATA · NO REPOSITORY ANALYSIS YET</span></div>
    </div>
    {modalOpen && <ConnectRepositoryModal onClose={() => setModalOpen(false)} />}
  </div>
}
