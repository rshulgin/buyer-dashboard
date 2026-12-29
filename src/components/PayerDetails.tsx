import type { Order } from '../domain/order'
import styles from './PayerDetails.module.css'

export function PayerDetails({ payer }: { payer: Order['payer'] }) {
  const rows = [
    ['Организация', payer.name],
    ['ИНН', payer.inn],
    ['КПП', payer.kpp],
    ['Адрес', payer.address],
    ['Эл. почта', payer.email],
  ]

  return (
    <section className={styles.section} aria-labelledby="payer-title">
      <h2 id="payer-title" className={styles.heading}>Реквизиты плательщика</h2>
      <dl className={styles.list}>
        {rows.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}
