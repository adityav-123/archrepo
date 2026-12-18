import { ArrowUpRight, FolderGit2, Plus, RefreshCw, Search } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { Button } from '../components/common/Button'
import { HalftoneBackground } from '../components/common/HalftoneBackground'
import { ActivityCard } from '../components/dashboard/ActivityCard'
import { CompositionCard } from '../components/dashboard/CompositionCard'
import { ConsistencyHeatmap } from '../components/dashboard/ConsistencyHeatmap'
import { RepositoryFocusCard } from '../components/dashboard/RepositoryFocusCard'
import { ConnectRepositoryModal } from '../components/repository/ConnectRepositoryModal'
import { useRepositories } from '../contexts/RepositoriesContext'
import type { RepositoryInsight } from '../types'
import '../Dashboard.css'

export function Dashboard() {
  const [modalOpen, setModalOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [insight, setInsight] = useState<RepositoryInsight | null>(null)
  const [insightRepoId, setInsightRepoId] = useState<string | null>(null)
  const [metricsLoading, setMetricsLoading] = useState(false)
  const [metricsError, setMetricsError] = useState<string | null>(null)
  const [refreshKey, setRefreshKey] = useState(0)
  const { connected, loading, error, refresh } = useRepositories()
  const selectedRepo = connected.find((repo) => repo.id === selectedId) || connected[0]
  const filtered = connected.filter((repo) => `${repo.owner} ${repo.name} ${repo.description} ${repo.language}`.toLowerCase().includes(query.toLowerCase()))

  useEffect(() => {
    if (!selectedRepo) { setInsight(null); setInsightRepoId(null); setMetricsError(null); return }
    const controller = new AbortController()
    let retryTimer: number | undefined
    setMetricsLoading(true)
    setMetricsError(null)
    const params = new URLSearchParams({ owner: selectedRepo.owner, repo: selectedRepo.name })
    fetch(`/api/github/insight?${params}`, { credentials: 'same-origin', signal: controller.signal })
      .then(async (response) => {
        const body = await response.json() as RepositoryInsight & { error?: string }
        if (!response.ok) throw new Error(body.error || 'Could not load repository metrics.')
        return body
      })
      .then((body) => {
        setInsight(body)
        setInsightRepoId(selectedRepo.id)
        if (body.activityStatus === 'pending' && refreshKey < 3) retryTimer = window.setTimeout(() => setRefreshKey((key) => key + 1), 3000)
      })
      .catch((caught: unknown) => {
        if (caught instanceof Error && caught.name === 'AbortError') return
        setMetricsError(caught instanceof Error ? caught.message : 'Could not load repository metrics.')
      })
      .finally(() => { if (!controller.signal.aborted) setMetricsLoading(false) })
    return () => { controller.abort(); if (retryTimer) window.clearTimeout(retryTimer) }
  }, [selectedRepo?.id, selectedRepo?.owner, selectedRepo?.name, refreshKey])
  const displayedInsight = insightRepoId === selectedRepo?.id ? insight : null

  return <div className="page dashboard-page">
    <div className="dashboard-background" aria-hidden="true"><HalftoneBackground className="dashboard-halftone" src="/landing-background.mp4" interactive={false} /></div>
    <div className="dashboard-foreground">
      <header className="dashboard-header"><div><p className="dashboard-overline">WORKSPACE / OVERVIEW <span>GITHUB DATA</span></p><h1>Repository overview</h1><p className="dashboard-subtitle">Activity and codebase signals from your imported repository.</p></div><div className="dashboard-header-actions"><label className="dashboard-repo-select"><span>VIEWING REPOSITORY</span><select value={selectedRepo?.id || ''} disabled={!selectedRepo} onChange={(event) => { setSelectedId(event.target.value); setRefreshKey(0) }}>{selectedRepo ? connected.map((repo) => <option key={repo.id} value={repo.id}>{repo.owner} / {repo.name}</option>) : <option value="">No repositories imported</option>}</select></label><Button onClick={() => setModalOpen(true)}><Plus size={16} /> Import repository</Button></div></header>

      {error && <div className="dashboard-guide" role="alert"><span>GITHUB</span><p>{error}</p><button onClick={() => void refresh()}>Retry <RefreshCw size={15} /></button></div>}

      {selectedRepo ? <>
        <div className="dashboard-metrics-bar"><span>{metricsError || (metricsLoading ? 'Loading metrics from GitHub…' : displayedInsight?.activityStatus === 'pending' ? 'GitHub is preparing commit statistics…' : 'Data from the selected repository')}</span><button type="button" onClick={() => setRefreshKey((key) => key + 1)} disabled={metricsLoading}><RefreshCw size={14} /> Refresh metrics</button></div>
        <div className="dashboard-analytics-grid"><ActivityCard insight={displayedInsight} loading={metricsLoading} /><CompositionCard insight={displayedInsight} loading={metricsLoading} /><ConsistencyHeatmap insight={displayedInsight} loading={metricsLoading} /><RepositoryFocusCard repo={selectedRepo} insight={displayedInsight} /></div>
      </> : <div className="dashboard-empty dashboard-first-import"><FolderGit2 size={24} /><div><strong>{loading ? 'Loading repositories…' : 'Import your first GitHub repository'}</strong><span>{loading ? 'Checking your GitHub App installations.' : 'Choose a repository that your GitHub App can access to see real activity and files here.'}</span></div>{!loading && <Button variant="secondary" onClick={() => setModalOpen(true)}><Plus size={15} /> Import repository</Button>}</div>}

      <section className="dashboard-library" aria-labelledby="dashboard-library-title"><div className="dashboard-library-heading"><div><p className="dashboard-overline">YOUR WORKSPACE</p><h2 id="dashboard-library-title">Imported repositories <span>{connected.length}</span></h2></div><label className="search-field dashboard-search"><Search size={16} /><span className="sr-only">Search imported repositories</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search repositories..." /></label></div>{connected.length === 0 ? <div className="dashboard-empty"><FolderGit2 size={22} /><div><strong>No repositories imported yet</strong><span>Open the repository picker and import a repository from GitHub.</span></div></div> : filtered.length ? <div className="dashboard-repo-list">{filtered.map((repo) => <Link className="dashboard-repo-row" key={repo.id} to={`/workspace/${repo.id}`}><span className="dashboard-repo-icon"><FolderGit2 size={18} /></span><span className="dashboard-repo-name"><strong>{repo.owner} / {repo.name}</strong><small>{repo.description || 'No description'}</small></span><span className="dashboard-repo-meta">{repo.language} · {repo.visibility}</span><ArrowUpRight size={17} /></Link>)}</div> : <div className="dashboard-empty"><Search size={20} /><div><strong>No matching repositories</strong><span>Try another search term.</span></div></div>}</section>
      <div className="dashboard-footnote"><span>ARCHREPO / GITHUB OVERVIEW</span><span>ACTIVITY IS FOR THE DEFAULT BRANCH · GITHUB STATISTICS MAY BE DELAYED</span></div>
    </div>
    {modalOpen && <ConnectRepositoryModal onClose={() => setModalOpen(false)} />}
  </div>
}
