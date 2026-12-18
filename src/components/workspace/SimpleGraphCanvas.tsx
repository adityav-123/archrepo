import { Maximize2, ZoomIn, ZoomOut } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import type { RepositoryGraph } from '../../types'

const NODE_WIDTH = 220
const NODE_HEIGHT = 34

function layoutGraph(graph: RepositoryGraph) {
  const columns = graph.nodes.length < 5 ? 1 : graph.nodes.length < 22 ? 2 : graph.nodes.length < 50 ? 3 : 4
  const groups = new Map<string, typeof graph.nodes>()
  for (const node of graph.nodes) {
    const parts = node.path.split('/')
    const folder = parts.length > 2 ? parts.slice(0, 2).join('/') : parts.length > 1 ? parts[0] : 'root'
    groups.set(folder, [...(groups.get(folder) || []), node])
  }
  const columnHeights = Array(columns).fill(74) as number[]
  const positions = new Map<string, { x: number; y: number; column: number }>()
  const headings: { label: string; x: number; y: number }[] = []
  for (const [label, nodes] of [...groups].sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0]))) {
    const ordered = nodes.sort((a, b) => a.path.localeCompare(b.path))
    for (let offset = 0; offset < ordered.length; offset += 12) {
      const column = columnHeights.indexOf(Math.min(...columnHeights))
      const x = 54 + column * 310
      headings.push({ label: `${label.toUpperCase().slice(0, 22)}${offset ? ` / ${offset / 12 + 1}` : ''}`, x, y: columnHeights[column] })
      columnHeights[column] += 30
      for (const node of ordered.slice(offset, offset + 12)) {
        positions.set(node.id, { x, y: columnHeights[column], column })
        columnHeights[column] += 45
      }
      columnHeights[column] += 28
    }
  }
  return { positions, headings, width: columns * 310 + 20, height: Math.max(450, ...columnHeights) + 20 }
}

function edgePath(from: { x: number; y: number; column: number }, to: { x: number; y: number; column: number }) {
  const sameColumn = from.column === to.column
  const forward = from.column < to.column
  const x1 = from.x + (sameColumn || forward ? NODE_WIDTH : 0)
  const x2 = to.x + (sameColumn || !forward ? NODE_WIDTH : 0)
  const y1 = from.y + NODE_HEIGHT / 2
  const y2 = to.y + NODE_HEIGHT / 2
  if (sameColumn) return `M ${x1} ${y1} C ${x1 + 46} ${y1}, ${x2 + 46} ${y2}, ${x2} ${y2}`
  const bend = Math.max(45, Math.abs(x2 - x1) * 0.48) * (forward ? 1 : -1)
  return `M ${x1} ${y1} C ${x1 + bend} ${y1}, ${x2 - bend} ${y2}, ${x2} ${y2}`
}

export function SimpleGraphCanvas({ graph, selected, onSelect }: { graph: RepositoryGraph; selected: string | null; onSelect: (path: string) => void }) {
  const layout = useMemo(() => layoutGraph(graph), [graph])
  const [view, setView] = useState({ x: 0, y: 0, w: layout.width, h: layout.height })
  const drag = useRef<{ x: number; y: number; viewX: number; viewY: number } | null>(null)
  const related = useMemo(() => new Set(graph.edges.filter((edge) => edge.source === selected || edge.target === selected).flatMap((edge) => [edge.source, edge.target])), [graph, selected])

  useEffect(() => setView({ x: 0, y: 0, w: layout.width, h: layout.height }), [layout])

  const zoom = (factor: number) => setView((current) => {
    const width = Math.max(180, Math.min(layout.width * 3, current.w * factor))
    const height = current.h * width / current.w
    return { x: current.x + (current.w - width) / 2, y: current.y + (current.h - height) / 2, w: width, h: height }
  })

  return <div className="graph-canvas simple-graph-canvas">
    <div className="graph-map-caption"><span className="graph-map-dot" /> SIMPLE SOURCE MAP <span>{graph.nodes.length} FILES / {graph.edges.length} IMPORTS</span></div>
    <svg
      className="simple-graph-svg"
      viewBox={`${view.x} ${view.y} ${view.w} ${view.h}`}
      role="group"
      aria-label={`File graph with ${graph.nodes.length} files and ${graph.edges.length} imports`}
      onPointerDown={(event) => {
        if (event.button !== 0 || event.target !== event.currentTarget) return
        drag.current = { x: event.clientX, y: event.clientY, viewX: view.x, viewY: view.y }
        event.currentTarget.setPointerCapture(event.pointerId)
      }}
      onPointerMove={(event) => {
        const start = drag.current
        if (!start) return
        const bounds = event.currentTarget.getBoundingClientRect()
        setView((current) => ({ ...current, x: start.viewX - (event.clientX - start.x) * current.w / bounds.width, y: start.viewY - (event.clientY - start.y) * current.h / bounds.height }))
      }}
      onPointerUp={() => { drag.current = null }}
      onPointerCancel={() => { drag.current = null }}
    >
      {layout.headings.map((heading) => <text key={`${heading.x}-${heading.y}`} x={heading.x} y={heading.y} className="simple-graph-group">{heading.label}</text>)}
      {graph.edges.map((edge) => {
        const from = layout.positions.get(edge.source)
        const to = layout.positions.get(edge.target)
        if (!from || !to) return null
        const active = selected && (edge.source === selected || edge.target === selected)
        return <path key={`${edge.source}:${edge.target}`} d={edgePath(from, to)} className={`simple-graph-edge ${active ? 'is-related' : ''} ${selected && !active ? 'is-dimmed' : ''}`} />
      })}
      {graph.nodes.map((node) => {
        const point = layout.positions.get(node.id)!
        return <g key={node.id} className={`simple-graph-node ${selected === node.id ? 'is-selected' : ''} ${selected && selected !== node.id && !related.has(node.id) ? 'is-dimmed' : ''}`} role="button" tabIndex={0} aria-label={`Inspect ${node.path}`} onClick={() => onSelect(node.id)} onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); onSelect(node.id) } }}>
          <title>{node.path}</title>
          <rect x={point.x} y={point.y} width={NODE_WIDTH} height={NODE_HEIGHT} rx={6} />
          <circle cx={point.x + 15} cy={point.y + NODE_HEIGHT / 2} r={4} />
          <text x={point.x + 29} y={point.y + 22}>{node.label.length > 25 ? node.label.slice(0, 23) + '…' : node.label}</text>
        </g>
      })}
    </svg>
    <div className="graph-controls" aria-label="Simple graph view controls">
      <button type="button" onClick={() => zoom(0.8)} aria-label="Zoom in" title="Zoom in"><ZoomIn size={16} /></button>
      <button type="button" onClick={() => zoom(1.25)} aria-label="Zoom out" title="Zoom out"><ZoomOut size={16} /></button>
      <button type="button" onClick={() => setView({ x: 0, y: 0, w: layout.width, h: layout.height })} aria-label="Fit graph" title="Fit graph"><Maximize2 size={16} /></button>
    </div>
    <div className="graph-hint">DRAG TO PAN · SELECT A FILE TO INSPECT</div>
  </div>
}
