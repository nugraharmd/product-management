import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { AuthForm } from '@/components/AuthForm'

it('submits login credentials', async () => {
  const onLogin = jest.fn().mockResolvedValue(undefined)
  const user = userEvent.setup()
  const { container } = render(<AuthForm submitting={false} onLogin={onLogin} onRegister={jest.fn()} />)

  await user.type(screen.getByLabelText(/username/i), 'alice')
  // #auth-password (not getByLabelText): PrimeReact's toggle button also matches /password/i.
  await user.type(container.querySelector('#auth-password') as HTMLInputElement, 'secret123')
  await user.click(screen.getByRole('button', { name: /^login$/i }))

  await waitFor(() => expect(onLogin).toHaveBeenCalledWith({ username: 'alice', password: 'secret123' }))
})

it('shows validation errors for empty login', async () => {
  const onLogin = jest.fn().mockResolvedValue(undefined)
  const user = userEvent.setup()
  render(<AuthForm submitting={false} onLogin={onLogin} onRegister={jest.fn()} />)

  await user.click(screen.getByRole('button', { name: /^login$/i }))
  expect(await screen.findByText(/username is required/i)).toBeInTheDocument()
  expect(onLogin).not.toHaveBeenCalled()
})

it('register mode validates email and submits register payload', async () => {
  const onRegister = jest.fn().mockResolvedValue(undefined)
  const user = userEvent.setup()
  const { container } = render(<AuthForm submitting={false} onLogin={jest.fn()} onRegister={onRegister} />)

  await user.click(screen.getByRole('button', { name: /register/i }))
  await user.type(screen.getByLabelText(/username/i), 'alice')
  await user.type(screen.getByLabelText(/email/i), 'alice@example.com')
  await user.type(container.querySelector('#auth-password') as HTMLInputElement, 'secret123')
  await user.click(screen.getByRole('button', { name: /^register$/i }))

  await waitFor(() =>
    expect(onRegister).toHaveBeenCalledWith({
      username: 'alice',
      email: 'alice@example.com',
      password: 'secret123',
    }),
  )
})
