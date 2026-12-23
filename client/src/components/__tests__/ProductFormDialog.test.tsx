import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ProductFormDialog } from '@/components/ProductFormDialog'
import type { Product } from '@/types/product'

const existing: Product = {
  id: 1,
  name: 'Pen',
  description: 'Blue pen',
  price: 9.99,
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
}

it('shows inline errors and does not submit an invalid create form', async () => {
  const onSubmit = jest.fn().mockResolvedValue(undefined)
  const user = userEvent.setup()
  render(<ProductFormDialog visible product={null} submitting={false} onClose={jest.fn()} onSubmit={onSubmit} />)

  await user.click(screen.getByRole('button', { name: /create/i }))

  expect(await screen.findByText(/name is required/i)).toBeInTheDocument()
  expect(onSubmit).not.toHaveBeenCalled()
})

it('submits valid values in create mode', async () => {
  const onSubmit = jest.fn().mockResolvedValue(undefined)
  const user = userEvent.setup()
  render(<ProductFormDialog visible product={null} submitting={false} onClose={jest.fn()} onSubmit={onSubmit} />)

  await user.type(screen.getByLabelText(/name/i), 'Notebook')
  // Clear the initial 0 first, otherwise typing appends to "0.00".
  // PrimeReact Dialog renders in a portal, so query the document, not the container.
  const priceInput = document.querySelector('#product-price') as HTMLInputElement
  await user.clear(priceInput)
  await user.type(priceInput, '12.5')
  await user.click(screen.getByRole('button', { name: /create/i }))

  await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1))
  expect(onSubmit.mock.calls[0][0].name).toBe('Notebook')
  expect(onSubmit.mock.calls[0][0].price).toBe(12.5)
})

it('pre-fills values in edit mode and submits as Save', async () => {
  const onSubmit = jest.fn().mockResolvedValue(undefined)
  const user = userEvent.setup()
  render(<ProductFormDialog visible product={existing} submitting={false} onClose={jest.fn()} onSubmit={onSubmit} />)

  expect(screen.getByLabelText(/name/i)).toHaveValue('Pen')
  await user.click(screen.getByRole('button', { name: /save/i }))

  await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1))
  expect(onSubmit.mock.calls[0][0]).toMatchObject({ name: 'Pen', price: 9.99 })
})
