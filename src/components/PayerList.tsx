import type { Order } from '../domain/order'
import styles from './PayerList.module.css'

interface Props {
  payer: Order['payer']
  /** Раскладку задаёт место, где стоит список: страница или окно оплаты. */
  className?: string
}

export function PayerList({ payer, className = '' }: Props) {
  const rows = [
    ['Организация', payer.name],
    ['ИНН', payer.inn],
    ['КПП', payer.kpp],
    ['Адрес', payer.address],
    ['Эл. почта', payer.email],
  ]

  return (
    <dl className={`${styles.list} ${className}`}>
      {rows.map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  )
}
