import { ArrowLeft, ArrowUpRight, GitBranch, PanelLeft } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { Link, Navigate, useParams } from 'react-router'
import { FileTree } from '../components/repository/FileTree'
import { InspectorPanel } from '../components/workspace/InspectorPanel'
import { WorkspaceToolbar } from '../components/workspace/WorkspaceToolbar'
import { useRepositories } from '../contexts/RepositoriesContext'
import { mockFileTree } from '../data/mockData'
import type { FileNode } from '../types'

type TreeData = { nodes: FileNode[]; branch: string | null; truncated: boolean; empty: boolean }

export function Workspace() {
  const { repoId } = useParams()
  const { connected, loading: loadingRepositories } = useRepositories()
  const repo = connected.find((item) => item.id === repoId)
  const [selectedFile, setSelectedFile] = useState<string | null>(null)
  const [explorerOpen, setExplorerOpen] = useState(false)
  const [tree, setTree] = useState<TreeData | null>(null)
  const [treeLoading, setTreeLoading] = useState(false)
  const [treeError, setTreeError] = useState<string | null>(null)

  const loadTree = useCallback(async (signal?: AbortSignal) => {
    if (repo?.source !== 'github') return
    setTreeLoading(true)
    setTreeError(null)
    try {
      const query = new URLSearchParams({ owner: repo.owner, repo: repo.name })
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
  }, [repo?.source, repo?.owner, repo?.name])

  useEffect(() => {
    setSelectedFile(null)
    setTree(null)
    if (repo?.source !== 'github') return
    const controller = new AbortController()
    void loadTree(controller.signal)
    return () => controller.abort()
  }, [repo?.id, repo?.source, loadTree])

  if (loadingRepositories) return <div className="workspace-loading">Loading your repositories…</div>
  if (!repo) return <Navigate to="/repositories" replace />
  const isGitHub = repo.source === 'github'
  const nodes = isGitHub ? tree?.nodes || [] : mockFileTree

  return <div className="workspace-page">
    <div className="workspace-heading"><div><Link to="/repositories" className="workspace-back"><ArrowLeft size={15} /> Repositories</Link><h1>{repo.owner} <span>/</span> {repo.name}</h1><p>{isGitHub ? 'Explore the files GitHub makes available to this app' : 'Explore a sample project'}</p></div><span className="workspace-demo-tag">{isGitHub ? 'GITHUB REPOSITORY' : 'SAMPLE WORKSPACE'}</span></div>
    {isGitHub && repo.htmlUrl && <a className="workspace-github-link" href={repo.htmlUrl} target="_blank" rel="noreferrer">View on GitHub <ArrowUpRight size={14} /></a>}
    <button className="explorer-toggle button button-secondary" onClick={() => setExplorerOpen(!explorerOpen)}><PanelLeft size={17} /> {explorerOpen ? 'Hide' : 'Show'} explorer</button>
    <div className={`workspace-grid ${explorerOpen ? 'explorer-open' : ''}`}>
      <aside className="explorer-panel"><div className="panel-title"><span>EXPLORER</span><span>{repo.name}</span></div>
        {treeLoading ? <p className="workspace-tree-status">Loading GitHub files…</p>
          : treeError ? <div className="workspace-tree-status" role="alert"><p>{treeError}</p><button type="button" onClick={() => void loadTree()}>Retry</button></div>
          : isGitHub && tree?.empty ? <p className="workspace-tree-status">This repository is empty.</p>
          : <FileTree nodes={nodes} selected={selectedFile} onSelect={setSelectedFile} />}
        {tree?.truncated && <p className="workspace-tree-status">GitHub limited this file tree. Showing the first 5,000 entries.</p>}
        <div className="explorer-footer"><GitBranch size={14} /> {isGitHub ? tree?.branch || repo.defaultBranch || 'default' : 'main'} <span>{isGitHub ? 'GitHub file tree' : 'Sample file tree'}</span></div>
      </aside>
      <section className="canvas-panel" aria-label="Visualization workspace"><WorkspaceToolbar /><div className="canvas-placeholder"><span><GitBranch size={30} /></span><h2>Architecture visualization<br />will appear here.</h2><p>The repository file tree is available in the explorer. Relationship analysis will be added here.</p></div><div className="canvas-footer">NO GRAPH DATA · ANALYSIS COMING NEXT</div></section>
      <InspectorPanel selectedFile={selectedFile} />
    </div>
  </div>
}
