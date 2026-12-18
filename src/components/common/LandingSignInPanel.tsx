import { useEffect, useRef } from 'react'
import { ArrowRight, GitBranch, X } from 'lucide-react'
import { useNavigate } from 'react-router'
import { useAuth } from '../../contexts/AuthContext'

type Props = {
  open: boolean
  onClose: () => void
}

export function LandingSignInPanel({ open, onClose }: Props) {
  const { isSignedIn, signIn } = useAuth()
  const navigate = useNavigate()
  const panelRef = useRef<HTMLElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) return

    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null
    closeRef.current?.focus()

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose()
        return
      }
      if (event.key !== 'Tab') return

      const focusable = panelRef.current?.querySelectorAll<HTMLElement>('button:not([disabled]), a[href]')
      if (!focusable?.length) return
      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      previousFocus?.focus()
    }
  }, [open, onClose])

  const continueToDashboard = () => {
    if (isSignedIn) navigate('/dashboard')
    else signIn()
  }

  return (
    <>
      <div className={`lp-panel-backdrop ${open ? 'is-open' : ''}`} aria-hidden="true" onClick={onClose} />
      <aside
        ref={panelRef}
        className={`lp-panel ${open ? 'is-open' : ''}`}
        role="dialog"
        aria-modal={open}
        aria-hidden={!open}
        aria-labelledby="lp-panel-title"
        inert={!open}
      >
        <div className="lp-panel-top">
          <button ref={closeRef} type="button" className="lp-panel-close" onClick={onClose} aria-label="Close sign in panel"><X size={20} /></button>
        </div>

        <div className="lp-panel-content">
          <div className="lp-panel-icon"><GitBranch size={25} strokeWidth={1.6} /></div>
          <p className="lp-panel-kicker">WELCOME TO ARCHREPO</p>
          <h2 id="lp-panel-title">Your codebase,<br />in focus.</h2>
          <p className="lp-panel-description">Sign in with GitHub to explore the workspace and sample repositories.</p>
          <button type="button" className="lp-panel-cta" onClick={continueToDashboard}>
            <GitBranch size={18} />
            <span>{isSignedIn ? 'Continue to dashboard' : 'Continue with GitHub'}</span>
            <ArrowRight size={18} />
          </button>
          <p className="lp-panel-note">GitHub verifies your account. You choose which repositories the app can access when you install it.</p>
        </div>

        <div className="lp-panel-bottom"><span>ARCHREPO / EARLY PREVIEW</span><span>01 — 01</span></div>
      </aside>
    </>
  )
}
