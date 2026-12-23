import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'

it('confirm button invokes onConfirm', async () => {
  const onConfirm = jest.fn()
  const user = userEvent.setup()
  render(
    <ConfirmDialog
      visible
      title="Log out?"
      message="Sure?"
      confirmLabel="Log out"
      onConfirm={onConfirm}
      onCancel={jest.fn()}
    />,
  )

  await user.click(screen.getByRole('button', { name: /log out/i }))
  expect(onConfirm).toHaveBeenCalledTimes(1)
})

it('cancel button invokes onCancel', async () => {
  const onCancel = jest.fn()
  const user = userEvent.setup()
  render(
    <ConfirmDialog visible title="Delete?" message="Sure?" onConfirm={jest.fn()} onCancel={onCancel} />,
  )

  await user.click(screen.getByRole('button', { name: /cancel/i }))
  expect(onCancel).toHaveBeenCalledTimes(1)
})

it('renders nothing actionable when hidden', () => {
  render(<ConfirmDialog visible={false} title="Log out?" message="Sure?" onConfirm={jest.fn()} onCancel={jest.fn()} />)
  expect(screen.queryByRole('button', { name: /confirm/i })).not.toBeInTheDocument()
})
