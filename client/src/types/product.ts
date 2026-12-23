import { z } from 'zod'

/**
 * Runtime schema first, static type inferred from it — the FE/BE contract
 * is validated on every response instead of trusting the JSON blindly.
 * `description` is nullable because the BE column allows null.
 */
export const productSchema = z.object({
  id: z.number().int(),
  name: z.string(),
  description: z.string().nullable(),
  price: z.number(),
  createdAt: z.string(),
  updatedAt: z.string(),
})

export type Product = z.infer<typeof productSchema>

export const pagedProductSchema = z.object({
  content: z.array(productSchema),
  page: z.number().int(),
  size: z.number().int(),
  totalElements: z.number().int(),
  totalPages: z.number().int(),
  last: z.boolean(),
})

export type PagedProducts = z.infer<typeof pagedProductSchema>

/** Create/update payload (BE: PUT is a full replacement, same shape). */
export interface ProductPayload {
  name: string
  description?: string
  price: number
}

export interface ProductSearchParams {
  name?: string
  minPrice?: number
  maxPrice?: number
  page: number
  size: number
  /** e.g. "price,desc" — BE allow-list: id, name, price, createdAt, updatedAt */
  sort?: string
}
