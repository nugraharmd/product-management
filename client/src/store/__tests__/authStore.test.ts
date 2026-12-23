import { authApi } from '@/api/authApi'
import { useAuthStore } from '@/store/authStore'

// spyOn (not jest.mock): the SWC transformer does not hoist jest.mock calls.
const mocked = authApi as unknown as {
  login: jest.Mock
  register: jest.Mock
}

const authResponse = {
  accessToken: 'token-123',
  tokenType: 'Bearer',
  expiresInMs: 3600000,
  user: { id: 1, username: 'alice', email: 'alice@example.com' },
}

beforeEach(() => {
  jest.restoreAllMocks()
  jest.spyOn(authApi, 'login')
  jest.spyOn(authApi, 'register')
  localStorage.clear()
  useAuthStore.setState({ token: null, user: null, expiresAt: null, submitting: false })
})

it('login stores token and user, then clears submitting', async () => {
  mocked.login.mockResolvedValue(authResponse)
  await useAuthStore.getState().login({ username: 'alice', password: 'secret123' })

  const state = useAuthStore.getState()
  expect(state.token).toBe('token-123')
  expect(state.user?.username).toBe('alice')
  expect(state.submitting).toBe(false)
  // Persisted for refresh survival (zustand/persist).
  expect(localStorage.getItem('product-management-auth')).toContain('token-123')
})

it('login failure rethrows and keeps the session empty', async () => {
  mocked.login.mockRejectedValue(new Error('Invalid username or password'))
  await expect(
    useAuthStore.getState().login({ username: 'alice', password: 'wrong' }),
  ).rejects.toThrow('Invalid username or password')
  expect(useAuthStore.getState().token).toBeNull()
  expect(useAuthStore.getState().submitting).toBe(false)
})

it('register stores the session returned by the API', async () => {
  mocked.register.mockResolvedValue(authResponse)
  await useAuthStore.getState().register({
    username: 'alice',
    email: 'alice@example.com',
    password: 'secret123',
  })
  expect(useAuthStore.getState().token).toBe('token-123')
})

it('logout clears token and user', () => {
  useAuthStore.setState({ token: 't', user: authResponse.user })
  useAuthStore.getState().logout()
  expect(useAuthStore.getState().token).toBeNull()
  expect(useAuthStore.getState().user).toBeNull()
})

it('login derives expiresAt from the BE expiresInMs (24h default)', async () => {
  mocked.login.mockResolvedValue({ ...authResponse, expiresInMs: 86_400_000 })
  const before = Date.now()
  await useAuthStore.getState().login({ username: 'alice', password: 'secret123' })

  const { expiresAt } = useAuthStore.getState()
  expect(expiresAt).not.toBeNull()
  expect(expiresAt as number).toBeGreaterThanOrEqual(before + 86_400_000)
  expect(useAuthStore.getState().isExpired()).toBe(false)
})

it('isExpired reflects a past expiresAt and ignores signed-out state', () => {
  useAuthStore.setState({ token: 't', user: authResponse.user, expiresAt: Date.now() - 1 })
  expect(useAuthStore.getState().isExpired()).toBe(true)

  useAuthStore.setState({ token: null, expiresAt: Date.now() - 1 })
  expect(useAuthStore.getState().isExpired()).toBe(false)
})
