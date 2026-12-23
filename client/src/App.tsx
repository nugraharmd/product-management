import { useRef, useState } from 'react'
import { Button } from 'primereact/button'
import { Toast, type Toast as PrimeToast } from 'primereact/toast'
import { AuthForm } from '@/components/AuthForm'
import { ApiError } from '@/api/errors'
import { ProductPage } from '@/features/products/ProductPage'
import { useAuthStore } from '@/store/authStore'
import type { LoginPayload, RegisterPayload } from '@/types/auth'

/**
 * App shell: header (session actions) + auth card when signed out +
 * the (public-read) product manager. Writes require a token, which the
 * auth store supplies to the shared Axios client.
 */
export default function App() {
  const toastRef = useRef<PrimeToast>(null)
  const [authVisible, setAuthVisible] = useState(true)

  const user = useAuthStore((state) => state.user)
  const token = useAuthStore((state) => state.token)
  const submitting = useAuthStore((state) => state.submitting)
  const login = useAuthStore((state) => state.login)
  const register = useAuthStore((state) => state.register)
  const logout = useAuthStore((state) => state.logout)

  const notify = (severity: 'success' | 'error', summary: string, detail?: string) => {
    toastRef.current?.show({ severity, summary, detail })
  }

  const handleLogin = async (payload: LoginPayload) => {
    try {
      await login(payload)
      setAuthVisible(false)
      notify('success', 'Logged in')
    } catch (caught) {
      notify('error', 'Login failed', caught instanceof ApiError ? caught.message : 'Unexpected error')
    }
  }

  const handleRegister = async (payload: RegisterPayload) => {
    try {
      await register(payload)
      setAuthVisible(false)
      notify('success', 'Registered and logged in')
    } catch (caught) {
      notify('error', 'Registration failed', caught instanceof ApiError ? caught.message : 'Unexpected error')
    }
  }

  const signedIn = Boolean(token && user)

  return (
    <>
      <Toast ref={toastRef} />
      <header className="app-header">
        <h1>Product Management</h1>
        <div className="header-actions">
          {signedIn ? (
            <>
              <span className="header-user">{user?.username}</span>
              <Button label="Logout" icon="pi pi-sign-out" severity="secondary" outlined onClick={logout} />
            </>
          ) : (
            <Button
              label={authVisible ? 'Hide login' : 'Login / Register'}
              icon="pi pi-user"
              onClick={() => setAuthVisible((current) => !current)}
            />
          )}
        </div>
      </header>

      <main className="app-main">
        {!signedIn && authVisible ? (
          <AuthForm submitting={submitting} onLogin={handleLogin} onRegister={handleRegister} />
        ) : null}
        <ProductPage canWrite={signedIn} />
      </main>
    </>
  )
}
