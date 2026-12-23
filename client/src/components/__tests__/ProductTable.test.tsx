import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ProductTable } from '@/components/ProductTable'
import type { Product } from '@/types/product'

const pen: Product = {
  id: 1,
  name: 'Pen',
  description: 'Blue pen',
  price: 9.99,
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-02T00:00:00Z',
}

function renderTable(overrides: Partial<Parameters<typeof ProductTable>[0]> = {}) {
  const props = {
    products: [pen],
    totalElements: 1,
    page: 0,
    size: 20,
    loading: false,
    canWrite: true,
    onPage: jest.fn(),
    onSort: jest.fn(),
    onEdit: jest.fn(),
    onDelete: jest.fn(),
    ...overrides,
  }
  render(<ProductTable {...props} />)
  return props
}

it('renders rows with formatted price', () => {
  renderTable()
  expect(screen.getByText('Pen')).toBeInTheDocument()
  expect(screen.getByText('$9.99')).toBeInTheDocument()
})

it('edit and delete buttons invoke callbacks', async () => {
  const props = renderTable()
  const user = userEvent.setup()

  await user.click(screen.getByRole('button', { name: /edit pen/i }))
  expect(props.onEdit).toHaveBeenCalledWith(pen)

  await user.click(screen.getByRole('button', { name: /delete pen/i }))
  expect(props.onDelete).toHaveBeenCalledWith(pen)
})

it('disables write actions when signed out', () => {
  renderTable({ canWrite: false })
  expect(screen.getByRole('button', { name: /edit pen/i })).toBeDisabled()
  expect(screen.getByRole('button', { name: /delete pen/i })).toBeDisabled()
})

it('shows the empty message when there are no products', () => {
  renderTable({ products: [], totalElements: 0 })
  expect(screen.getByText(/no products found/i)).toBeInTheDocument()
})
