import { z } from 'zod'

export const userSchema = z.object({
  id: z.number().int(),
  username: z.string(),
  email: z.string(),
})

export type User = z.infer<typeof userSchema>

export const authResponseSchema = z.object({
  accessToken: z.string(),
  tokenType: z.string(),
  expiresInMs: z.number(),
  user: userSchema,
})

export type AuthResponse = z.infer<typeof authResponseSchema>

export interface LoginPayload {
  username: string
  password: string
}

export interface RegisterPayload {
  username: string
  email: string
  password: string
}
