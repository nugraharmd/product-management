import { productApi } from '@/api/productApi'
import { httpClient } from '@/api/httpClient'

// spyOn (not jest.mock): the SWC transformer does not hoist jest.mock calls.
const mocked = httpClient as unknown as {
  get: jest.Mock
  post: jest.Mock
  put: jest.Mock
  delete: jest.Mock
}

const product = {
  id: 1,
  name: 'Pen',
  description: 'Blue pen',
  price: 9.99,
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
}

function envelope(data: unknown) {
  return {
    data: { success: true, message: 'ok', data, errors: [], timestamp: '2026-01-01T00:00:00Z' },
  }
}

beforeEach(() => {
  jest.restoreAllMocks()
  jest.spyOn(httpClient, 'get')
  jest.spyOn(httpClient, 'post')
  jest.spyOn(httpClient, 'put')
  jest.spyOn(httpClient, 'delete')
})

describe('productApi.search', () => {
  it('sends only defined filters and unwraps the page', async () => {
    mocked.get.mockResolvedValue(
      envelope({ content: [product], page: 0, size: 20, totalElements: 1, totalPages: 1, last: true }),
    )

    const result = await productApi.search({ name: ' pen ', minPrice: 1, page: 0, size: 20 })

    expect(mocked.get).toHaveBeenCalledWith('/products', {
      params: { page: 0, size: 20, name: 'pen', minPrice: 1 },
    })
    expect(result.content).toHaveLength(1)
    expect(result.content[0].name).toBe('Pen')
  })

  it('rejects a malformed payload instead of trusting it', async () => {
    mocked.get.mockResolvedValue(envelope({ content: [{ id: 'x' }], page: 0, size: 20, totalElements: 1, totalPages: 1, last: true }))
    await expect(productApi.search({ page: 0, size: 20 })).rejects.toThrow('Unexpected response format')
  })

  it('propagates API failures from the envelope', async () => {
    mocked.get.mockResolvedValue({
      data: { success: false, message: 'bad range', data: null, errors: [], timestamp: 't' },
    })
    await expect(productApi.search({ page: 0, size: 20 })).rejects.toThrow('bad range')
  })
})

describe('productApi mutations', () => {
  it('create posts and returns the created product', async () => {
    mocked.post.mockResolvedValue(envelope(product))
    const result = await productApi.create({ name: 'Pen', price: 9.99 })
    expect(result.id).toBe(1)
    expect(mocked.post).toHaveBeenCalledWith('/products', { name: 'Pen', price: 9.99 })
  })

  it('update puts to the product url', async () => {
    mocked.put.mockResolvedValue(envelope({ ...product, name: 'Pencil' }))
    const result = await productApi.update(1, { name: 'Pencil', price: 1 })
    expect(result.name).toBe('Pencil')
    expect(mocked.put).toHaveBeenCalledWith('/products/1', { name: 'Pencil', price: 1 })
  })

  it('getById gets one product', async () => {
    mocked.get.mockResolvedValue(envelope(product))
    expect((await productApi.getById(1)).name).toBe('Pen')
  })

  it('delete resolves on success envelope', async () => {
    mocked.delete.mockResolvedValue(envelope(null))
    await expect(productApi.delete(1)).resolves.toBeUndefined()
  })
})
