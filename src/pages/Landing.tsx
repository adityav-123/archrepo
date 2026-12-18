import { useCallback, useState } from 'react'
import { useSearchParams } from 'react-router'
import { Brand } from '../components/common/Brand'
import { HalftoneBackground } from '../components/common/HalftoneBackground'
import { LandingSignInPanel } from '../components/common/LandingSignInPanel'
import '../Landing.css'
 
// Converted from the GIF in public/ so the canvas can sample every frame.
const BACKGROUND_VIDEO = '/landing-background.mp4'
 
export function Landing() {
  const [params, setParams] = useSearchParams()
  const error = params.get('error')
  const [manualPanelOpen, setManualPanelOpen] = useState(false)
  const panelOpen = manualPanelOpen || Boolean(error || params.has('signin'))
  const closePanel = useCallback(() => {
    setManualPanelOpen(false)
    if (params.has('error') || params.has('signin')) setParams({}, { replace: true })
  }, [params, setParams])

  return (
    <div className="lp">
      <HalftoneBackground className="lp-canvas" src={BACKGROUND_VIDEO} />
      <div className="lp-shade" aria-hidden="true" />
 
      <header className="lp-nav">
        <div className="lp-chip">
          <Brand />
        </div>
        <nav className={`lp-nav-links ${panelOpen ? 'is-hidden' : ''}`} aria-label="Primary" inert={panelOpen}>
          <a className="lp-chip lp-chip-link" href="https://github.com/adityav-123/archrepo.git" target="_blank" rel="noreferrer">
            GitHub
          </a>
          <button type="button" className="lp-chip lp-chip-link" onClick={() => setManualPanelOpen(true)}>
            Sign in
          </button>
          <button type="button" className="lp-chip lp-chip-link lp-chip-solid" onClick={() => setManualPanelOpen(true)}>
            Get started
          </button>
        </nav>
      </header>
 
      <main className="lp-hero">
        <h1>
          Understand your codebase.
          <br />
          See how everything connects.
        </h1>
        <p>An open-source workspace for exploring unfamiliar projects. Early preview.</p>
      </main>
      <LandingSignInPanel open={panelOpen} onClose={closePanel} error={error} />
    </div>
  )
}
 
