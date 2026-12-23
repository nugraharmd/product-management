import { useState } from 'react'
import { Button } from 'primereact/button'
import { Card } from 'primereact/card'
import { InputText } from 'primereact/inputtext'
import { Password } from 'primereact/password'
import { loginSchema, registerSchema, toFieldErrors } from '@/lib/validationSchemas'
import type { LoginPayload, RegisterPayload } from '@/types/auth'

type Mode = 'login' | 'register'

interface AuthFormProps {
  submitting: boolean
  onLogin: (payload: LoginPayload) => Promise<void>
  onRegister: (payload: RegisterPayload) => Promise<void>
}

/** Login/register card. Mode toggle switches fields + zod schema used. */
export function AuthForm({ submitting, onLogin, onRegister }: AuthFormProps) {
  const [mode, setMode] = useState<Mode>('login')
  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})

  const handleSubmit = async () => {
    setErrors({})
    if (mode === 'login') {
      const result = loginSchema.safeParse({ username, password })
      if (!result.success) return setErrors(toFieldErrors(result.error))
      await onLogin(result.data)
    } else {
      const result = registerSchema.safeParse({ username, email, password })
      if (!result.success) return setErrors(toFieldErrors(result.error))
      await onRegister(result.data)
    }
  }

  const switchMode = (next: Mode) => {
    setMode(next)
    setErrors({})
  }

  return (
    <Card title={mode === 'login' ? 'Login' : 'Register'} className="auth-card">
      <form
        onSubmit={(event) => {
          event.preventDefault()
          void handleSubmit()
        }}
      >
        <div className="form-field">
          <label htmlFor="auth-username">Username</label>
          <InputText
            id="auth-username"
            value={username}
            onChange={(event) => setUsername(event.target.value)}
            invalid={Boolean(errors.username)}
            autoComplete="username"
          />
          {errors.username ? <span className="field-error">{errors.username}</span> : null}
        </div>

        {mode === 'register' ? (
          <div className="form-field">
            <label htmlFor="auth-email">Email</label>
            <InputText
              id="auth-email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              invalid={Boolean(errors.email)}
              autoComplete="email"
            />
            {errors.email ? <span className="field-error">{errors.email}</span> : null}
          </div>
        ) : null}

        <div className="form-field">
          <label htmlFor="auth-password">Password</label>
          {/* inputId (not id): PrimeReact puts `id` on the wrapper div, which would break <label htmlFor>. */}
          <Password
            inputId="auth-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            invalid={Boolean(errors.password)}
            toggleMask
            feedback={false}
            autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
          />
          {errors.password ? <span className="field-error">{errors.password}</span> : null}
        </div>

        <Button
          label={mode === 'login' ? 'Login' : 'Register'}
          icon="pi pi-sign-in"
          type="submit"
          loading={submitting}
          style={{ width: '100%' }}
        />
      </form>

      <div style={{ marginTop: '1rem', textAlign: 'center' }}>
        {mode === 'login' ? (
          <>
            No account yet?{' '}
            <Button label="Register" link type="button" onClick={() => switchMode('register')} />
          </>
        ) : (
          <>
            Already registered?{' '}
            <Button label="Login" link type="button" onClick={() => switchMode('login')} />
          </>
        )}
      </div>
    </Card>
  )
}
