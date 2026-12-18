import { ArrowLeft, ArrowRight, GitBranch } from 'lucide-react'
import { Link, Navigate, useNavigate } from 'react-router'
import { Brand } from '../components/common/Brand'
import { Button } from '../components/common/Button'
import { LogoMark } from '../components/common/LogoMark'
import { useAuth } from '../contexts/AuthContext'

export function Login() {
  const { isSignedIn, signIn } = useAuth()
  const navigate = useNavigate()
  if (isSignedIn) return <Navigate to="/dashboard" replace />
  return <div className="auth-page"><header className="auth-header"><Brand /></header><main className="auth-card"><div className="auth-emblem"><LogoMark /></div><p className="eyebrow">WELCOME TO ARCHREPO</p><h1>Get a clearer view of your code.</h1><p className="muted">Sign in to explore the frontend demo and set up a sample repository.</p><Button className="auth-button" onClick={() => { signIn(); navigate('/dashboard') }}><GitBranch size={19} /> Continue with GitHub <ArrowRight size={17} /></Button><p className="auth-disclaimer">This is a mock sign in. No GitHub connection is made. In a future release, access will let you choose repositories to explore.</p></main><Link className="back-link" to="/"><ArrowLeft size={16} /> Back to home</Link></div>
}
