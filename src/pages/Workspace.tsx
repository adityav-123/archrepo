import { ArrowLeft, ArrowUpRight, GitBranch, PanelLeft } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, Navigate, useParams } from 'react-router'
import { FileTree } from '../components/repository/FileTree'
import { GraphCanvas } from '../components/workspace/GraphCanvas'
import { InspectorPanel } from '../components/workspace/InspectorPanel'
import { WorkspaceToolbar } from '../components/workspace/WorkspaceToolbar'
import { useRepositories } from '../contexts/RepositoriesContext'
import type { FileNode, GraphProgress, RepositoryGraph } from '../types'

type TreeData = { nodes: FileNode[]; branch: string | null; truncated: boolean; empty: boolean }
type BranchData = { branches: string[]; defaultBranch: string | null; truncated: boolean; error?: string }
type StreamEvent =
  | ({ type: 'progress' } & GraphProgress)
  | { type: 'result'; graph: RepositoryGraph }
  | { type: 'error'; error: string }

export function Workspace() {
  const { repoId } = useParams()
  const { connected, loading: loadingRepositories } = useRepositories()
  const repo = connected.find((item) => item.id === repoId)
  const [selectedFile, setSelectedFile] = useState<string | null>(null)
  const [explorerOpen, setExplorerOpen] = useState(false)
  const [tree, setTree] = useState<TreeData | null>(null)
  const [treeLoading, setTreeLoading] = useState(false)
  const [treeError, setTreeError] = useState<string | null>(null)
  const [branch, setBranch] = useState('')
  const [branches, setBranches] = useState<string[]>([])
  const [branchLoading, setBranchLoading] = useState(false)
  const [branchError, setBranchError] = useState<string | null>(null)
  const [branchesTruncated, setBranchesTruncated] = useState(false)
  const [graph, setGraph] = useState<RepositoryGraph | null>(null)
  const [graphError, setGraphError] = useState<string | null>(null)
  const [progress, setProgress] = useState<GraphProgress | null>(null)
  const [analyzing, setAnalyzing] = useState(false)
  const analysisController = useRef<AbortController | null>(null)

  useEffect(() => {
    analysisController.current?.abort()
    setGraph(null)
    setGraphError(null)
    setProgress(null)
    setAnalyzing(false)
    setSelectedFile(null)
    if (!repo) return
    setBranch(repo.defaultBranch)
    setBranches(repo.defaultBranch ? [repo.defaultBranch] : [])
    setBranchLoading(true)
    setBranchError(null)
    setBranchesTruncated(false)
    const controller = new AbortController()
    const query = new URLSearchParams({ owner: repo.owner, repo: repo.name })
    fetch(`/api/github/branches?${query}`, { credentials: 'same-origin', signal: controller.signal })
      .then(async (response) => {
        const body = await response.json() as BranchData
        if (!response.ok) throw new Error(body.error || 'Could not load branches.')
        return body
      })
      .then((body) => {
        setBranches(body.branches)
        setBranch(body.defaultBranch || body.branches[0] || '')
        setBranchesTruncated(body.truncated)
      })
      .catch((error: unknown) => {
        if (error instanceof Error && error.name !== 'AbortError') setBranchError(error.message)
      })
      .finally(() => { if (!controller.signal.aborted) setBranchLoading(false) })
    return () => controller.abort()
  }, [repo?.id, repo?.owner, repo?.name])

  useEffect(() => () => analysisController.current?.abort(), [])

  const loadTree = useCallback(async (signal?: AbortSignal) => {
    if (!repo || !branch) return
    setTreeLoading(true)
    setTreeError(null)
    try {
      const query = new URLSearchParams({ owner: repo.owner, repo: repo.name, branch })
      const response = await fetch(`/api/github/tree?${query}`, { credentials: 'same-origin', signal })
      const body = await response.json() as TreeData & { error?: string }
      if (!response.ok) throw new Error(body.error || 'Could not load the repository tree.')
      setTree(body)
    } catch (caught) {
      if (caught instanceof Error && caught.name === 'AbortError') return
      setTreeError(caught instanceof Error ? caught.message : 'Could not load the repository tree.')
    } finally {
      if (!signal?.aborted) setTreeLoading(false)
    }
  }, [repo?.owner, repo?.name, branch])

  useEffect(() => {
    setTree(null)
    if (!repo || !branch) return
    const controller = new AbortController()
    void loadTree(controller.signal)
    return () => controller.abort()
  }, [repo?.id, branch, loadTree])

  const changeBranch = (next: string) => {
    setBranch(next)
    setSelectedFile(null)
    setGraph(null)
    setGraphError(null)
    setProgress(null)
  }

  const analyze = async () => {
    if (!repo || !branch || analyzing) return
    analysisController.current?.abort()
    const controller = new AbortController()
    analysisController.current = controller
    setAnalyzing(true)
    setGraph(null)
    setGraphError(null)
    setProgress({ stage: 'Connecting to GitHub', completed: 0, total: 1 })
    try {
      const query = new URLSearchParams({ owner: repo.owner, repo: repo.name, branch })
      const response = await fetch(`/api/github/graph?${query}`, { credentials: 'same-origin', signal: controller.signal })
      if (!response.ok) {
        const body = await response.json() as { error?: string }
        throw new Error(body.error || 'Repository analysis could not start.')
      }
      if (!response.body) throw new Error('The analysis stream is unavailable.')
      const reader = response.body.getReader()
      const decoder = new TextDecoder()
      let pending = ''
      let received = false
      const handle = (line: string) => {
        if (!line.trim()) return
        const event = JSON.parse(line) as StreamEvent
        if (event.type === 'progress') setProgress({ stage: event.stage, completed: event.completed, total: event.total })
        else if (event.type === 'result') { setGraph(event.graph); received = true }
        else if (event.type === 'error') throw new Error(event.error)
      }
      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        pending += decoder.decode(value, { stream: true })
        const lines = pending.split('\n')
        pending = lines.pop() || ''
        lines.forEach(handle)
      }
      pending += decoder.decode()
      if (pending.trim()) handle(pending)
      if (!received) throw new Error('Analysis ended before the graph was ready.')
      setProgress(null)
    } catch (caught) {
      if (controller.signal.aborted) return
      setGraphError(caught instanceof Error ? caught.message : 'Repository analysis failed.')
      setProgress(null)
    } finally {
      if (analysisController.current === controller) analysisController.current = null
      if (!controller.signal.aborted) setAnalyzing(false)
    }
  }

  if (loadingRepositories) return <div className="workspace-loading">Loading your repositories…</div>
  if (!repo) return <Navigate to="/repositories" replace />
  const nodes = tree?.nodes || []
  const progressPercent = progress?.total ? Math.round(progress.completed / progress.total * 100) : null

  return <div className="workspace-page">
    <div className="workspace-heading"><div><Link to="/repositories" className="workspace-back"><ArrowLeft size={15} /> Repositories</Link><h1>{repo.owner} <span>/</span> {repo.name}</h1><p>Explore source files and resolved local imports</p></div><span className="workspace-demo-tag">GITHUB REPOSITORY</span></div>
    {repo.htmlUrl && <a className="workspace-github-link" href={repo.htmlUrl} target="_blank" rel="noreferrer">View on GitHub <ArrowUpRight size={14} /></a>}
    <button className="explorer-toggle button button-secondary" onClick={() => setExplorerOpen(!explorerOpen)}><PanelLeft size={17} /> {explorerOpen ? 'Hide' : 'Show'} explorer</button>
    <div className={`workspace-grid ${explorerOpen ? 'explorer-open' : ''}`}>
      <aside className="explorer-panel"><div className="panel-title"><span>EXPLORER</span><span>{repo.name}</span></div>
        {treeLoading ? <p className="workspace-tree-status">Loading GitHub files…</p>
          : treeError ? <div className="workspace-tree-status" role="alert"><p>{treeError}</p><button type="button" onClick={() => void loadTree()}>Retry</button></div>
          : tree?.empty ? <p className="workspace-tree-status">This repository is empty.</p>
          : <FileTree nodes={nodes} selected={selectedFile} onSelect={setSelectedFile} />}
        {tree?.truncated && <p className="workspace-tree-status">GitHub limited this file tree. Showing the first 5,000 entries.</p>}
        <div className="explorer-footer"><GitBranch size={14} /> {branch || repo.defaultBranch || 'default'} <span>GitHub file tree</span></div>
      </aside>
      <section className="canvas-panel" aria-label="Repository architecture graph">
        <WorkspaceToolbar branch={branch} branches={branches} loadingBranches={branchLoading} analyzing={analyzing} hasGraph={Boolean(graph)} onBranchChange={changeBranch} onAnalyze={() => void analyze()} />
        {branchError && <p className="graph-notice" role="alert">{branchError}</p>}
        {branchesTruncated && !branchError && <p className="graph-notice">Showing the first 100 branches from GitHub.</p>}
        {analyzing ? <div className="canvas-placeholder" role="status"><span><GitBranch size={30} /></span><h2>{progress?.stage || 'Analyzing repository'}</h2><p>{progress?.total ? `${progress.completed} of ${progress.total} source files` : 'Preparing your repository snapshot…'}</p>{progressPercent !== null && <div className="graph-progress"><i style={{ width: `${progressPercent}%` }} /></div>}</div>
          : graphError ? <div className="canvas-placeholder" role="alert"><span><GitBranch size={30} /></span><h2>Analysis could not finish</h2><p>{graphError}</p><button className="graph-start" type="button" onClick={() => void analyze()}>Try again</button></div>
            : graph?.nodes.length ? <GraphCanvas graph={graph} selected={selectedFile} onSelect={setSelectedFile} />
              : graph ? <div className="canvas-placeholder"><span><GitBranch size={30} /></span><h2>No supported source files</h2><p>This snapshot has no Python, JavaScript, or TypeScript files within the analysis limits.</p></div>
                : <div className="canvas-placeholder"><span><GitBranch size={30} /></span><h2>See how your files connect.</h2><p>Analyze this branch to build a graph of verified local imports. No code is executed.</p><button className="graph-start" type="button" disabled={!branch || branchLoading} onClick={() => void analyze()}>Analyze {branch || 'branch'}</button></div>}
        <div className="canvas-footer">{graph ? `${graph.stats.indexedFiles} FILES · ${graph.stats.relationships} IMPORTS · ${graph.commitSha.slice(0, 7)}${graph.treeTruncated || graph.stats.skippedByLimit || graph.stats.failedFiles ? ' · PARTIAL GRAPH' : ''}` : 'SOURCE ANALYSIS · READ ONLY'}</div>
      </section>
      <InspectorPanel selectedFile={selectedFile} graph={graph} onSelect={setSelectedFile} />
    </div>
  </div>
}
