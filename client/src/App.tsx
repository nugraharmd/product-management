import { Suspense, lazy, useRef, useState } from 'react'
import { Button } from 'primereact/button'
import { ProgressSpinner } from 'primereact/progressspinner'
import { Toast, type Toast as PrimeToast } from 'primereact/toast'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { ApiError } from '@/api/errors'
import { useAuthStore } from '@/store/authStore'
import type { LoginPayload, RegisterPayload } from '@/types/auth'

// Lazy-loaded chunks: the auth card and the whole product screen (with its
// PrimeReact table/dialogs) are fetched only when first rendered, keeping
// the initial bundle to the shell + header. Vite splits each lazy()
// boundary into its own chunk; Suspense shows a spinner meanwhile.
const AuthForm = lazy(async () => {
  const module = await import('@/components/AuthForm')
  return { default: module.AuthForm }
})

const ProductPage = lazy(async () => {
  const module = await import('@/features/products/ProductPage')
  return { default: module.ProductPage }
})

function LoadingFallback() {
  return (
    <div style={{ display: 'flex', justifyContent: 'center', padding: '2rem' }}>
      <ProgressSpinner aria-label="Loading" />
    </div>
  )
}

/**
 * App shell: header (session actions) + auth card when signed out +
 * the (public-read) product manager. Writes require a token, which the
 * auth store supplies to the shared Axios client.
 */
export default function App() {
  const toastRef = useRef<PrimeToast>(null)
  const [authVisible, setAuthVisible] = useState(true)
  const [logoutVisible, setLogoutVisible] = useState(false)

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

  const handleLogout = () => {
    logout()
    setLogoutVisible(false)
    setAuthVisible(true)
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
              <Button label="Logout" icon="pi pi-sign-out" severity="secondary" outlined onClick={() => setLogoutVisible(true)} />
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
          <Suspense fallback={<LoadingFallback />}>
            <AuthForm submitting={submitting} onLogin={handleLogin} onRegister={handleRegister} />
          </Suspense>
        ) : null}
        <Suspense fallback={<LoadingFallback />}>
          <ProductPage canWrite={signedIn} />
        </Suspense>
      </main>

      <ConfirmDialog
        visible={logoutVisible}
        title="Log out?"
        message="You will be signed out and writes will be disabled until you log in again."
        confirmLabel="Log out"
        confirmIcon="pi pi-sign-out"
        onConfirm={handleLogout}
        onCancel={() => setLogoutVisible(false)}
      />
    </>
  )
}
