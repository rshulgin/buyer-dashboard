import { useRef, type KeyboardEvent } from 'react'
import { formatMoney } from '../domain/format'
import type { Order } from '../domain/order'
import buttons from './buttons.module.css'
import styles from './PayButton.module.css'
import { PayerList } from './PayerList'

interface Props {
  invoiceNumber: string
  amount: number
  payer: Order['payer']
  onPaid: () => void
}

/** Настоящей оплаты в прототипе нет: окно только подтверждает её и переводит заявку дальше. */
export function PayButton({ invoiceNumber, amount, payer, onPaid }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null)

  const confirm = () => {
    dialogRef.current?.close()
    onPaid()
  }

  // Окно открывается с фокусом на этой кнопке, и зажатый Enter сразу бы её нажал.
  const ignoreHeldKey = (event: KeyboardEvent) => {
    if (event.repeat) event.preventDefault()
  }

  return (
    <>
      <button
        type="button"
        className={buttons.primary}
        onClick={() => dialogRef.current?.showModal()}
      >
        Оплатить счёт
      </button>

      <dialog ref={dialogRef} className={styles.dialog} aria-labelledby="pay-title">
        <h2 id="pay-title" className={styles.title}>
          Оплата счёта № {invoiceNumber}
        </h2>
        <p className={styles.amount}>{formatMoney(amount)}</p>
        <h3 className={styles.payerTitle}>Плательщик</h3>
        <PayerList payer={payer} className={styles.payer} />
        <p>Это тестовая оплата, деньги не спишутся.</p>
        <button
          type="button"
          className={buttons.primary}
          onClick={confirm}
          onKeyDown={ignoreHeldKey}
        >
          Подтвердить оплату
        </button>
        <button
          type="button"
          className={styles.close}
          aria-label="Закрыть без оплаты"
          onClick={() => dialogRef.current?.close()}
        >
          <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
            <path d="M2 2l12 12M14 2L2 14" stroke="currentColor" strokeWidth="2" />
          </svg>
        </button>
      </dialog>
    </>
  )
}
