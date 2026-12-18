import { GitBranch, Play, RefreshCw } from 'lucide-react'

type Props = {
  branch: string
  branches: string[]
  loadingBranches: boolean
  analyzing: boolean
  hasGraph: boolean
  onBranchChange: (branch: string) => void
  onAnalyze: () => void
}

export function WorkspaceToolbar({ branch, branches, loadingBranches, analyzing, hasGraph, onBranchChange, onAnalyze }: Props) {
  return <div className="workspace-toolbar">
    <span>SOURCE GRAPH</span>
    <div className="workspace-toolbar-actions">
      <label className="workspace-branch"><GitBranch size={14} /><span className="sr-only">Branch to analyze</span><select value={branch} disabled={loadingBranches || analyzing || !branches.length} onChange={(event) => onBranchChange(event.target.value)}>{branches.map((name) => <option value={name} key={name}>{name}</option>)}</select></label>
      <button type="button" className="workspace-analyze" disabled={!branch || analyzing} onClick={onAnalyze}>{analyzing ? <RefreshCw size={14} className="spin" /> : hasGraph ? <RefreshCw size={14} /> : <Play size={14} />}{analyzing ? 'Analyzing' : hasGraph ? 'Re-analyze' : 'Analyze'}</button>
    </div>
  </div>
}
