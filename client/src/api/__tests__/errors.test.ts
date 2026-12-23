import axios from 'axios'
import { ApiError, toApiError, unwrap } from '@/api/errors'
import type { ApiResponse } from '@/types/api'

describe('unwrap', () => {
  it('returns data for a successful envelope', () => {
    const envelope: ApiResponse<number> = {
      success: true,
      message: 'ok',
      data: 42,
      errors: [],
      timestamp: '2026-01-01T00:00:00Z',
    }
    expect(unwrap(envelope)).toBe(42)
  })

  it('throws ApiError with server message and field errors on failure envelope', () => {
    const envelope: ApiResponse<null> = {
      success: false,
      message: 'Validation failed',
      data: null,
      errors: ['name: required'],
      timestamp: '2026-01-01T00:00:00Z',
    }
    expect(() => unwrap(envelope)).toThrow(ApiError)
    try {
      unwrap(envelope)
    } catch (error) {
      expect((error as ApiError).errors).toEqual(['name: required'])
    }
  })
})

function axiosErrorWith(responseData: unknown, status: number) {
  const error = new axios.AxiosError('Request failed')
  error.response = {
    data: responseData,
    status,
    statusText: '',
    headers: {},
    config: { headers: new axios.AxiosHeaders() },
  } as never
  return error
}

describe('toApiError', () => {
  it('passes ApiError through unchanged', () => {
    const original = new ApiError('boom', 418)
    expect(toApiError(original)).toBe(original)
  })

  it('extracts message/status/errors from the BE envelope', () => {
    const error = axiosErrorWith({ success: false, message: 'Duplicate', errors: ['x'] }, 409)
    const mapped = toApiError(error)
    expect(mapped.status).toBe(409)
    expect(mapped.message).toBe('Duplicate')
    expect(mapped.errors).toEqual(['x'])
  })

  it('maps a response-less axios error to a network message', () => {
    const mapped = toApiError(new axios.AxiosError('Network Error'))
    expect(mapped.status).toBe(0)
    expect(mapped.message).toMatch(/Network error/)
  })

  it('wraps unknown values generically', () => {
    expect(toApiError('nope').message).toBe('Unexpected error')
    expect(toApiError(new Error('kaput')).message).toBe('kaput')
  })
})
