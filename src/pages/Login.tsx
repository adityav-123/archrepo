import { ArrowLeft, ArrowRight, GitBranch } from 'lucide-react'
import { Link, Navigate, useSearchParams } from 'react-router'
import { Brand } from '../components/common/Brand'
import { Button } from '../components/common/Button'
import { LogoMark } from '../components/common/LogoMark'
import { useAuth } from '../contexts/AuthContext'

const errors: Record<string, string> = {
  not_configured: 'GitHub sign in is not configured yet. Add your GitHub App credentials to .env.local and restart the server.',
  invalid_state: 'The sign in session expired or could not be verified. Please try again.',
  access_denied: 'GitHub authorization was cancelled. You can try again whenever you are ready.',
  exchange_failed: 'We could not complete GitHub sign in. Please try again.',
}

export function Login() {
  const { isSignedIn, isLoading, signIn } = useAuth()
  const [params] = useSearchParams()
  const error = params.get('error')
  if (isLoading) return <div className="auth-loading">Checking your GitHub session…</div>
  if (isSignedIn) return <Navigate to="/dashboard" replace />
  return <div className="auth-page">
    <header className="auth-header"><Brand /></header>
    <main className="auth-card">
      <div className="auth-emblem"><LogoMark /></div>
      <p className="eyebrow">WELCOME TO ARCHREPO</p>
      <h1>Get a clearer view of your code.</h1>
      <p className="muted">Sign in with GitHub to open your workspace.</p>
      {error && <p className="auth-error" role="alert">{errors[error] || errors.exchange_failed}</p>}
      <Button className="auth-button" onClick={signIn}><GitBranch size={19} /> Continue with GitHub <ArrowRight size={17} /></Button>
      <p className="auth-disclaimer">GitHub verifies your account. Repository access will be requested separately when that feature is available.</p>
    </main>
    <Link className="back-link" to="/"><ArrowLeft size={16} /> Back to home</Link>
  </div>
}
