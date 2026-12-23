import { httpClient } from '@/api/httpClient'
import { ApiError, unwrap } from '@/api/errors'
import {
  authResponseSchema,
  type AuthResponse,
  type LoginPayload,
  type RegisterPayload,
} from '@/types/auth'
import type { ApiResponse } from '@/types/api'

export const authApi = {
  async login(payload: LoginPayload): Promise<AuthResponse> {
    const { data } = await httpClient.post<ApiResponse<unknown>>('/auth/login', payload)
    return parse(data)
  },

  async register(payload: RegisterPayload): Promise<AuthResponse> {
    const { data } = await httpClient.post<ApiResponse<unknown>>('/auth/register', payload)
    return parse(data)
  },
}

function parse(envelope: ApiResponse<unknown>): AuthResponse {
  try {
    return authResponseSchema.parse(unwrap(envelope))
  } catch (error) {
    if (error instanceof ApiError) throw error
    throw new ApiError('Unexpected response format from server')
  }
}
