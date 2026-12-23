import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.tsx'
import { setAuthTokenProvider, setUnauthorizedHandler } from '@/api/httpClient'
import { useAuthStore } from '@/store/authStore'

// PrimeReact theme + icons, then our token-based styles.
import 'primereact/resources/themes/lara-light-blue/theme.css'
import 'primereact/resources/primereact.min.css'
import 'primeicons/primeicons.css'
import '@/styles/main.scss'

// Wire the shared Axios client to the session store (token injection and
// automatic logout on 401) without creating an api -> store import cycle.
setAuthTokenProvider(() => useAuthStore.getState().token)
setUnauthorizedHandler(() => useAuthStore.getState().logout())

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
