import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ProductSearchBar } from '@/components/ProductSearchBar'

it('submits trimmed name and price range to onSearch', async () => {
  const onSearch = jest.fn()
  const user = userEvent.setup()
  render(<ProductSearchBar initialFilters={{}} onSearch={onSearch} onReset={jest.fn()} />)

  await user.type(screen.getByLabelText(/name contains/i), '  pen ')
  await user.click(screen.getByRole('button', { name: /search/i }))

  expect(onSearch).toHaveBeenCalledTimes(1)
  expect(onSearch.mock.calls[0][0].name).toBe('pen')
})

it('shows a validation error and does not search when min > max', async () => {
  const onSearch = jest.fn()
  const user = userEvent.setup()
  render(<ProductSearchBar initialFilters={{}} onSearch={onSearch} onReset={jest.fn()} />)

  const min = screen.getByLabelText(/min price/i)
  const max = screen.getByLabelText(/max price/i)
  await user.type(min, '10')
  await user.type(max, '1')
  await user.click(screen.getByRole('button', { name: /search/i }))

  expect(onSearch).not.toHaveBeenCalled()
  expect(await screen.findByText(/maximum price must be at least/i)).toBeInTheDocument()
})

it('reset clears fields and calls onReset', async () => {
  const onReset = jest.fn()
  const user = userEvent.setup()
  render(<ProductSearchBar initialFilters={{ name: 'pen' }} onSearch={jest.fn()} onReset={onReset} />)

  await user.click(screen.getByRole('button', { name: /reset/i }))
  expect(onReset).toHaveBeenCalledTimes(1)
  expect(screen.getByLabelText(/name contains/i)).toHaveValue('')
})
