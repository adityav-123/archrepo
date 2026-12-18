import { Check, FolderGit2, Plus } from 'lucide-react'
import { mockRepositories } from '../../data/mockData'
import { useRepositories } from '../../contexts/RepositoriesContext'
import { Modal } from '../common/Modal'

export function ConnectRepositoryModal({ onClose }: { onClose: () => void }) {
  const { connected, connect } = useRepositories()
  return <Modal title="Connect a repository" onClose={onClose}><p className="muted modal-copy">Choose from sample repositories. Connections are saved in this browser only.</p><div className="modal-repo-list">{mockRepositories.map((repo) => {
    const isConnected = connected.some((item) => item.id === repo.id)
    return <div className="modal-repo" key={repo.id}><div className="repo-icon"><FolderGit2 size={17} /></div><div className="modal-repo-info"><strong>{repo.owner} / {repo.name}</strong><span>{repo.language} · {repo.visibility}</span></div><button className="button button-secondary button-small" disabled={isConnected} onClick={() => connect(repo.id)}>{isConnected ? <><Check size={15} /> Connected</> : <><Plus size={15} /> Connect</>}</button></div>
  })}</div></Modal>
}
