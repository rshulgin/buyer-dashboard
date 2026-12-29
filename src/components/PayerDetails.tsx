import type { Order } from '../domain/order'
import styles from './PayerDetails.module.css'
import { PayerList } from './PayerList'

export function PayerDetails({ payer }: { payer: Order['payer'] }) {
  return (
    <section className={styles.section} aria-labelledby="payer-title">
      <h2 id="payer-title" className={styles.heading}>Реквизиты плательщика</h2>
      <PayerList payer={payer} className={styles.list} />
    </section>
  )
}
