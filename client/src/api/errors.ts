import axios from 'axios'
import type { ApiResponse } from '@/types/api'

/** Single error type for the whole FE: components only ever catch this. */
export class ApiError extends Error {
  readonly status: number
  readonly errors: string[]

  constructor(message: string, status = 0, errors: string[] = []) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.errors = errors
  }
}

/** Business failure reported in a 2xx envelope (success=false), or a parse failure. */
export function unwrap<T>(envelope: ApiResponse<T>): T {
  if (!envelope?.success) {
    throw new ApiError(envelope?.message ?? 'Unexpected server response', 0, envelope?.errors ?? [])
  }
  return envelope.data
}

/** Translate any thrown value (axios, zod, unknown) into an ApiError. */
export function toApiError(error: unknown): ApiError {
  if (error instanceof ApiError) return error

  if (axios.isAxiosError(error)) {
    const data = error.response?.data as ApiResponse<unknown> | undefined
    if (data?.message) {
      return new ApiError(data.message, error.response?.status ?? 0, data.errors ?? [])
    }
    if (!error.response) {
      return new ApiError('Network error — is the server running?', 0)
    }
    return new ApiError(error.message || 'Request failed', error.response.status)
  }

  return new ApiError(error instanceof Error ? error.message : 'Unexpected error')
}
