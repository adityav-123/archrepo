import { Navigate, Route, Routes, useLocation } from 'react-router'
import { AppLayout } from './components/layout/AppLayout'
import { useAuth } from './contexts/AuthContext'
import { Dashboard } from './pages/Dashboard'
import { Landing } from './pages/Landing'
import { Onboarding } from './pages/Onboarding'
import { Repositories } from './pages/Repositories'
import { Settings } from './pages/Settings'
import { Workspace } from './pages/Workspace'

function Protected({ children }: { children: React.ReactNode }) {
  const { isSignedIn, isLoading } = useAuth()
  if (isLoading) return <div className="auth-loading">Checking your GitHub session…</div>
  return isSignedIn ? children : <Navigate to="/?signin=1" replace />
}

export function App() {
  const location = useLocation()
  return <Routes>
    <Route path="/" element={<Landing />} />
    <Route path="/login" element={<Navigate to={{ pathname: '/', search: location.search || '?signin=1' }} replace />} />
    <Route path="/onboarding" element={<Protected><Onboarding /></Protected>} />
    <Route element={<Protected><AppLayout /></Protected>}>
      <Route path="/dashboard" element={<Dashboard />} />
      <Route path="/repositories" element={<Repositories />} />
      <Route path="/workspace/:repoId" element={<Workspace />} />
      <Route path="/settings" element={<Settings />} />
    </Route>
    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes>
}
