import { httpClient } from '@/api/httpClient'
import { ApiError, unwrap } from '@/api/errors'
import {
  pagedProductSchema,
  productSchema,
  type PagedProducts,
  type Product,
  type ProductPayload,
  type ProductSearchParams,
} from '@/types/product'
import type { ApiResponse } from '@/types/api'

/**
 * Product endpoints (see BE ProductController). Responses are unwrapped
 * from the ApiResponse envelope and validated with zod before use, so a
 * contract drift fails here with a clear error instead of later in the UI.
 */
export const productApi = {
  async search(params: ProductSearchParams): Promise<PagedProducts> {
    const query: Record<string, string | number> = { page: params.page, size: params.size }
    if (params.name?.trim()) query.name = params.name.trim()
    if (params.minPrice !== undefined) query.minPrice = params.minPrice
    if (params.maxPrice !== undefined) query.maxPrice = params.maxPrice
    if (params.sort) query.sort = params.sort

    const { data } = await httpClient.get<ApiResponse<unknown>>('/products', { params: query })
    return parse(() => pagedProductSchema.parse(unwrap(data)))
  },

  async getById(id: number): Promise<Product> {
    const { data } = await httpClient.get<ApiResponse<unknown>>(`/products/${id}`)
    return parse(() => productSchema.parse(unwrap(data)))
  },

  async create(payload: ProductPayload): Promise<Product> {
    const { data } = await httpClient.post<ApiResponse<unknown>>('/products', payload)
    return parse(() => productSchema.parse(unwrap(data)))
  },

  async update(id: number, payload: ProductPayload): Promise<Product> {
    const { data } = await httpClient.put<ApiResponse<unknown>>(`/products/${id}`, payload)
    return parse(() => productSchema.parse(unwrap(data)))
  },

  async delete(id: number): Promise<void> {
    const { data } = await httpClient.delete<ApiResponse<unknown>>(`/products/${id}`)
    unwrap(data)
  },
}

function parse<T>(run: () => T): T {
  try {
    return run()
  } catch (error) {
    if (error instanceof ApiError) throw error
    throw new ApiError('Unexpected response format from server')
  }
}
