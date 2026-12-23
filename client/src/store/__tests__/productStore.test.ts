import { productApi } from '@/api/productApi'
import { useProductStore } from '@/store/productStore'
import type { Product } from '@/types/product'

// spyOn (not jest.mock): the SWC transformer does not hoist jest.mock calls.
const mocked = productApi as unknown as {
  search: jest.Mock
  create: jest.Mock
  update: jest.Mock
  delete: jest.Mock
}

const pen: Product = {
  id: 1,
  name: 'Pen',
  description: 'Blue',
  price: 9.99,
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
}

function page(content: Product[], overrides: Record<string, unknown> = {}) {
  return {
    content,
    page: 0,
    size: 20,
    totalElements: content.length,
    totalPages: 1,
    last: true,
    ...overrides,
  }
}

beforeEach(() => {
  jest.restoreAllMocks()
  jest.spyOn(productApi, 'search')
  jest.spyOn(productApi, 'create')
  jest.spyOn(productApi, 'update')
  jest.spyOn(productApi, 'delete')
  useProductStore.setState({
    items: [],
    page: 0,
    size: 20,
    totalElements: 0,
    totalPages: 0,
    last: true,
    filters: {},
    loading: false,
    error: null,
  })
})

it('fetchProducts loads the current page into state', async () => {
  mocked.search.mockResolvedValue(page([pen], { totalElements: 1 }))
  await useProductStore.getState().fetchProducts()

  const state = useProductStore.getState()
  expect(state.items).toHaveLength(1)
  expect(state.totalElements).toBe(1)
  expect(state.loading).toBe(false)
  expect(mocked.search).toHaveBeenCalledWith({ page: 0, size: 20 })
})

it('fetchProducts records the error instead of throwing', async () => {
  mocked.search.mockRejectedValue(new Error('Network error'))
  await useProductStore.getState().fetchProducts()
  expect(useProductStore.getState().error?.message).toBe('Network error')
  expect(useProductStore.getState().loading).toBe(false)
})

it('setFilters resets to page 0 and refetches with the filters', async () => {
  useProductStore.setState({ page: 3 })
  mocked.search.mockResolvedValue(page([], { page: 0 }))
  await useProductStore.getState().setFilters({ name: 'pen', minPrice: 1 })

  expect(useProductStore.getState().page).toBe(0)
  expect(mocked.search).toHaveBeenCalledWith({ name: 'pen', minPrice: 1, page: 0, size: 20 })
})

it('setPage refetches the requested page', async () => {
  mocked.search.mockResolvedValue(page([], { page: 2 }))
  await useProductStore.getState().setPage(2, 10)
  expect(mocked.search).toHaveBeenCalledWith({ page: 2, size: 10 })
})

it('createProduct returns the created product and refreshes the list', async () => {
  mocked.create.mockResolvedValue(pen)
  mocked.search.mockResolvedValue(page([pen]))
  const created = await useProductStore.getState().createProduct({ name: 'Pen', price: 9.99 })
  expect(created.id).toBe(1)
  expect(useProductStore.getState().items).toHaveLength(1)
})

it('updateProduct returns the updated product', async () => {
  mocked.update.mockResolvedValue({ ...pen, name: 'Pencil' })
  mocked.search.mockResolvedValue(page([{ ...pen, name: 'Pencil' }]))
  const updated = await useProductStore.getState().updateProduct(1, { name: 'Pencil', price: 1 })
  expect(updated.name).toBe('Pencil')
})

it('deleteProduct steps back a page when deleting the last row', async () => {
  useProductStore.setState({ items: [pen], page: 2 })
  mocked.delete.mockResolvedValue(undefined)
  mocked.search.mockResolvedValue(page([pen], { page: 1 }))
  await useProductStore.getState().deleteProduct(1)

  expect(mocked.delete).toHaveBeenCalledWith(1)
  expect(mocked.search).toHaveBeenCalledWith({ page: 1, size: 20 })
})

it('mutations surface ApiError on failure', async () => {
  mocked.create.mockRejectedValue(new Error('Validation failed'))
  await expect(
    useProductStore.getState().createProduct({ name: 'Pen', price: 1 }),
  ).rejects.toThrow('Validation failed')
})
