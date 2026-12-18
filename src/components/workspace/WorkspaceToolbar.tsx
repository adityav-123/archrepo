import { Maximize2, Move, RotateCcw } from 'lucide-react'

export function WorkspaceToolbar() {
  return <div className="workspace-toolbar"><span>CANVAS</span><div><button aria-label="Pan tool coming soon" title="Pan tool coming soon" disabled><Move size={16} /></button><button aria-label="Reset view coming soon" title="Reset view coming soon" disabled><RotateCcw size={16} /></button><button aria-label="Fit view coming soon" title="Fit view coming soon" disabled><Maximize2 size={16} /></button></div></div>
}
