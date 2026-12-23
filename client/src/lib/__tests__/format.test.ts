import { formatDateTime, formatPrice } from '@/lib/format'

describe('formatPrice', () => {
  it('formats USD with two decimals', () => {
    expect(formatPrice(9.99)).toBe('$9.99')
    expect(formatPrice(5)).toBe('$5.00')
  })
})

describe('formatDateTime', () => {
  it('formats an ISO timestamp', () => {
    expect(formatDateTime('2026-01-01T00:00:00.000Z')).not.toBe('2026-01-01T00:00:00.000Z')
  })

  it('returns the input untouched for invalid dates', () => {
    expect(formatDateTime('not-a-date')).toBe('not-a-date')
  })
})
