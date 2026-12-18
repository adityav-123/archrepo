import { ArrowLeft, ArrowRight, Check, GitBranch, LockKeyhole, Globe2, FolderGit2, RefreshCw } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { Brand } from '../components/common/Brand'
import { Button } from '../components/common/Button'
import { useAuth } from '../contexts/AuthContext'
import { useRepositories } from '../contexts/RepositoriesContext'
import type { Repository } from '../types'

const steps = ['Welcome', 'GitHub account', 'Choose repository']

export function Onboarding() {
  const [step, setStep] = useState(0)
  const [selected, setSelected] = useState<string | null>(null)
  const { user, finishOnboarding } = useAuth()
  const { available, installations, connect, loading, error, installationCount, refresh } = useRepositories()
  const navigate = useNavigate()

  const next = () => {
    if (step < 2) { setStep(step + 1); return }
    if (selected) { connect(selected); finishOnboarding(); navigate(`/workspace/${selected}`) }
  }
  const choice = (repo: Repository) => <button key={repo.id} className={`onboarding-repo ${selected === repo.id ? 'selected' : ''}`} aria-pressed={selected === repo.id} onClick={() => setSelected(repo.id)}><span className="repo-select-indicator">{selected === repo.id && <Check size={13} />}</span><span className="onboarding-repo-body"><strong>{repo.owner} / {repo.name}</strong><small>{repo.description || 'No repository description'}</small><span className="onboarding-repo-meta">{repo.visibility === 'Private' ? <LockKeyhole size={12} /> : <Globe2 size={12} />}{repo.visibility}<span className="meta-divider">·</span>{repo.language}</span></span></button>

  return <div className="onboarding-page"><header className="onboarding-header"><Brand to="/dashboard" /><Link to="/dashboard">Skip for now <ArrowRight size={15} /></Link></header><main className="onboarding-main">
    <div className="step-indicator" aria-label={`Step ${step + 1} of 3`}>{steps.map((label, index) => <div className={`step-item ${index === step ? 'current' : ''} ${index < step ? 'done' : ''}`} key={label}><span>{index < step ? <Check size={14} /> : `0${index + 1}`}</span><strong>{label}</strong></div>)}</div>
    <div className="onboarding-card">
      {step === 0 && <><div className="onboarding-icon"><FolderGit2 size={27} /></div><p className="eyebrow">STEP 01 / 03</p><h1>Explore your own repositories.</h1><p className="muted">ArchRepo shows repository activity, language mix, and a browsable file tree from GitHub. Install the GitHub App on the repositories you want to import.</p></>}
      {step === 1 && <><div className="onboarding-icon"><GitBranch size={27} /></div><p className="eyebrow">STEP 02 / 03</p><h1>GitHub account connected</h1><p className="muted">You signed in as @{user?.login}. Repository visibility is controlled by your GitHub App installation. Select private repositories there if you want them to appear here.</p><div className="connect-github-card connected"><GitBranch size={22} /><span><strong>{user?.name}</strong><small>@{user?.login} on GitHub</small></span><Check size={19} /></div></>}
      {step === 2 && <><div className="onboarding-icon"><FolderGit2 size={27} /></div><p className="eyebrow">STEP 03 / 03</p><h1>Choose a repository</h1><p className="muted">Choose a repository available to your GitHub App.</p><div className="onboarding-repo-heading"><span>GITHUB REPOSITORIES</span><button type="button" onClick={() => void refresh()} disabled={loading}><RefreshCw size={13} /> Refresh</button></div>
        {loading ? <p className="modal-status">Loading repositories from GitHub…</p> : error ? <p className="modal-status" role="alert">{error}</p> : installationCount === 0 ? <p className="modal-status">Install your GitHub App on your account or organization, then refresh.</p> : available.length ? <div className="onboarding-repos">{available.map(choice)}</div> : <p className="modal-status">No repositories are available to this app yet.</p>}
        {installations.map((installation) => installation.manageUrl && <p className="onboarding-installation" key={installation.id}><a href={installation.manageUrl} target="_blank" rel="noreferrer">Manage {installation.account} installation ↗</a> to add missing private repositories.</p>)}
      </>}
      <div className="onboarding-footer"><Button variant="ghost" onClick={() => step ? setStep(step - 1) : navigate('/dashboard')}><ArrowLeft size={16} /> Back</Button><Button onClick={next} disabled={step === 2 && !selected}>{step === 2 ? 'Open workspace' : 'Continue'} <ArrowRight size={16} /></Button></div>
    </div>
  </main></div>
}
