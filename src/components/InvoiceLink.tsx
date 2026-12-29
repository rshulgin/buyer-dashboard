import type { ReactNode } from 'react'
import type { Order } from '../domain/order'

interface Props {
  invoice: Order['invoice']
  className?: string
  /** Название для программ чтения с экрана, если из видимой надписи неясно, что скачивается. */
  label?: string
  children: ReactNode
}

/** Скачивает PDF счёта с понятным именем файла. */
export function InvoiceLink({ invoice, className, label, children }: Props) {
  return (
    <a
      className={className}
      aria-label={label}
      href={`${import.meta.env.BASE_URL}materials/${invoice.filename}`}
      download={`invoice-${invoice.number}.pdf`}
    >
      {children}
    </a>
  )
}
