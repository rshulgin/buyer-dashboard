import type { ReactNode } from 'react'
import type { Order } from '../domain/order'

interface Props {
  invoice: Order['invoice']
  className?: string
  children: ReactNode
}

/** Скачивает PDF счёта с понятным именем файла. */
export function InvoiceLink({ invoice, className, children }: Props) {
  return (
    <a
      className={className}
      href={`${import.meta.env.BASE_URL}materials/${invoice.filename}`}
      download={`invoice-${invoice.number}.pdf`}
    >
      {children}
    </a>
  )
}
