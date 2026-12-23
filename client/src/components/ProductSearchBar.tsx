import { useState } from 'react'
import { Button } from 'primereact/button'
import { InputNumber } from 'primereact/inputnumber'
import { InputText } from 'primereact/inputtext'
import {
  validateProductSearch,
  type ProductSearchErrors,
  type ProductSearchValues,
} from '@/lib/validationSchemas'
import type { ProductFilters } from '@/store/productStore'

interface ProductSearchBarProps {
  initialFilters: ProductFilters
  onSearch: (filters: ProductFilters) => void
  onReset: () => void
}

/**
 * Name + price-range filter form. Validation (incl. min <= max) runs locally
 * with zod; the parent/store performs the actual server search.
 */
export function ProductSearchBar({ initialFilters, onSearch, onReset }: ProductSearchBarProps) {
  const [name, setName] = useState(initialFilters.name ?? '')
  const [minPrice, setMinPrice] = useState<number | null>(initialFilters.minPrice ?? null)
  const [maxPrice, setMaxPrice] = useState<number | null>(initialFilters.maxPrice ?? null)
  const [errors, setErrors] = useState<ProductSearchErrors>({})

  const handleSearch = () => {
    const values: ProductSearchValues = {
      name: name.trim() ? name.trim() : undefined,
      minPrice: minPrice ?? undefined,
      maxPrice: maxPrice ?? undefined,
    }
    const { data, errors: validationErrors } = validateProductSearch(values)
    setErrors(validationErrors)
    if (!data) return
    onSearch({ name: data.name, minPrice: data.minPrice, maxPrice: data.maxPrice })
  }

  const handleReset = () => {
    setName('')
    setMinPrice(null)
    setMaxPrice(null)
    setErrors({})
    onReset()
  }

  return (
    <form
      className="search-bar"
      onSubmit={(event) => {
        event.preventDefault()
        handleSearch()
      }}
    >
      <div className="field">
        <label htmlFor="search-name">Name contains</label>
        <InputText
          id="search-name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="e.g. pen"
        />
        {errors.name ? <span className="field-error">{errors.name}</span> : null}
      </div>

      <div className="field">
        <label htmlFor="search-min-price">Min price</label>
        {/* inputId (not id): PrimeReact puts `id` on the wrapper span, which would break <label htmlFor>. */}
        <InputNumber
          inputId="search-min-price"
          value={minPrice}
          onValueChange={(event) => setMinPrice(event.value ?? null)}
          min={0}
          showButtons={false}
          placeholder="0"
        />
        {errors.minPrice ? <span className="field-error">{errors.minPrice}</span> : null}
      </div>

      <div className="field">
        <label htmlFor="search-max-price">Max price</label>
        <InputNumber
          inputId="search-max-price"
          value={maxPrice}
          onValueChange={(event) => setMaxPrice(event.value ?? null)}
          min={0}
          showButtons={false}
          placeholder="Any"
        />
        {errors.maxPrice ? <span className="field-error">{errors.maxPrice}</span> : null}
      </div>

      <Button label="Search" icon="pi pi-search" type="submit" />
      <Button label="Reset" icon="pi pi-times" type="button" severity="secondary" outlined onClick={handleReset} />
    </form>
  )
}
