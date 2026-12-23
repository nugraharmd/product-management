import { z } from 'zod'
import type { ProductPayload } from '@/types/product'

/**
 * Form/search validation mirroring the BE Bean Validation rules, so invalid
 * input is caught in the UI with the same limits the server enforces.
 */

export const productFormSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(200, 'Name must be at most 200 characters'),
  description: z
    .string()
    .trim()
    .max(1000, 'Description must be at most 1000 characters')
    .optional()
    .transform((value) => (value ? value : undefined)),
  price: z
    .number({ required_error: 'Price is required' })
    .min(0.01, 'Price must be greater than 0')
    .refine((value) => Number.isFinite(value) && Math.round(value * 100) / 100 === value, {
      message: 'Price must have at most 2 decimal places',
    }),
})

export type ProductFormValues = z.infer<typeof productFormSchema>
export type ProductFormErrors = Partial<Record<keyof ProductFormValues, string>>

export function validateProductForm(values: ProductFormValues): {
  data?: ProductPayload
  errors: ProductFormErrors
} {
  const result = productFormSchema.safeParse(values)
  if (result.success) return { data: result.data, errors: {} }
  return { errors: toFieldErrors(result.error) }
}

export const productSearchSchema = z
  .object({
    name: z.string().trim().max(200, 'Name is too long').optional(),
    minPrice: z.number().min(0, 'Minimum price must be 0 or more').optional(),
    maxPrice: z.number().min(0, 'Maximum price must be 0 or more').optional(),
  })
  .superRefine((values, ctx) => {
    if (
      values.minPrice !== undefined &&
      values.maxPrice !== undefined &&
      values.minPrice > values.maxPrice
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['maxPrice'],
        message: 'Maximum price must be at least the minimum price',
      })
    }
  })

export type ProductSearchValues = z.infer<typeof productSearchSchema>
export type ProductSearchErrors = Partial<Record<'name' | 'minPrice' | 'maxPrice', string>>

export function validateProductSearch(values: ProductSearchValues): {
  data?: ProductSearchValues
  errors: ProductSearchErrors
} {
  const result = productSearchSchema.safeParse(values)
  if (result.success) return { data: result.data, errors: {} }
  return { errors: toFieldErrors(result.error) as ProductSearchErrors }
}

export const loginSchema = z.object({
  username: z.string().trim().min(1, 'Username is required'),
  password: z.string().min(1, 'Password is required'),
})

export const registerSchema = z.object({
  username: z
    .string()
    .trim()
    .min(3, 'Username must be 3-50 characters')
    .max(50, 'Username must be 3-50 characters')
    .regex(/^[A-Za-z0-9_.-]+$/, 'Letters, digits, _ . - only'),
  email: z.string().trim().email('Enter a valid email address'),
  // Max 72 mirrors the BE BCrypt input limit.
  password: z.string().min(8, 'Password must be at least 8 characters').max(72, 'Password must be at most 72 characters'),
})

export type LoginFormValues = z.infer<typeof loginSchema>
export type RegisterFormValues = z.infer<typeof registerSchema>

/** zod issues -> first message per field, for inline form errors. */
export function toFieldErrors(error: z.ZodError): Record<string, string> {
  const errors: Record<string, string> = {}
  for (const issue of error.issues) {
    const field = String(issue.path[0] ?? 'form')
    errors[field] ??= issue.message
  }
  return errors
}
