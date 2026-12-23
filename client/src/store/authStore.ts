import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { authApi } from '@/api/authApi'
import { toApiError } from '@/api/errors'
import type { AuthResponse, LoginPayload, RegisterPayload, User } from '@/types/auth'

interface AuthState {
  token: string | null
  user: User | null
  /**
   * Epoch-ms when the JWT expires (login time + BE `expiresInMs`, default
   * 24 h), or null when signed out / unknown (sessions persisted before
   * this field existed). Persisted with the session so expiry survives
   * refresh; the BE still validates the token itself on every request.
   */
  expiresAt: number | null
  /** True while a login/register request is in flight. */
  submitting: boolean
  login: (payload: LoginPayload) => Promise<void>
  register: (payload: RegisterPayload) => Promise<void>
  logout: () => void
  /** True when a session exists and its expiry instant has passed. */
  isExpired: () => boolean
}

/**
 * Session state, persisted to localStorage so a page refresh keeps the user
 * signed in (the JWT itself is validated by the BE on every request).
 * Actions rethrow ApiError so components can toast the exact server message.
 */
export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      token: null,
      user: null,
      expiresAt: null,
      submitting: false,

      login: async (payload) => {
        set({ submitting: true })
        try {
          const auth = await authApi.login(payload)
          applyAuth(set, auth)
        } catch (error) {
          throw toApiError(error)
        } finally {
          set({ submitting: false })
        }
      },

      register: async (payload) => {
        set({ submitting: true })
        try {
          const auth = await authApi.register(payload)
          applyAuth(set, auth)
        } catch (error) {
          throw toApiError(error)
        } finally {
          set({ submitting: false })
        }
      },

      logout: () => set({ token: null, user: null, expiresAt: null }),

      isExpired: () => {
        const { token, expiresAt } = get()
        return token !== null && expiresAt !== null && Date.now() >= expiresAt
      },
    }),
    {
      name: 'product-management-auth',
      // Only the session is persisted — never transient flags like `submitting`.
      partialize: (state) => ({ token: state.token, user: state.user, expiresAt: state.expiresAt }),
    },
  ),
)

function applyAuth(
  set: (partial: Partial<AuthState>) => void,
  auth: AuthResponse,
): void {
  set({
    token: auth.accessToken,
    user: auth.user,
    // BE default lifetime is 24 h (JWT_EXPIRATION_MS=86400000); honor whatever it sends.
    expiresAt: Date.now() + auth.expiresInMs,
  })
}
