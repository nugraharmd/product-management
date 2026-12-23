import type { ReactNode } from 'react'
import { Button } from 'primereact/button'
import { Dialog } from 'primereact/dialog'

interface ConfirmDialogProps {
  visible: boolean
  title: string
  message: ReactNode
  confirmLabel?: string
  confirmIcon?: string
  /** 'danger' renders a red confirm button (delete), otherwise primary. */
  danger?: boolean
  cancelLabel?: string
  loading?: boolean
  onConfirm: () => void
  onCancel: () => void
}

/**
 * Reusable confirmation modal (message + Cancel/Confirm buttons) built on
 * PrimeReact Dialog/Button. Used for logout and product deletion so every
 * destructive/confirm action looks and behaves identically.
 */
export function ConfirmDialog({
  visible,
  title,
  message,
  confirmLabel = 'Confirm',
  confirmIcon = 'pi pi-check',
  danger = false,
  cancelLabel = 'Cancel',
  loading = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  return (
    <Dialog visible={visible} onHide={onCancel} header={title} style={{ width: '24rem' }} modal>
      <p>{message}</p>
      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
        <Button label={cancelLabel} severity="secondary" outlined onClick={onCancel} />
        <Button
          label={confirmLabel}
          icon={confirmIcon}
          severity={danger ? 'danger' : undefined}
          onClick={onConfirm}
          loading={loading}
        />
      </div>
    </Dialog>
  )
}
