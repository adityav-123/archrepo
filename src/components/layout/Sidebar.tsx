import { FolderGit2, LayoutDashboard, LogOut, Settings, Network, X } from 'lucide-react'
import { NavLink, useLocation, useNavigate } from 'react-router'
import { useAuth } from '../../contexts/AuthContext'
import { useRepositories } from '../../contexts/RepositoriesContext'
import { Brand } from '../common/Brand'

export function Sidebar({ open, close, collapsed }: { open: boolean; close: () => void; collapsed: boolean }) {
  const { user, signOut } = useAuth()
  const { connected } = useRepositories()
  const navigate = useNavigate()
  const location = useLocation()
  const workspacePath = connected.length ? `/workspace/${connected[0].id}` : '/repositories'
  const items = [
    { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/repositories', label: 'Repositories', icon: FolderGit2 },
    { to: workspacePath, label: 'Workspace', icon: Network },
    { to: '/settings', label: 'Settings', icon: Settings },
  ]
  return <>
    {open && <button className="sidebar-scrim" aria-label="Close navigation" onClick={close} />}
    <aside className={`sidebar ${collapsed ? 'sidebar-collapsed' : ''} ${open ? 'sidebar-open' : ''}`}>
      <div className="sidebar-top"><Brand to="/dashboard" /><button className="icon-button mobile-only" aria-label="Close menu" onClick={close}><X size={18} /></button></div>
      <div className="sidebar-section-label">WORKSPACE</div>
      <nav className="sidebar-nav" aria-label="Main navigation">{items.map(({ to, label, icon: Icon }) => <NavLink key={label} to={to} end={label !== 'Workspace'} title={collapsed ? label : undefined} aria-label={label} onClick={close} className={({ isActive }) => `sidebar-link ${(label === 'Workspace' ? location.pathname.startsWith('/workspace/') : isActive) ? 'active' : ''}`}><Icon size={18} /><span>{label}</span></NavLink>)}</nav>
      <div className="sidebar-bottom"><div className="profile" title={collapsed ? user?.name : undefined}><div className="avatar">{user?.avatarUrl ? <img src={user.avatarUrl} alt="" /> : user?.login.charAt(0).toUpperCase()}</div><div><strong>{user?.name}</strong><span>@{user?.login}</span></div></div><button className="sidebar-link logout" title={collapsed ? 'Log out' : undefined} aria-label="Log out" onClick={async () => { try { await signOut(); close(); navigate('/') } catch { window.alert('Could not sign out. Please try again.') } }}><LogOut size={18} /><span>Log out</span></button></div>
    </aside>
  </>
}
