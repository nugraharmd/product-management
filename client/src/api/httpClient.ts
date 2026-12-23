import axios from 'axios'
import { toApiError, unwrap } from '@/api/errors'
import type { ApiResponse } from '@/types/api'

export { unwrap }

/**
 * Shared Axios instance. Token/401 handling is injected via callbacks
 * (registered once in main.tsx) so this module never imports the auth store —
 * that would create an api -> store -> api import cycle.
 */
const baseURL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8080/api'

export const httpClient = axios.create({ baseURL })

let tokenProvider: (() => string | null) | undefined
let unauthorizedHandler: (() => void) | undefined

export function setAuthTokenProvider(provider: () => string | null): void {
  tokenProvider = provider
}

export function setUnauthorizedHandler(handler: () => void): void {
  unauthorizedHandler = handler
}

httpClient.interceptors.request.use((config) => {
  const token = tokenProvider?.()
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

httpClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const apiError = toApiError(error)
    // Expired/invalid token: let the app drop the session. Auth endpoints
    // themselves are excluded — a failed login must not trigger "logout".
    const url = error.config?.url ?? ''
    if (apiError.status === 401 && !url.includes('/auth/')) {
      unauthorizedHandler?.()
    }
    return Promise.reject(apiError)
  },
)
