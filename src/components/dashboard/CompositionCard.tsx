import { Blocks } from 'lucide-react'
import type { MockInsight } from '../../data/mockInsights'

const tones = ['#ededee', '#aaaab0', '#626269', '#39393f']

export function CompositionCard({ insight }: { insight: MockInsight }) {
  let offset = 0
  const segments = insight.languages.map((item, index) => {
    const start = offset
    offset += item.percent
    return `${tones[index % tones.length]} ${start}% ${offset}%`
  })

  return <section className="analytics-card composition-card" aria-labelledby="composition-title">
    <div className="analytics-card-heading"><div><span className="analytics-kicker"><Blocks size={14} /> CODEBASE MIX</span><h2 id="composition-title">Languages</h2><p>Sample file composition</p></div></div>
    <span className="composition-halftone" aria-hidden="true" />
    <div className="composition-visual"><div className="composition-donut" style={{ background: `conic-gradient(${segments.join(', ')})` }} role="img" aria-label={insight.languages.map((item) => `${item.name} ${item.percent}%`).join(', ')}><div><strong>{insight.languages[0].percent}%</strong><span>{insight.languages[0].name}</span></div></div></div>
    <div className="composition-legend">{insight.languages.map((item, index) => <div key={item.name}><span><i style={{ background: tones[index % tones.length] }} />{item.name}</span><strong>{item.percent}%</strong></div>)}</div>
  </section>
}
