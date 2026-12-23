import { useEffect, useState } from 'react'
import { Button } from 'primereact/button'
import { Dialog } from 'primereact/dialog'
import { InputNumber } from 'primereact/inputnumber'
import { InputText } from 'primereact/inputtext'
import { InputTextarea } from 'primereact/inputtextarea'
import {
  validateProductForm,
  type ProductFormErrors,
  type ProductFormValues,
} from '@/lib/validationSchemas'
import type { Product, ProductPayload } from '@/types/product'

interface ProductFormDialogProps {
  visible: boolean
  /** null = create mode; a product = edit mode (form pre-filled from it). */
  product: Product | null
  submitting: boolean
  onClose: () => void
  onSubmit: (payload: ProductPayload) => Promise<void>
}

/** Create/edit dialog. Zod validation mirrors the BE rules; errors render inline. */
export function ProductFormDialog({
  visible,
  product,
  submitting,
  onClose,
  onSubmit,
}: ProductFormDialogProps) {
  const [values, setValues] = useState<ProductFormValues>({ name: '', description: '', price: 0 })
  const [errors, setErrors] = useState<ProductFormErrors>({})

  // Re-seed the form whenever the dialog opens for create or edit.
  useEffect(() => {
    if (visible) {
      setValues({
        name: product?.name ?? '',
        description: product?.description ?? '',
        price: product?.price ?? 0,
      })
      setErrors({})
    }
  }, [visible, product])

  const handleSubmit = async () => {
    const { data, errors: validationErrors } = validateProductForm(values)
    setErrors(validationErrors)
    if (!data) return
    await onSubmit(data)
  }

  return (
    <Dialog
      visible={visible}
      onHide={onClose}
      header={product ? 'Edit product' : 'Create product'}
      style={{ width: '28rem' }}
      modal
    >
      <form
        onSubmit={(event) => {
          event.preventDefault()
          void handleSubmit()
        }}
      >
        <div className="form-field">
          <label htmlFor="product-name">Name</label>
          <InputText
            id="product-name"
            value={values.name}
            onChange={(event) => setValues((current) => ({ ...current, name: event.target.value }))}
            invalid={Boolean(errors.name)}
          />
          {errors.name ? <span className="field-error">{errors.name}</span> : null}
        </div>

        <div className="form-field">
          <label htmlFor="product-description">Description</label>
          <InputTextarea
            id="product-description"
            value={values.description ?? ''}
            onChange={(event) => setValues((current) => ({ ...current, description: event.target.value }))}
            rows={3}
            invalid={Boolean(errors.description)}
          />
          {errors.description ? <span className="field-error">{errors.description}</span> : null}
        </div>

        <div className="form-field">
          <label htmlFor="product-price">Price</label>
          {/* inputId (not id): PrimeReact puts `id` on the wrapper span, which would break <label htmlFor>. */}
          <InputNumber
            inputId="product-price"
            value={values.price}
            onValueChange={(event) =>
              setValues((current) => ({ ...current, price: event.value ?? Number.NaN }))
            }
            mode="decimal"
            minFractionDigits={2}
            maxFractionDigits={2}
            min={0}
            invalid={Boolean(errors.price)}
          />
          {errors.price ? <span className="field-error">{errors.price}</span> : null}
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
          <Button label="Cancel" severity="secondary" outlined type="button" onClick={onClose} />
          <Button label={product ? 'Save' : 'Create'} icon="pi pi-check" type="submit" loading={submitting} />
        </div>
      </form>
    </Dialog>
  )
}
