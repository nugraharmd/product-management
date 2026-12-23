import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App from '@/App'
import { productApi } from '@/api/productApi'
import { useAuthStore } from '@/store/authStore'
import { useProductStore } from '@/store/productStore'

// spyOn (not jest.mock): the SWC transformer does not hoist jest.mock calls.
// Bound in beforeEach (after spying) so `search` refers to the spy.
let search: jest.Mock

beforeEach(() => {
  jest.restoreAllMocks()
  search = jest.spyOn(productApi, 'search') as unknown as jest.Mock
  localStorage.clear()
  useAuthStore.setState({ token: null, user: null, submitting: false })
  useProductStore.setState({ items: [], page: 0, size: 20, filters: {}, error: null, loading: false })
  search.mockResolvedValue({
    content: [
      {
        id: 1,
        name: 'Pen',
        description: 'Blue pen',
        price: 9.99,
        createdAt: '2026-01-01T00:00:00Z',
        updatedAt: '2026-01-01T00:00:00Z',
      },
    ],
    page: 0,
    size: 20,
    totalElements: 1,
    totalPages: 1,
    last: true,
  })
})

it('loads products from the API on mount and shows the login form signed out', async () => {
  render(<App />)

  // Long timeout: the lazy ProductPage chunk has to be transformed/loaded by Jest first.
  expect(await screen.findByText('Pen', undefined, { timeout: 15000 })).toBeInTheDocument()
  expect(screen.getByText(/product management/i)).toBeInTheDocument()
  await waitFor(() => expect(search).toHaveBeenCalled())
})

it('hides the auth form and shows the user when a session exists', async () => {
  useAuthStore.setState({
    token: 'token-123',
    user: { id: 1, username: 'alice', email: 'alice@example.com' },
  })
  const user = userEvent.setup()
  render(<App />)

  expect(screen.getByText('alice')).toBeInTheDocument()
  // Wait for the initial fetch/render to settle before clicking (avoids flaky detached-node clicks under load).
  expect(await screen.findByText('Pen', undefined, { timeout: 15000 })).toBeInTheDocument()
  // Logout asks for confirmation first (reusable ConfirmDialog).
  await user.click(screen.getByRole('button', { name: /^logout$/i }))
  expect(useAuthStore.getState().token).toBe('token-123')
  await user.click(await screen.findByRole('button', { name: /log out/i }))
  await waitFor(() => expect(useAuthStore.getState().token).toBeNull())
})
