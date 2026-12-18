import { Grid2X2, Maximize2, Network, Pause, Play, ZoomIn, ZoomOut } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import type { RepositoryGraph } from '../../types'
import { SimpleGraphCanvas } from './SimpleGraphCanvas'

type Point3 = { x: number; y: number; z: number }
type ProjectedPoint = Point3 & { id: string; radius: number }
const WIDTH = 1000
const HEIGHT = 700
const INITIAL_ROTATION = { yaw: -0.32, pitch: 0.2 }

function layoutGraph(graph: RepositoryGraph) {
  const nodes = graph.nodes
  const positions = new Map<string, Point3>()
  const indexById = new Map(nodes.map((node, index) => [node.id, index]))
  const degree = new Map(nodes.map((node) => [node.id, 0]))
  for (const edge of graph.edges) {
    degree.set(edge.source, (degree.get(edge.source) || 0) + 1)
    degree.set(edge.target, (degree.get(edge.target) || 0) + 1)
  }

  nodes.forEach((node, index) => {
    const latitude = 1 - (index + 0.5) * 2 / nodes.length
    const ring = Math.sqrt(Math.max(0, 1 - latitude * latitude))
    const angle = index * 2.3999632297
    positions.set(node.id, {
      x: Math.cos(angle) * ring * 250,
      y: Math.sin(angle) * ring * 205,
      z: latitude * 225,
    })
  })

  // A small, deterministic 3D force pass draws imports together without hiding isolated files.
  for (let step = 0; step < 95; step++) {
    const forces = nodes.map(() => ({ x: 0, y: 0, z: 0 }))
    for (let i = 0; i < nodes.length; i++) {
      const a = positions.get(nodes[i].id)!
      for (let j = i + 1; j < nodes.length; j++) {
        const b = positions.get(nodes[j].id)!
        const dx = b.x - a.x
        const dy = b.y - a.y
        const dz = b.z - a.z
        const distance = Math.max(1, Math.hypot(dx, dy, dz))
        if (distance >= 78) continue
        const push = (78 - distance) * 0.018 / distance
        forces[i].x -= dx * push
        forces[i].y -= dy * push
        forces[i].z -= dz * push
        forces[j].x += dx * push
        forces[j].y += dy * push
        forces[j].z += dz * push
      }
    }
    for (const edge of graph.edges) {
      const sourceIndex = indexById.get(edge.source)
      const targetIndex = indexById.get(edge.target)
      if (sourceIndex === undefined || targetIndex === undefined) continue
      const a = positions.get(edge.source)!
      const b = positions.get(edge.target)!
      const dx = b.x - a.x
      const dy = b.y - a.y
      const dz = b.z - a.z
      const distance = Math.max(1, Math.hypot(dx, dy, dz))
      const pull = (distance - 118) * 0.012 / distance
      forces[sourceIndex].x += dx * pull
      forces[sourceIndex].y += dy * pull
      forces[sourceIndex].z += dz * pull
      forces[targetIndex].x -= dx * pull
      forces[targetIndex].y -= dy * pull
      forces[targetIndex].z -= dz * pull
    }
    nodes.forEach((node, index) => {
      const point = positions.get(node.id)!
      point.x = Math.max(-330, Math.min(330, (point.x + forces[index].x) * 0.999))
      point.y = Math.max(-270, Math.min(270, (point.y + forces[index].y) * 0.999))
      point.z = Math.max(-280, Math.min(280, (point.z + forces[index].z) * 0.999))
    })
  }
  return { positions, degree }
}

function project(point: Point3, rotation: { yaw: number; pitch: number }, zoom: number) {
  const cosYaw = Math.cos(rotation.yaw)
  const sinYaw = Math.sin(rotation.yaw)
  const x = point.x * cosYaw + point.z * sinYaw
  const turnedZ = point.z * cosYaw - point.x * sinYaw
  const cosPitch = Math.cos(rotation.pitch)
  const sinPitch = Math.sin(rotation.pitch)
  const y = point.y * cosPitch - turnedZ * sinPitch
  const z = point.y * sinPitch + turnedZ * cosPitch
  const perspective = 760 / (760 - z)
  return { x: WIDTH / 2 + x * perspective * zoom, y: HEIGHT / 2 + y * perspective * zoom, z, perspective }
}

function NeuralGraphCanvas({ graph, selected, onSelect }: { graph: RepositoryGraph; selected: string | null; onSelect: (path: string) => void }) {
  const layout = useMemo(() => layoutGraph(graph), [graph])
  const nodesById = useMemo(() => new Map(graph.nodes.map((node) => [node.id, node])), [graph])
  const [rotation, setRotation] = useState(INITIAL_ROTATION)
  const [zoom, setZoom] = useState(1)
  const [hovered, setHovered] = useState<string | null>(null)
  const [playing, setPlaying] = useState(() => typeof window !== 'undefined' && !window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  const drag = useRef<{ x: number; y: number; yaw: number; pitch: number } | null>(null)
  const focus = hovered || selected

  useEffect(() => {
    if (!playing) return
    const timer = window.setInterval(() => {
      if (!drag.current && !hovered && document.visibilityState === 'visible') {
        setRotation((current) => ({ ...current, yaw: current.yaw + 0.003 }))
      }
    }, 50)
    return () => window.clearInterval(timer)
  }, [playing, hovered])

  const projected = useMemo(() => {
    const points = graph.nodes.map((node) => {
      const position = project(layout.positions.get(node.id)!, rotation, zoom)
      const radius = Math.max(4.5, Math.min(16, (5.5 + Math.sqrt(layout.degree.get(node.id) || 0) * 1.5) * position.perspective * zoom))
      return { id: node.id, x: position.x, y: position.y, z: position.z, radius } satisfies ProjectedPoint
    })
    return points.sort((a, b) => a.z - b.z)
  }, [graph, layout, rotation, zoom])
  const byId = useMemo(() => new Map(projected.map((point) => [point.id, point])), [projected])
  const related = useMemo(() => new Set(graph.edges.filter((edge) => edge.source === focus || edge.target === focus).flatMap((edge) => [edge.source, edge.target])), [graph, focus])
  const labels = useMemo(() => new Set([...graph.nodes].sort((a, b) => (layout.degree.get(b.id) || 0) - (layout.degree.get(a.id) || 0)).slice(0, 8).map((node) => node.id)), [graph, layout])
  const hoveredNode = hovered ? nodesById.get(hovered) : null
  const hoveredPoint = hovered ? byId.get(hovered) : null
  const imports = hovered ? graph.edges.filter((edge) => edge.source === hovered).length : 0
  const dependents = hovered ? graph.edges.filter((edge) => edge.target === hovered).length : 0

  return <div className="graph-canvas">
    <div className="graph-map-caption"><span className="graph-map-dot" /> LIVE SOURCE MAP <span>{graph.nodes.length} NODES / {graph.edges.length} LINKS</span></div>
    <svg
      className="graph-svg"
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      role="group"
      aria-label={`3D source graph with ${graph.nodes.length} files and ${graph.edges.length} imports`}
      onPointerDown={(event) => {
        if (event.button !== 0 || event.target !== event.currentTarget) return
        drag.current = { x: event.clientX, y: event.clientY, yaw: rotation.yaw, pitch: rotation.pitch }
        event.currentTarget.setPointerCapture(event.pointerId)
      }}
      onPointerMove={(event) => {
        const start = drag.current
        if (!start) return
        setRotation({ yaw: start.yaw + (event.clientX - start.x) * 0.008, pitch: Math.max(-1.1, Math.min(1.1, start.pitch - (event.clientY - start.y) * 0.006)) })
      }}
      onPointerUp={() => { drag.current = null }}
      onPointerCancel={() => { drag.current = null }}
    >
      <defs>
        <filter id="graph-node-glow" x="-200%" y="-200%" width="500%" height="500%"><feGaussianBlur stdDeviation="5" result="blur" /><feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
      </defs>
      <ellipse className="graph-orbit" cx="500" cy="350" rx="358" ry="151" />
      <ellipse className="graph-orbit graph-orbit-tilted" cx="500" cy="350" rx="255" ry="212" />
      {graph.edges.map((edge) => {
        const a = byId.get(edge.source)
        const b = byId.get(edge.target)
        if (!a || !b) return null
        const active = focus && (edge.source === focus || edge.target === focus)
        const opacity = active ? 0.88 : focus ? 0.045 : Math.max(0.1, Math.min(0.35, 0.22 + (a.z + b.z) / 1400))
        return <line key={`${edge.source}:${edge.target}`} x1={a.x} y1={a.y} x2={b.x} y2={b.y} className={`graph-link ${active ? 'is-active' : ''}`} style={{ opacity }} />
      })}
      {projected.map((point) => {
        const node = nodesById.get(point.id)!
        const active = focus === point.id
        const adjacent = related.has(point.id)
        const opacity = active ? 1 : focus && !adjacent ? 0.24 : Math.max(0.52, Math.min(1, 0.75 + point.z / 900))
        return <g key={node.id} className={`graph-neuron ${active ? 'is-active' : ''}`} style={{ opacity }} role="button" tabIndex={0} aria-label={`Inspect ${node.path}, ${node.lineCount} lines`} onMouseEnter={() => setHovered(node.id)} onMouseLeave={() => setHovered(null)} onFocus={() => setHovered(node.id)} onBlur={() => setHovered(null)} onClick={() => onSelect(node.id)} onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); onSelect(node.id) } }}>
          <title>{node.path}</title>
          {active && <circle className="graph-neuron-glow" cx={point.x} cy={point.y} r={point.radius + 7} filter="url(#graph-node-glow)" />}
          <circle className="graph-neuron-hit" cx={point.x} cy={point.y} r={Math.max(17, point.radius + 8)} />
          <circle className="graph-neuron-ring" cx={point.x} cy={point.y} r={point.radius + 6} />
          <circle className="graph-neuron-shell" cx={point.x} cy={point.y} r={point.radius + 2.5} />
          <circle className="graph-neuron-core" cx={point.x} cy={point.y} r={Math.max(2.3, point.radius * .48)} />
          {(active || labels.has(node.id)) && <text className="graph-neuron-label" x={point.x + point.radius + 10} y={point.y + 4}>{node.label.length > 22 ? node.label.slice(0, 20) + '…' : node.label}</text>}
        </g>
      })}
    </svg>
    {hoveredNode && hoveredPoint && <div className="graph-tooltip" style={{ left: `${Math.min(72, Math.max(5, hoveredPoint.x / WIDTH * 100))}%`, top: `${Math.min(67, Math.max(9, hoveredPoint.y / HEIGHT * 100))}%` }}>
      <span>FILE / {hoveredNode.language}</span>
      <strong>{hoveredNode.label}</strong>
      <small>{hoveredNode.path}</small>
      <div>{hoveredNode.lineCount} lines <b>·</b> {imports} imports <b>·</b> {dependents} dependents</div>
      <pre>{hoveredNode.preview.split('\n').slice(0, 4).join('\n') || 'No source preview available.'}</pre>
    </div>}
    <div className="graph-controls" aria-label="Graph view controls">
      <button type="button" onClick={() => setZoom((value) => Math.min(2.3, value * 1.22))} aria-label="Zoom in" title="Zoom in"><ZoomIn size={16} /></button>
      <button type="button" onClick={() => setZoom((value) => Math.max(0.65, value / 1.22))} aria-label="Zoom out" title="Zoom out"><ZoomOut size={16} /></button>
      <button type="button" onClick={() => { setZoom(1); setRotation(INITIAL_ROTATION) }} aria-label="Reset graph view" title="Reset graph view"><Maximize2 size={16} /></button>
      <button type="button" onClick={() => setPlaying((value) => !value)} aria-label={playing ? 'Pause graph rotation' : 'Resume graph rotation'} title={playing ? 'Pause rotation' : 'Resume rotation'}>{playing ? <Pause size={15} /> : <Play size={15} />}</button>
    </div>
    <div className="graph-hint">DRAG TO ROTATE · HOVER TO EXPLORE · CLICK TO PIN</div>
  </div>
}

export function GraphCanvas({ graph, selected, onSelect }: { graph: RepositoryGraph; selected: string | null; onSelect: (path: string) => void }) {
  const [mode, setMode] = useState<'neural' | 'simple'>(() => {
    try { return localStorage.getItem('archrepo.graph-mode') === 'simple' ? 'simple' : 'neural' } catch { return 'neural' }
  })

  useEffect(() => {
    try { localStorage.setItem('archrepo.graph-mode', mode) } catch { /* The view still switches without storage. */ }
  }, [mode])

  return <div className="graph-mode-shell">
    {mode === 'simple' ? <SimpleGraphCanvas graph={graph} selected={selected} onSelect={onSelect} /> : <NeuralGraphCanvas graph={graph} selected={selected} onSelect={onSelect} />}
    <button type="button" className="graph-mode-toggle" onClick={() => setMode((current) => current === 'neural' ? 'simple' : 'neural')} aria-label={mode === 'neural' ? 'Switch to simple mode' : 'Switch to neural mode'} title={mode === 'neural' ? 'Switch to simple mode' : 'Switch to neural mode'}>
      {mode === 'neural' ? <Grid2X2 size={14} /> : <Network size={14} />}
      <span>{mode === 'neural' ? 'Simple mode' : 'Neural mode'}</span>
    </button>
  </div>
}
