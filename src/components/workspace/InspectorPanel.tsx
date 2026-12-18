import { ArrowUpRight, Bot, FileCode2, Link2, Send } from 'lucide-react'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import type { GraphEdge, RepositoryGraph } from '../../types'

type Props = {
  selectedFile: string | null
  graph: RepositoryGraph | null
  onSelect: (path: string) => void
}

function RelationList({ title, edges, direction, onSelect }: { title: string; edges: GraphEdge[]; direction: 'target' | 'source'; onSelect: (path: string) => void }) {
  return <section className="inspector-section">
    <div className="inspector-section-heading"><h3>{title}</h3><span>{edges.length}</span></div>
    {edges.length ? <div className="inspector-relation-list">{edges.map((edge) => {
      const path = edge[direction]
      return <button className="inspector-relation" key={path} type="button" onClick={() => onSelect(path)} title={path}>
        <span className="inspector-relation-dot" />
        <span className="inspector-relation-name"><strong>{path.split('/').at(-1)}</strong><small>{path}</small></span>
        <span className="inspector-relation-line">:{edge.line}</span>
      </button>
    })}</div> : <p className="inspector-section-empty">No resolved local {direction === 'target' ? 'imports' : 'dependents'}.</p>}
  </section>
}

export function InspectorPanel({ selectedFile, graph, onSelect }: Props) {
  const [tab, setTab] = useState<'inspector' | 'ai'>('inspector')
  const [draft, setDraft] = useState('')
  const [messages, setMessages] = useState<string[]>([])
  const scrollRef = useRef<HTMLDivElement>(null)
  const aiMessagesRef = useRef<HTMLDivElement>(null)
  const node = graph?.nodes.find((item) => item.path === selectedFile)
  const imports = graph?.edges.filter((edge) => edge.source === selectedFile) || []
  const importedBy = graph?.edges.filter((edge) => edge.target === selectedFile) || []

  useEffect(() => {
    if (selectedFile) setTab('inspector')
    scrollRef.current?.scrollTo({ top: 0 })
  }, [selectedFile])
  useEffect(() => {
    const container = aiMessagesRef.current
    if (container) container.scrollTop = container.scrollHeight
  }, [messages, tab])

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (draft.trim()) { setMessages((current) => [...current, draft.trim()]); setDraft('') }
  }

  return <aside className="inspector-panel">
    <div className="inspector-tabs" role="tablist" aria-label="Workspace details">
      <button id="inspector-tab" role="tab" aria-controls="inspector-view" aria-selected={tab === 'inspector'} className={tab === 'inspector' ? 'active' : ''} onClick={() => setTab('inspector')}><FileCode2 size={14} /> Inspector</button>
      <button id="assistant-tab" role="tab" aria-controls="assistant-view" aria-selected={tab === 'ai'} className={tab === 'ai' ? 'active' : ''} onClick={() => setTab('ai')}><Bot size={14} /> AI Assistant</button>
    </div>

    {tab === 'inspector' ? <>
      <div className="inspector-summary">
        <span className="inspector-summary-kicker">ACTIVE NODE <i>{node ? 'INDEXED' : selectedFile ? 'FILE' : 'NONE'}</i></span>
        <div className="inspector-summary-main">
          <div className="inspector-summary-icon"><FileCode2 size={19} /></div>
          <div><h2>{selectedFile?.split('/').at(-1) || 'No file selected'}</h2><p>{selectedFile || 'Choose a node in the map or explorer'}</p></div>
        </div>
        {node && <div className="inspector-summary-stats"><span><strong>{imports.length}</strong> imports</span><span><strong>{importedBy.length}</strong> dependents</span><span><strong>{node.lineCount}</strong> lines</span></div>}
      </div>
      <div id="inspector-view" className="inspector-content" role="tabpanel" aria-labelledby="inspector-tab" tabIndex={0} ref={scrollRef}>
        {selectedFile ? node ? <>
          <section className="inspector-section">
            <div className="inspector-section-heading"><h3>FILE DETAILS</h3></div>
            <div className="inspector-detail"><span>Language</span><strong>{node.language}</strong></div>
            <div className="inspector-detail"><span>Snapshot</span><strong>{graph?.commitSha.slice(0, 7)}</strong></div>
            <a className="inspector-source-link" href={node.url} target="_blank" rel="noreferrer">Open source on GitHub <ArrowUpRight size={13} /></a>
          </section>
          <RelationList title="IMPORTS" edges={imports} direction="target" onSelect={onSelect} />
          <RelationList title="IMPORTED BY" edges={importedBy} direction="source" onSelect={onSelect} />
          <section className="inspector-section">
            <div className="inspector-section-heading"><h3>SOURCE PREVIEW</h3><span>28 LINES</span></div>
            <pre className="inspector-code">{node.preview}</pre>
            <p className="inspector-section-empty">From the indexed commit. Open GitHub for the full file.</p>
          </section>
        </> : <div className="inspector-empty"><Link2 size={24} /><h2>File not indexed</h2><p>{graph ? 'This file is outside the supported source or size limits.' : 'Analyze the branch to inspect source and import relationships.'}</p></div>
          : <div className="inspector-empty"><FileCode2 size={25} /><h2>Nothing selected</h2><p>Choose a node in the graph or a file in the explorer.</p></div>}
      </div>
    </> : <div id="assistant-view" className="ai-panel" role="tabpanel" aria-labelledby="assistant-tab">
      <div className="ai-messages" ref={aiMessagesRef} aria-live="polite" tabIndex={0}>
        <div className="ai-intro"><span><Bot size={21} /></span><h2>Ask about your codebase</h2><p>AI assistance is not connected yet. Messages here stay local to this page.</p></div>
        {messages.map((message, index) => <div className="local-message" key={`${message}-${index}`}>{message}</div>)}
      </div>
      <div className="ai-composer-dock">
        <form onSubmit={submit} className="ai-composer"><label className="sr-only" htmlFor="ai-message">Message</label><input id="ai-message" placeholder="Type a message..." value={draft} onChange={(event) => setDraft(event.target.value)} /><button aria-label="Add message locally" disabled={!draft.trim()}><Send size={17} /></button></form>
        <p className="ai-note">LOCAL INPUT ONLY · NO AI RESPONSE</p>
      </div>
    </div>}
  </aside>
}
