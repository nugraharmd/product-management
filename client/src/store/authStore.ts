import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { authApi } from '@/api/authApi'
import { toApiError } from '@/api/errors'
import type { AuthResponse, LoginPayload, RegisterPayload, User } from '@/types/auth'

interface AuthState {
  token: string | null
  user: User | null
  /** True while a login/register request is in flight. */
  submitting: boolean
  login: (payload: LoginPayload) => Promise<void>
  register: (payload: RegisterPayload) => Promise<void>
  logout: () => void
}

/**
 * Session state, persisted to localStorage so a page refresh keeps the user
 * signed in (the JWT itself is validated by the BE on every request).
 * Actions rethrow ApiError so components can toast the exact server message.
 */
export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      token: null,
      user: null,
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

      logout: () => set({ token: null, user: null }),
    }),
    {
      name: 'product-management-auth',
      // Only the session is persisted — never transient flags like `submitting`.
      partialize: (state) => ({ token: state.token, user: state.user }),
    },
  ),
)

function applyAuth(
  set: (partial: Partial<AuthState>) => void,
  auth: AuthResponse,
): void {
  set({ token: auth.accessToken, user: auth.user })
}
