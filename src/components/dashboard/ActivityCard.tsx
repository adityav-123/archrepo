import { Activity, ArrowUpRight } from 'lucide-react'
import type { RepositoryInsight } from '../../types'

type ChartPoint = { x: number; y: number }

// Keep the curve inside each pair of weekly values while smoothing the joins.
function smoothPath(points: ChartPoint[]) {
  if (!points.length) return ''
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`

  const deltas = points.slice(1).map((point, index) =>
    (point.y - points[index].y) / (point.x - points[index].x),
  )
  const slopes = points.map((_, index) => {
    if (index === 0) return deltas[0]
    if (index === points.length - 1) return deltas[deltas.length - 1]
    const before = deltas[index - 1]
    const after = deltas[index]
    return before * after <= 0 ? 0 : 2 * before * after / (before + after)
  })

  return points.slice(1).reduce((path, point, index) => {
    const previous = points[index]
    const third = (point.x - previous.x) / 3
    return `${path} C ${previous.x + third} ${previous.y + slopes[index] * third} ${point.x - third} ${point.y - slopes[index + 1] * third} ${point.x} ${point.y}`
  }, `M ${points[0].x} ${points[0].y}`)
}

export function ActivityCard({ insight, loading }: { insight: RepositoryInsight | null; loading: boolean }) {
  const cadence = insight?.cadence
  const max = Math.max(1, ...(cadence || []))
  const points = cadence?.map((value, index) => ({ x: 18 + index * 54, y: 154 - value / max * 125 })) || []
  const line = smoothPath(points)
  const area = points.length ? `${line} L ${points.at(-1)!.x} 158 L ${points[0].x} 158 Z` : ''
  const last = points.at(-1)
  const unavailable = loading ? 'Loading GitHub activity…' : insight?.activityStatus === 'pending' ? 'GitHub is preparing commit statistics. Refresh shortly.' : 'Commit statistics are unavailable for this repository.'

  return <section className="analytics-card activity-card" aria-labelledby="activity-title">
    <div className="analytics-card-heading"><div><span className="analytics-kicker"><Activity size={14} /> REPOSITORY ACTIVITY</span><h2 id="activity-title">Commit cadence</h2><p>Default branch · last 12 weeks</p></div><ArrowUpRight size={16} className="analytics-corner-icon" /></div>
    <div className="activity-value"><strong>{insight?.commits ?? '—'}</strong><span>commits / 12 weeks</span></div>
    <div className="activity-chart" role="img" aria-label={cadence ? `Weekly commits over 12 weeks: ${cadence.join(', ')}` : unavailable}>
      {cadence ? <svg viewBox="0 0 630 170" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="activity-fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="currentColor" stopOpacity=".24" /><stop offset="100%" stopColor="currentColor" stopOpacity="0" /></linearGradient></defs>{[34, 74, 114, 154].map((y) => <line key={y} x1="18" x2="612" y1={y} y2={y} className="activity-grid-line" />)}<path d={area} fill="url(#activity-fill)" /><path d={line} className="activity-line" pathLength="1" />{last && <circle cx={last.x} cy={last.y} r="5" className="activity-end-dot" />}</svg> : <p className="analytics-empty">{unavailable}</p>}
      <div className="activity-axis"><span>12 WEEKS AGO</span><span>THIS WEEK</span></div>
    </div>
    <div className="activity-facts"><div><strong>{insight?.activeDays ?? '—'}</strong><span>active days / 30</span></div><div><strong>{insight?.files == null ? '—' : `${insight.files}${insight.filesTruncated ? '+' : ''}`}</strong><span>files on default branch</span></div><div><strong>{insight?.contributors == null ? '—' : `${insight.contributors}${insight.contributorsTruncated ? '+' : ''}`}</strong><span>contributors</span></div></div>
  </section>
}
