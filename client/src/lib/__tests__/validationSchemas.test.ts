import {
  loginSchema,
  registerSchema,
  validateProductForm,
  validateProductSearch,
} from '@/lib/validationSchemas'

describe('validateProductForm', () => {
  it('accepts a valid product and trims fields', () => {
    const result = validateProductForm({
      name: '  Pen  ',
      description: '  Blue ',
      price: 9.99,
    })
    expect(result.data).toEqual({ name: 'Pen', description: 'Blue', price: 9.99 })
    expect(result.errors).toEqual({})
  })

  it('turns an empty description into undefined', () => {
    const result = validateProductForm({ name: 'Pen', description: '   ', price: 1 })
    expect(result.data?.description).toBeUndefined()
  })

  it('rejects blank name, non-positive and 3-decimal prices', () => {
    expect(validateProductForm({ name: ' ', price: 1 }).errors.name).toBeDefined()
    expect(validateProductForm({ name: 'Pen', price: 0 }).errors.price).toBeDefined()
    expect(validateProductForm({ name: 'Pen', price: 1.234 }).errors.price).toBeDefined()
  })
})

describe('validateProductSearch', () => {
  it('accepts a valid range', () => {
    const result = validateProductSearch({ name: 'pen', minPrice: 1, maxPrice: 10 })
    expect(result.errors).toEqual({})
    expect(result.data?.minPrice).toBe(1)
  })

  it('rejects min greater than max with error on maxPrice', () => {
    const result = validateProductSearch({ minPrice: 10, maxPrice: 1 })
    expect(result.data).toBeUndefined()
    expect(result.errors.maxPrice).toBeDefined()
  })

  it('rejects negative prices', () => {
    expect(validateProductSearch({ minPrice: -1 }).errors.minPrice).toBeDefined()
  })
})

describe('auth schemas', () => {
  it('login requires username and password', () => {
    expect(loginSchema.safeParse({ username: '', password: '' }).success).toBe(false)
    expect(loginSchema.safeParse({ username: 'alice', password: 'x' }).success).toBe(true)
  })

  it('register enforces username pattern, email format and password length', () => {
    const base = { username: 'alice_1', email: 'alice@example.com', password: 'secret123' }
    expect(registerSchema.safeParse(base).success).toBe(true)
    expect(registerSchema.safeParse({ ...base, username: 'a!' }).success).toBe(false)
    expect(registerSchema.safeParse({ ...base, email: 'nope' }).success).toBe(false)
    expect(registerSchema.safeParse({ ...base, password: 'short' }).success).toBe(false)
  })
})
