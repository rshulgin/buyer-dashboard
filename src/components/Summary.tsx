import { formatMoney, formatPositions } from '../domain/format'
import { isMatched, type Order } from '../domain/order'
import type { OrderView } from '../domain/status'
import styles from './Summary.module.css'

export function Summary({ order, view }: { order: Order; view: OrderView }) {
  const { total, payment } = view

  return (
    <div className={styles.summary}>
      <section className={styles.cell} aria-labelledby="total-title">
        <h2 id="total-title" className={styles.title}>{total?.caption ?? 'Сумма заказа'}</h2>
        {total ? (
          <>
            <p className={styles.amount} data-testid="total">{formatMoney(total.amount)}</p>
            <p className={styles.note}>{total.note}</p>
          </>
        ) : (
          <>
            <p className={styles.value}>Рассчитаем после подбора</p>
            <p className={styles.note}>Сейчас мы ещё не знаем цен поставщиков.</p>
          </>
        )}
      </section>

      <section className={styles.cell} aria-labelledby="payment-title">
        <h2 id="payment-title" className={styles.title}>Оплата</h2>
        <p className={styles.value} data-tone={payment.tone}>{payment.label}</p>
        <p className={styles.note}>{payment.note}</p>
      </section>

      {order.invoice && (
        <section className={styles.cell} aria-labelledby="invoice-title">
          <h2 id="invoice-title" className={styles.title}>Счёт № {order.invoice.number}</h2>
          <a
            className={styles.download}
            href={`${import.meta.env.BASE_URL}materials/${order.invoice.filename}`}
            download={`invoice-${order.invoice.number}.pdf`}
          >
            Скачать счёт, PDF
          </a>
          <p className={styles.note}>
            {`На ${formatPositions(order.items.filter(isMatched).length)}.`} Документ учебный, не для реальных платежей.
          </p>
        </section>
      )}
    </div>
  )
}
