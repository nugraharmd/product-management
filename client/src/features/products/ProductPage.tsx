import { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react'
import { Button } from 'primereact/button'
import { Toast, type Toast as PrimeToast } from 'primereact/toast'

// Lazy: the create/edit dialog code loads only on first open, not with the list.
const ProductFormDialog = lazy(async () => {
  const module = await import('@/components/ProductFormDialog')
  return { default: module.ProductFormDialog }
})
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { ProductSearchBar } from '@/components/ProductSearchBar'
import { ProductTable } from '@/components/ProductTable'
import { ApiError } from '@/api/errors'
import { useProductStore, type ProductFilters } from '@/store/productStore'
import type { Product, ProductPayload } from '@/types/product'

interface ProductPageProps {
  canWrite: boolean
}

/**
 * Product management screen: search + server-paginated table + create/edit
 * dialog + delete confirmation. All data flows through the zustand store;
 * this component only orchestrates dialogs and toasts.
 */
export function ProductPage({ canWrite }: ProductPageProps) {
  const toastRef = useRef<PrimeToast>(null)
  const [formVisible, setFormVisible] = useState(false)
  const [editing, setEditing] = useState<Product | null>(null)
  const [deleting, setDeleting] = useState<Product | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const items = useProductStore((state) => state.items)
  const page = useProductStore((state) => state.page)
  const size = useProductStore((state) => state.size)
  const totalElements = useProductStore((state) => state.totalElements)
  const filters = useProductStore((state) => state.filters)
  const loading = useProductStore((state) => state.loading)
  const error = useProductStore((state) => state.error)
  const fetchProducts = useProductStore((state) => state.fetchProducts)
  const setFilters = useProductStore((state) => state.setFilters)
  const setPage = useProductStore((state) => state.setPage)
  const createProduct = useProductStore((state) => state.createProduct)
  const updateProduct = useProductStore((state) => state.updateProduct)
  const deleteProduct = useProductStore((state) => state.deleteProduct)

  const notify = useCallback((severity: 'success' | 'error', summary: string, detail?: string) => {
    toastRef.current?.show({ severity, summary, detail })
  }, [])

  useEffect(() => {
    void fetchProducts()
  }, [fetchProducts])

  useEffect(() => {
    if (error) {
      notify('error', 'Failed to load products', error.message)
    }
  }, [error, notify])

  const handleSearch = (next: ProductFilters) => {
    // Keep the active sort when only the text/price filters change.
    void setFilters({ ...next, sort: filters.sort })
  }

  const handleReset = () => {
    void setFilters({})
  }

  const handleSort = (sort: string) => {
    void setFilters({ ...filters, sort })
  }

  const openCreate = () => {
    setEditing(null)
    setFormVisible(true)
  }

  const openEdit = (product: Product) => {
    setEditing(product)
    setFormVisible(true)
  }

  const handleSubmit = async (payload: ProductPayload) => {
    setSubmitting(true)
    try {
      if (editing) {
        await updateProduct(editing.id, payload)
        notify('success', 'Product updated')
      } else {
        await createProduct(payload)
        notify('success', 'Product created')
      }
      setFormVisible(false)
    } catch (caught) {
      notify('error', 'Save failed', caught instanceof ApiError ? caught.message : 'Unexpected error')
    } finally {
      setSubmitting(false)
    }
  }

  const handleDelete = async () => {
    if (!deleting) return
    setSubmitting(true)
    try {
      await deleteProduct(deleting.id)
      notify('success', 'Product deleted')
      setDeleting(null)
    } catch (caught) {
      notify('error', 'Delete failed', caught instanceof ApiError ? caught.message : 'Unexpected error')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section className="product-page">
      <Toast ref={toastRef} />

      <div className="page-toolbar">
        <h2>Products</h2>
        <Button
          label="New product"
          icon="pi pi-plus"
          onClick={openCreate}
          disabled={!canWrite}
          title={canWrite ? undefined : 'Login to create products'}
        />
      </div>

      <ProductSearchBar
        initialFilters={filters}
        onSearch={handleSearch}
        onReset={handleReset}
      />

      <ProductTable
        products={items}
        totalElements={totalElements}
        page={page}
        size={size}
        sort={filters.sort}
        loading={loading}
        canWrite={canWrite}
        onPage={(nextPage, nextSize) => void setPage(nextPage, nextSize)}
        onSort={handleSort}
        onEdit={openEdit}
        onDelete={setDeleting}
      />

      {formVisible ? (
        <Suspense fallback={null}>
          <ProductFormDialog
            visible={formVisible}
            product={editing}
            submitting={submitting}
            onClose={() => setFormVisible(false)}
            onSubmit={handleSubmit}
          />
        </Suspense>
      ) : null}

      <ConfirmDialog
        visible={deleting !== null}
        title="Delete product"
        message={
          <>
            Delete <strong>{deleting?.name}</strong>? This cannot be undone.
          </>
        }
        confirmLabel="Delete"
        confirmIcon="pi pi-trash"
        danger
        loading={submitting}
        onConfirm={() => void handleDelete()}
        onCancel={() => setDeleting(null)}
      />
    </section>
  )
}
