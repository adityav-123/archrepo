import { CalendarDays } from 'lucide-react'
import type { MockInsight } from '../../data/mockInsights'

const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

export function ConsistencyHeatmap({ insight }: { insight: MockInsight }) {
  const active = insight.heatmap.filter((level) => level > 0).length

  return <section className="analytics-card heatmap-card" aria-labelledby="heatmap-title">
    <div className="analytics-card-heading"><div><span className="analytics-kicker"><CalendarDays size={14} /> CONSISTENCY</span><h2 id="heatmap-title">Contribution rhythm</h2><p>Sample activity over 16 weeks</p></div><span className="heatmap-count"><strong>{active}</strong> active days</span></div>
    <div className="heatmap-content"><div className="heatmap-day-labels" aria-hidden="true">{days.map((day) => <span key={day}>{day}</span>)}</div><div className="heatmap-grid" role="img" aria-label={`Sample consistency heatmap with ${active} active days over 16 weeks`}>{insight.heatmap.map((level, index) => <span key={index} className={`heatmap-cell heatmap-level-${level}`} title={`Week ${Math.floor(index / 7) + 1}, ${days[index % 7]}: sample activity level ${level}`} />)}</div></div>
    <div className="heatmap-footer"><span>16 WEEKS AGO</span><span className="heatmap-legend">LESS <i className="heatmap-level-0" /><i className="heatmap-level-1" /><i className="heatmap-level-2" /><i className="heatmap-level-3" /><i className="heatmap-level-4" /> MORE</span><span>NOW</span></div>
  </section>
}
