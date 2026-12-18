import { ArrowLeft, GitBranch, PanelLeft } from 'lucide-react'
import { useState } from 'react'
import { Link, Navigate, useParams } from 'react-router'
import { FileTree } from '../components/repository/FileTree'
import { InspectorPanel } from '../components/workspace/InspectorPanel'
import { WorkspaceToolbar } from '../components/workspace/WorkspaceToolbar'
import { useRepositories } from '../contexts/RepositoriesContext'
import { mockFileTree } from '../data/mockData'

export function Workspace() {
  const { repoId } = useParams()
  const { connected } = useRepositories()
  const repo = connected.find((item) => item.id === repoId)
  const [selectedFile, setSelectedFile] = useState<string | null>(null)
  const [explorerOpen, setExplorerOpen] = useState(false)
  if (!repo) return <Navigate to="/repositories" replace />
  return <div className="workspace-page"><div className="workspace-heading"><div><Link to="/repositories" className="workspace-back"><ArrowLeft size={15} /> Repositories</Link><h1>{repo.owner} <span>/</span> {repo.name}</h1><p>Explore the shape of your project</p></div><span className="workspace-demo-tag">SAMPLE WORKSPACE</span></div><button className="explorer-toggle button button-secondary" onClick={() => setExplorerOpen(!explorerOpen)}><PanelLeft size={17} /> {explorerOpen ? 'Hide' : 'Show'} explorer</button><div className={`workspace-grid ${explorerOpen ? 'explorer-open' : ''}`}><aside className="explorer-panel"><div className="panel-title"><span>EXPLORER</span><span>{repo.name}</span></div><FileTree nodes={mockFileTree} selected={selectedFile} onSelect={setSelectedFile} /><div className="explorer-footer"><GitBranch size={14} /> main <span>Mock file tree</span></div></aside><section className="canvas-panel" aria-label="Visualization workspace"><WorkspaceToolbar /><div className="canvas-placeholder"><span><GitBranch size={30} /></span><h2>Architecture visualization<br />will appear here.</h2><p>This space is reserved for a future interactive view of your repository.</p></div><div className="canvas-footer">NO GRAPH DATA · FRONTEND PREVIEW</div></section><InspectorPanel selectedFile={selectedFile} /></div></div>
}
