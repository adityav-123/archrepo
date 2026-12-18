import { Menu, PanelLeftClose, PanelLeftOpen } from 'lucide-react'
import { useLocation } from 'react-router'
import { useAuth } from '../../contexts/AuthContext'

export function Topbar({ openMenu, collapsed, toggleSidebar }: { openMenu: () => void; collapsed: boolean; toggleSidebar: () => void }) {
  const { user } = useAuth()
  const path = useLocation().pathname
  const title = path.startsWith('/workspace/') ? 'Repository workspace' : path === '/dashboard' ? 'Overview' : path === '/repositories' ? 'Repositories' : 'Settings'
  return <header className="topbar"><div className="topbar-left"><button className="icon-button desktop-only" aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} aria-expanded={!collapsed} onClick={toggleSidebar}>{collapsed ? <PanelLeftOpen size={19} /> : <PanelLeftClose size={19} />}</button><button className="icon-button mobile-only" aria-label="Open menu" onClick={openMenu}><Menu size={19} /></button><span className="topbar-title">{title}</span></div><div className="topbar-actions"><span className="demo-pill"><span className="status-dot" /> GitHub connected</span><div className="avatar avatar-small" aria-label={user?.name}>{user?.avatarUrl ? <img src={user.avatarUrl} alt="" /> : user?.login.charAt(0).toUpperCase()}</div></div></header>
}
