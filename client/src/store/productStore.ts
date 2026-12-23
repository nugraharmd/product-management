import { create } from 'zustand'
import { productApi } from '@/api/productApi'
import { toApiError, type ApiError } from '@/api/errors'
import type { Product, ProductPayload, ProductSearchParams } from '@/types/product'

export interface ProductFilters {
  name?: string
  minPrice?: number
  maxPrice?: number
  /** "field,asc|desc" understood by the BE (default: createdAt,desc). */
  sort?: string
}

interface ProductState {
  items: Product[]
  page: number
  size: number
  totalElements: number
  totalPages: number
  last: boolean
  filters: ProductFilters
  loading: boolean
  error: ApiError | null

  fetchProducts: () => Promise<void>
  setFilters: (filters: ProductFilters) => Promise<void>
  setPage: (page: number, size: number) => Promise<void>
  createProduct: (payload: ProductPayload) => Promise<Product>
  updateProduct: (id: number, payload: ProductPayload) => Promise<Product>
  deleteProduct: (id: number) => Promise<void>
}

/**
 * Server-state for the product list: the BE owns pagination/search/sort,
 * this store only mirrors the current page. Not persisted — list state is
 * re-fetched from the server on load (unlike the auth session).
 * Mutations re-throw ApiError for toasts and refresh the current page so
 * the table always reflects server truth (incl. cache eviction on the BE).
 */
export const useProductStore = create<ProductState>()((set, get) => ({
  items: [],
  page: 0,
  size: 20,
  totalElements: 0,
  totalPages: 0,
  last: true,
  filters: {},
  loading: false,
  error: null,

  fetchProducts: async () => {
    set({ loading: true, error: null })
    try {
      const { filters, page, size } = get()
      const params: ProductSearchParams = { ...filters, page, size }
      const result = await productApi.search(params)
      set({
        items: result.content,
        page: result.page,
        size: result.size,
        totalElements: result.totalElements,
        totalPages: result.totalPages,
        last: result.last,
      })
    } catch (error) {
      set({ error: toApiError(error) })
    } finally {
      set({ loading: false })
    }
  },

  setFilters: async (filters) => {
    // A new search always restarts at the first page.
    set({ filters, page: 0 })
    await get().fetchProducts()
  },

  setPage: async (page, size) => {
    set({ page, size })
    await get().fetchProducts()
  },

  createProduct: async (payload) => {
    try {
      const created = await productApi.create(payload)
      await get().fetchProducts()
      return created
    } catch (error) {
      throw toApiError(error)
    }
  },

  updateProduct: async (id, payload) => {
    try {
      const updated = await productApi.update(id, payload)
      await get().fetchProducts()
      return updated
    } catch (error) {
      throw toApiError(error)
    }
  },

  deleteProduct: async (id) => {
    try {
      await productApi.delete(id)
      // If the last row of a page was deleted, step back one page.
      const { items, page } = get()
      if (items.length <= 1 && page > 0) {
        set({ page: page - 1 })
      }
      await get().fetchProducts()
    } catch (error) {
      throw toApiError(error)
    }
  },
}))
