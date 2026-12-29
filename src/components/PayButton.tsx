import { useRef } from 'react'
import { formatMoney } from '../domain/format'
import buttons from './buttons.module.css'
import styles from './PayButton.module.css'

interface Props {
  invoiceNumber: string
  amount: number
  onPaid: () => void
}

/** Настоящей оплаты в прототипе нет: окно только подтверждает её и переводит заявку дальше. */
export function PayButton({ invoiceNumber, amount, onPaid }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null)

  const confirm = () => {
    dialogRef.current?.close()
    onPaid()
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

      {/* <dialog> сам удерживает фокус, закрывается по Esc и возвращает фокус на кнопку. */}
      <dialog ref={dialogRef} className={styles.dialog} aria-labelledby="pay-title">
        <h2 id="pay-title" className={styles.title}>
          Оплата счёта № {invoiceNumber}
        </h2>
        <p className={styles.amount}>{formatMoney(amount)}</p>
        <p>Это тестовая оплата, деньги не спишутся.</p>
        <button type="button" className={buttons.primary} onClick={confirm}>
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
