import { authApi } from '@/api/authApi'
import { httpClient } from '@/api/httpClient'

// spyOn (not jest.mock): the SWC transformer does not hoist jest.mock calls.
// Bound in beforeEach (after spying) so `post` refers to the spy, not the original.
let post: jest.Mock

const auth = {
  accessToken: 'token-123',
  tokenType: 'Bearer',
  expiresInMs: 3600000,
  user: { id: 1, username: 'alice', email: 'alice@example.com' },
}

beforeEach(() => {
  jest.restoreAllMocks()
  post = jest.spyOn(httpClient, 'post') as unknown as jest.Mock
})

it('login posts credentials and returns the parsed auth response', async () => {
  post.mockResolvedValue({
    data: { success: true, message: 'ok', data: auth, errors: [], timestamp: 't' },
  })
  const result = await authApi.login({ username: 'alice', password: 'secret123' })
  expect(post).toHaveBeenCalledWith('/auth/login', { username: 'alice', password: 'secret123' })
  expect(result.accessToken).toBe('token-123')
  expect(result.user.username).toBe('alice')
})

it('register posts to the register endpoint', async () => {
  post.mockResolvedValue({
    data: { success: true, message: 'ok', data: auth, errors: [], timestamp: 't' },
  })
  await authApi.register({ username: 'alice', email: 'alice@example.com', password: 'secret123' })
  expect(post).toHaveBeenCalledWith('/auth/register', {
    username: 'alice',
    email: 'alice@example.com',
    password: 'secret123',
  })
})

it('rejects a malformed auth payload', async () => {
  post.mockResolvedValue({
    data: { success: true, message: 'ok', data: { accessToken: 5 }, errors: [], timestamp: 't' },
  })
  await expect(authApi.login({ username: 'a', password: 'b' })).rejects.toThrow(
    'Unexpected response format',
  )
})
