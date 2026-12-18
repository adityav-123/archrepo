import { ArrowLeft, ArrowRight, Check, GitBranch, LockKeyhole, Globe2, FolderGit2, RefreshCw } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { Brand } from '../components/common/Brand'
import { Button } from '../components/common/Button'
import { useAuth } from '../contexts/AuthContext'
import { useRepositories } from '../contexts/RepositoriesContext'
import { mockRepositories } from '../data/mockData'
import type { Repository } from '../types'

const steps = ['Welcome', 'GitHub account', 'Choose repository']

export function Onboarding() {
  const [step, setStep] = useState(0)
  const [selected, setSelected] = useState<string | null>(null)
  const { user, finishOnboarding } = useAuth()
  const { available, connect, loading, error, installationCount, refresh } = useRepositories()
  const navigate = useNavigate()

  const next = () => {
    if (step < 2) { setStep(step + 1); return }
    if (selected) { connect(selected); finishOnboarding(); navigate(`/workspace/${selected}`) }
  }
  const choice = (repo: Repository) => <button key={repo.id} className={`onboarding-repo ${selected === repo.id ? 'selected' : ''}`} aria-pressed={selected === repo.id} onClick={() => setSelected(repo.id)}><span className="repo-select-indicator">{selected === repo.id && <Check size={13} />}</span><span className="onboarding-repo-body"><strong>{repo.owner} / {repo.name}</strong><small>{repo.description || (repo.source === 'github' ? 'GitHub repository' : 'Sample project')}</small><span className="onboarding-repo-meta">{repo.visibility === 'Private' ? <LockKeyhole size={12} /> : <Globe2 size={12} />}{repo.visibility}<span className="meta-divider">·</span>{repo.language}<span className="meta-divider">·</span>{repo.source === 'github' ? 'GitHub' : 'Sample'}</span></span></button>

  return <div className="onboarding-page">
    <header className="onboarding-header"><Brand to="/dashboard" /><Link to="/dashboard">Skip for now <ArrowRight size={15} /></Link></header>
    <main className="onboarding-main">
      <div className="step-indicator" aria-label={`Step ${step + 1} of 3`}>{steps.map((label, index) => <div className={`step-item ${index === step ? 'current' : ''} ${index < step ? 'done' : ''}`} key={label}><span>{index < step ? <Check size={14} /> : `0${index + 1}`}</span><strong>{label}</strong></div>)}</div>
      <div className="onboarding-card">
        {step === 0 && <><div className="onboarding-icon"><FolderGit2 size={27} /></div><p className="eyebrow">STEP 01 / 03</p><h1>A better way to get oriented.</h1><p className="muted">ArchRepo lets you browse the structure of repositories that your GitHub App can access. You can also try sample projects while the app is being installed.</p><div className="onboarding-note">Dashboard charts are sample previews. GitHub repository files appear in the workspace explorer after import.</div></>}
        {step === 1 && <><div className="onboarding-icon"><GitBranch size={27} /></div><p className="eyebrow">STEP 02 / 03</p><h1>GitHub account connected</h1><p className="muted">You signed in as @{user?.login}. To see your repositories, install the GitHub App on the repositories you choose and grant Contents: Read-only permission.</p><div className="connect-github-card connected"><GitBranch size={22} /><span><strong>{user?.name}</strong><small>@{user?.login} on GitHub</small></span><Check size={19} /></div></>}
        {step === 2 && <><div className="onboarding-icon"><FolderGit2 size={27} /></div><p className="eyebrow">STEP 03 / 03</p><h1>Choose a repository</h1><p className="muted">Import a GitHub repository or open a sample project.</p>
          <div className="onboarding-repo-heading"><span>GITHUB REPOSITORIES</span><button type="button" onClick={() => void refresh()} disabled={loading}><RefreshCw size={13} /> Refresh</button></div>
          {loading ? <p className="modal-status">Loading GitHub repositories…</p> : error ? <p className="modal-status" role="alert">{error}</p> : installationCount === 0 ? <p className="modal-status">Install your GitHub App on repositories you want to import, then refresh. In GitHub: Settings → Developer settings → GitHub Apps → your app → Install App.</p> : available.length ? <div className="onboarding-repos">{available.map(choice)}</div> : <p className="modal-status">No GitHub repositories are available to this app yet.</p>}
          <div className="onboarding-repo-heading"><span>SAMPLE PROJECTS</span></div><div className="onboarding-repos">{mockRepositories.map(choice)}</div>
        </>}
        <div className="onboarding-footer"><Button variant="ghost" onClick={() => step ? setStep(step - 1) : navigate('/dashboard')}><ArrowLeft size={16} /> Back</Button><Button onClick={next} disabled={step === 2 && !selected}>{step === 2 ? 'Open workspace' : 'Continue'} <ArrowRight size={16} /></Button></div>
      </div>
      <p className="onboarding-caption">Imported selections are saved in this browser. GitHub controls repository access.</p>
    </main>
  </div>
}
