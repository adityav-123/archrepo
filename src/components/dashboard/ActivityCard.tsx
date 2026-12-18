import { Activity, ArrowUpRight } from 'lucide-react'
import type { MockInsight } from '../../data/mockInsights'

export function ActivityCard({ insight }: { insight: MockInsight }) {
  const points = insight.cadence.map((value, index) => ({ x: 18 + index * 54, y: 154 - value * 1.55 }))
  const line = points.map(({ x, y }, index) => `${index ? 'L' : 'M'} ${x} ${y}`).join(' ')
  const area = `${line} L ${points.at(-1)?.x ?? 612} 158 L 18 158 Z`
  const last = points.at(-1)!

  return <section className="analytics-card activity-card" aria-labelledby="activity-title">
    <div className="analytics-card-heading"><div><span className="analytics-kicker"><Activity size={14} /> REPOSITORY ACTIVITY</span><h2 id="activity-title">Commit cadence</h2><p>Sample commits across the last 12 weeks</p></div><ArrowUpRight size={16} className="analytics-corner-icon" /></div>
    <div className="activity-value"><strong>{insight.commits}</strong><span>sample commits</span></div>
    <div className="activity-chart" role="img" aria-label="Sample commit activity trending upward over 12 weeks">
      <svg viewBox="0 0 630 170" preserveAspectRatio="none" aria-hidden="true">
        <defs><linearGradient id="activity-fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="currentColor" stopOpacity=".24" /><stop offset="100%" stopColor="currentColor" stopOpacity="0" /></linearGradient></defs>
        {[34, 74, 114, 154].map((y) => <line key={y} x1="18" x2="612" y1={y} y2={y} className="activity-grid-line" />)}
        <path d={area} fill="url(#activity-fill)" />
        <path d={line} className="activity-line" pathLength="1" />
        <circle cx={last.x} cy={last.y} r="5" className="activity-end-dot" />
      </svg>
      <div className="activity-axis"><span>12 WEEKS AGO</span><span>THIS WEEK</span></div>
    </div>
    <div className="activity-facts"><div><strong>{insight.activeDays}</strong><span>active days / 30</span></div><div><strong>{insight.files}</strong><span>files in sample</span></div><div><strong>{insight.contributors}</strong><span>contributors</span></div></div>
  </section>
}
