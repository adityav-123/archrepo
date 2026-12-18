import { CalendarDays } from 'lucide-react'
import type { RepositoryInsight } from '../../types'

const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

export function ConsistencyHeatmap({ insight, loading }: { insight: RepositoryInsight | null; loading: boolean }) {
  const heatmap = insight?.heatmap
  const active = heatmap?.filter((count) => count > 0).length || 0
  const level = (count: number) => count === 0 ? 0 : Math.min(4, Math.ceil(Math.log2(count + 1)))

  return <section className="analytics-card heatmap-card" aria-labelledby="heatmap-title">
    <div className="analytics-card-heading"><div><span className="analytics-kicker"><CalendarDays size={14} /> CONSISTENCY</span><h2 id="heatmap-title">Contribution rhythm</h2><p>Default branch · last 16 weeks</p></div><span className="heatmap-count"><strong>{heatmap ? active : '—'}</strong> active days</span></div>
    {heatmap ? <><div className="heatmap-content"><div className="heatmap-day-labels" aria-hidden="true">{days.map((day) => <span key={day}>{day}</span>)}</div><div className="heatmap-grid" role="img" aria-label={`${active} active days over 16 weeks`}>{heatmap.map((count, index) => <span key={index} className={`heatmap-cell heatmap-level-${level(count)}`} title={`Week ${Math.floor(index / 7) + 1}, ${days[index % 7]}: ${count} commits`} />)}</div></div><div className="heatmap-footer"><span>16 WEEKS AGO</span><span className="heatmap-legend">LESS <i className="heatmap-level-0" /><i className="heatmap-level-1" /><i className="heatmap-level-2" /><i className="heatmap-level-3" /><i className="heatmap-level-4" /> MORE</span><span>NOW</span></div></> : <p className="analytics-empty">{loading ? 'Loading commit history from GitHub…' : insight?.activityStatus === 'pending' ? 'GitHub is preparing commit statistics. Refresh shortly.' : 'Commit history is unavailable for this repository.'}</p>}
  </section>
}
