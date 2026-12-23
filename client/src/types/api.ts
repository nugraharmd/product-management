/**
 * Wire contract shared with the Spring Boot API.
 * Every response uses the server's ApiResponse envelope:
 * { success, message, data, errors, timestamp }.
 */
export interface ApiResponse<T> {
  success: boolean
  message: string
  data: T
  errors: string[]
  timestamp: string
}

/** Server-selected page payload (mirrors the BE PagedResponse record). */
export interface PagedResponse<T> {
  content: T[]
  page: number
  size: number
  totalElements: number
  totalPages: number
  last: boolean
}
