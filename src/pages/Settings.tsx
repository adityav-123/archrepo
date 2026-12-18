import { Bot, GitBranch, SlidersHorizontal, UserRound } from 'lucide-react'
import { PageHeader } from '../components/common/PageHeader'
import { useAuth } from '../contexts/AuthContext'
import { useRepositories } from '../contexts/RepositoriesContext'

export function Settings() {
  const { user } = useAuth()
  const { available, installationCount, loading, error } = useRepositories()

  return <div className="page settings-page">
    <PageHeader eyebrow="PREFERENCES" title="Settings" description="Your account and workspace preferences." />
    <div className="settings-stack">
      <section className="settings-card"><div className="settings-icon"><UserRound size={19} /></div><div className="settings-body">
        <h2>Profile</h2><p>Account details from GitHub.</p>
        <div className="settings-row"><div><strong>Display name</strong><span>Shown throughout your workspace</span></div><span>{user?.name}</span></div>
        <div className="settings-row"><div><strong>GitHub account</strong><span>Verified when you signed in</span></div><span>@{user?.login}</span></div>
      </div></section>
      <section className="settings-card"><div className="settings-icon"><GitBranch size={19} /></div><div className="settings-body">
        <h2>GitHub connection</h2><p>Your account is connected; repository access follows your app installation.</p>
        <div className="settings-row"><div><strong>Account status</strong><span>Signed in with GitHub</span></div><span className="future-badge">Connected</span></div>
        <div className="settings-row"><div><strong>Repository access</strong><span>{error || (installationCount === 0 ? 'Install your GitHub App on selected repositories' : 'Repositories available through your GitHub App')}</span></div><span className="future-badge">{loading ? 'Checking' : error ? 'Unavailable' : installationCount === 0 ? 'Not installed' : `${available.length} available`}</span></div>
      </div></section>
      <section className="settings-card"><div className="settings-icon"><Bot size={19} /></div><div className="settings-body">
        <h2>AI model configuration</h2><p>Provider connections will be available in a future release.</p>
        <div className="settings-row"><div><strong>Local model</strong><span>Run a model on your own machine</span></div><span className="future-badge">Coming later</span></div>
        <div className="settings-row"><div><strong>Cloud model</strong><span>Connect a hosted provider</span></div><span className="future-badge">Coming later</span></div>
      </div></section>
      <section className="settings-card"><div className="settings-icon"><SlidersHorizontal size={19} /></div><div className="settings-body">
        <h2>General preferences</h2><p>More workspace preferences will appear as the product grows.</p>
        <div className="settings-row"><div><strong>Workspace defaults</strong><span>Future display and navigation controls</span></div><span className="future-badge">Coming later</span></div>
      </div></section>
    </div>
  </div>
}
