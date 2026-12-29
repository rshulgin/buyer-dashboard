import {
  formatEta,
  formatMoney,
  formatPositions,
  formatPositionsAccusative,
} from '../domain/format'
import { isMatched, type Order } from '../domain/order'
import type { OrderView } from '../domain/status'
import styles from './Summary.module.css'

export function Summary({ order, view }: { order: Order; view: OrderView }) {
  const { total, payment, invoice, shipping } = view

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
        {invoice && (
          <>
            <a
              className={styles.download}
              href={`${import.meta.env.BASE_URL}materials/${invoice.filename}`}
              download={`invoice-${invoice.number}.pdf`}
            >
              Скачать счёт, PDF
            </a>
            <p className={styles.note}>
              Счёт № {invoice.number} на{' '}
              {formatPositionsAccusative(order.items.filter(isMatched).length)}.
              Документ тестовый, не для реальных платежей.
            </p>
          </>
        )}
      </section>

      {shipping && (
        <section className={styles.cell} aria-labelledby="shipping-title">
          <h2 id="shipping-title" className={styles.title}>Отгрузка</h2>
          <p className={styles.value}>{shipping.label}</p>
          <ul className={styles.terms}>
            {shipping.terms.map(({ eta, count }) => (
              <li key={eta}>
                <strong>{formatPositions(count)}</strong>: {formatEta(eta)}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}
