import { useEffect, useState } from 'react'
import { Outlet } from 'react-router'
import { Sidebar } from './Sidebar'
import { Topbar } from './Topbar'

export function AppLayout() {
  const [menuOpen, setMenuOpen] = useState(false)
  const [collapsed, setCollapsed] = useState(() => {
    try { return localStorage.getItem('archrepo.sidebar-collapsed') !== 'false' } catch { return true }
  })

  useEffect(() => {
    try { localStorage.setItem('archrepo.sidebar-collapsed', String(collapsed)) } catch { /* Keep the preference in memory. */ }
  }, [collapsed])

  return <div className="app-shell"><Sidebar open={menuOpen} close={() => setMenuOpen(false)} collapsed={collapsed} /><div className="app-main"><Topbar openMenu={() => setMenuOpen(true)} collapsed={collapsed} toggleSidebar={() => setCollapsed(!collapsed)} /><main className="app-content"><Outlet /></main></div></div>
}
