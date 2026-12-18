import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import { App } from './App'
import { AuthProvider } from './contexts/AuthContext'
import { RepositoriesProvider } from './contexts/RepositoriesContext'
import './styles.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <RepositoriesProvider>
          <App />
        </RepositoriesProvider>
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>,
)
