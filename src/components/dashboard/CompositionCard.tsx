import { Blocks } from 'lucide-react'
import type { RepositoryInsight } from '../../types'

const tones = ['#ededee', '#aaaab0', '#626269', '#39393f']

export function CompositionCard({ insight, loading }: { insight: RepositoryInsight | null; loading: boolean }) {
  const languages = insight?.languages || []
  let offset = 0
  const segments = languages.map((item, index) => {
    const start = offset
    offset += item.percent
    return `${tones[index % tones.length]} ${start}% ${offset}%`
  })

  return <section className="analytics-card composition-card" aria-labelledby="composition-title">
    <div className="analytics-card-heading"><div><span className="analytics-kicker"><Blocks size={14} /> CODEBASE MIX</span><h2 id="composition-title">Languages</h2><p>GitHub language bytes</p></div></div>
    <span className="composition-halftone" aria-hidden="true" />
    {languages.length ? <><div className="composition-visual"><div className="composition-donut" style={{ background: `conic-gradient(${segments.join(', ')})` }} role="img" aria-label={languages.map((item) => `${item.name} ${item.percent}%`).join(', ')}><div><strong>{languages[0].percent}%</strong><span>{languages[0].name}</span></div></div></div><div className="composition-legend">{languages.map((item, index) => <div key={item.name}><span><i style={{ background: tones[index % tones.length] }} />{item.name}</span><strong>{item.percent}%</strong></div>)}</div></> : <p className="analytics-empty">{loading ? 'Loading languages from GitHub…' : 'No language data available.'}</p>}
  </section>
}
