import { ArrowLeft, ArrowRight, Check, GitBranch, LockKeyhole, Globe2, FolderGit2 } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { Brand } from '../components/common/Brand'
import { Button } from '../components/common/Button'
import { useAuth } from '../contexts/AuthContext'
import { useRepositories } from '../contexts/RepositoriesContext'
import { mockRepositories } from '../data/mockData'

const steps = ['Welcome', 'GitHub account', 'Choose repository']

export function Onboarding() {
  const [step, setStep] = useState(0)
  const [selected, setSelected] = useState<string | null>(null)
  const { user, finishOnboarding } = useAuth()
  const { connect } = useRepositories()
  const navigate = useNavigate()

  const next = () => {
    if (step < 2) { setStep(step + 1); return }
    if (selected) { connect(selected); finishOnboarding(); navigate(`/workspace/${selected}`) }
  }

  return <div className="onboarding-page">
    <header className="onboarding-header"><Brand to="/dashboard" /><Link to="/dashboard">Skip for now <ArrowRight size={15} /></Link></header>
    <main className="onboarding-main">
      <div className="step-indicator" aria-label={`Step ${step + 1} of 3`}>
        {steps.map((label, index) => <div className={`step-item ${index === step ? 'current' : ''} ${index < step ? 'done' : ''}`} key={label}><span>{index < step ? <Check size={14} /> : `0${index + 1}`}</span><strong>{label}</strong></div>)}
      </div>
      <div className="onboarding-card">
        {step === 0 && <>
          <div className="onboarding-icon"><FolderGit2 size={27} /></div>
          <p className="eyebrow">STEP 01 / 03</p><h1>A better way to get oriented.</h1>
          <p className="muted">ArchRepo is a place to explore a repository and build a mental map of how it fits together. For now, you can try the interface with sample projects.</p>
          <div className="onboarding-note">Your GitHub account is connected. Repository imports will be available in the next phase.</div>
        </>}
        {step === 1 && <>
          <div className="onboarding-icon"><GitBranch size={27} /></div>
          <p className="eyebrow">STEP 02 / 03</p><h1>GitHub account connected</h1>
          <p className="muted">You signed in as @{user?.login}. ArchRepo can identify your account; repository access and imports are coming next.</p>
          <div className="connect-github-card connected"><GitBranch size={22} /><span><strong>{user?.name}</strong><small>@{user?.login} on GitHub</small></span><Check size={19} /></div>
        </>}
        {step === 2 && <>
          <div className="onboarding-icon"><FolderGit2 size={27} /></div>
          <p className="eyebrow">STEP 03 / 03</p><h1>Choose a sample repository</h1>
          <p className="muted">Pick a sample project to open in your workspace. GitHub repository imports are not connected yet.</p>
          <div className="onboarding-repos">{mockRepositories.map((repo) => <button key={repo.id} className={`onboarding-repo ${selected === repo.id ? 'selected' : ''}`} aria-pressed={selected === repo.id} onClick={() => setSelected(repo.id)}><span className="repo-select-indicator">{selected === repo.id && <Check size={13} />}</span><span className="onboarding-repo-body"><strong>{repo.owner} / {repo.name}</strong><small>{repo.description}</small><span className="onboarding-repo-meta">{repo.visibility === 'Private' ? <LockKeyhole size={12} /> : <Globe2 size={12} />}{repo.visibility}<span className="meta-divider">·</span>{repo.language}</span></span></button>)}</div>
        </>}
        <div className="onboarding-footer"><Button variant="ghost" onClick={() => step ? setStep(step - 1) : navigate('/dashboard')}><ArrowLeft size={16} /> Back</Button><Button onClick={next} disabled={step === 2 && !selected}>{step === 2 ? 'Open workspace' : 'Continue'} <ArrowRight size={16} /></Button></div>
      </div>
      <p className="onboarding-caption">Repository examples are sample data saved in your browser.</p>
    </main>
  </div>
}
