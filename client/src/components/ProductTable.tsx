import { Button } from 'primereact/button'
import { Column } from 'primereact/column'
import { DataTable, type DataTablePageEvent, type DataTableSortEvent } from 'primereact/datatable'
import { formatDateTime, formatPrice } from '@/lib/format'
import type { Product } from '@/types/product'

interface ProductTableProps {
  products: Product[]
  totalElements: number
  page: number
  size: number
  sort?: string
  loading: boolean
  canWrite: boolean
  onPage: (page: number, size: number) => void
  onSort: (sort: string) => void
  onEdit: (product: Product) => void
  onDelete: (product: Product) => void
}

/**
 * Server-side (lazy) table: pagination and sorting are delegated to the BE,
 * this component only renders the current page and reports page/sort events.
 * PrimeReact's page index is 0-based, matching the BE `page` parameter.
 */
export function ProductTable({
  products,
  totalElements,
  page,
  size,
  sort,
  loading,
  canWrite,
  onPage,
  onSort,
  onEdit,
  onDelete,
}: ProductTableProps) {
  const handlePage = (event: DataTablePageEvent) => {
    // PrimeReact types page/rows as possibly undefined on some events; fall back to current values.
    onPage(event.page ?? page, event.rows ?? size)
  }

  const handleSort = (event: DataTableSortEvent) => {
    if (!event.sortField) return
    const direction = event.sortOrder === -1 ? 'desc' : 'asc'
    onSort(`${event.sortField},${direction}`)
  }

  const sortParts = sort?.split(',')
  const sortField = sortParts?.[0]
  const sortOrder = sortParts?.[1] === 'desc' ? -1 : 1

  const actionsTemplate = (product: Product) => (
    <span>
      <Button
        icon="pi pi-pencil"
        text
        rounded
        aria-label={`Edit ${product.name}`}
        title={canWrite ? 'Edit' : 'Login to edit products'}
        disabled={!canWrite}
        onClick={() => onEdit(product)}
      />
      <Button
        icon="pi pi-trash"
        text
        rounded
        severity="danger"
        aria-label={`Delete ${product.name}`}
        title={canWrite ? 'Delete' : 'Login to delete products'}
        disabled={!canWrite}
        onClick={() => onDelete(product)}
      />
    </span>
  )

  return (
    <DataTable
      value={products}
      lazy
      paginator
      rows={size}
      first={page * size}
      totalRecords={totalElements}
      rowsPerPageOptions={[10, 20, 50]}
      loading={loading}
      emptyMessage="No products found"
      sortField={sortField}
      sortOrder={sortField ? sortOrder : undefined}
      onPage={handlePage}
      onSort={handleSort}
    >
      <Column field="id" header="ID" style={{ width: '5rem' }} />
      <Column field="name" header="Name" sortable />
      <Column field="description" header="Description" body={(row: Product) => row.description ?? '—'} />
      <Column
        field="price"
        header="Price"
        sortable
        body={(row: Product) => formatPrice(row.price)}
        style={{ width: '9rem' }}
      />
      <Column
        field="createdAt"
        header="Created at"
        sortable
        body={(row: Product) => formatDateTime(row.createdAt)}
        style={{ width: '12rem' }}
      />
      <Column
        field="updatedAt"
        header="Updated at"
        sortable
        body={(row: Product) => formatDateTime(row.updatedAt)}
        style={{ width: '12rem' }}
      />
      <Column header="Actions" body={actionsTemplate} style={{ width: '8rem' }} />
    </DataTable>
  )
}
