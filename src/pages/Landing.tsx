import { useCallback, useState } from 'react'
import { Brand } from '../components/common/Brand'
import { HalftoneBackground } from '../components/common/HalftoneBackground'
import { LandingSignInPanel } from '../components/common/LandingSignInPanel'
import '../Landing.css'
 
// Converted from the GIF in public/ so the canvas can sample every frame.
const BACKGROUND_VIDEO = '/landing-background.mp4'
 
export function Landing() {
  const [panelOpen, setPanelOpen] = useState(false)
  const closePanel = useCallback(() => setPanelOpen(false), [])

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
          <button type="button" className="lp-chip lp-chip-link" onClick={() => setPanelOpen(true)}>
            Sign in
          </button>
          <button type="button" className="lp-chip lp-chip-link lp-chip-solid" onClick={() => setPanelOpen(true)}>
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
      <LandingSignInPanel open={panelOpen} onClose={closePanel} />
    </div>
  )
}
 
