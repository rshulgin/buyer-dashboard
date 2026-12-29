import { useRef, useState, type KeyboardEvent } from 'react'
import { formatMoney } from '../domain/format'
import type { Order } from '../domain/order'
import buttons from './buttons.module.css'
import { InvoiceLink } from './InvoiceLink'
import styles from './PayButton.module.css'
import { PayerList } from './PayerList'

/** Дольше обычной паузы между нажатиями в двойном клике. */
const CONFIRM_DELAY_MS = 500

interface Props {
  invoice: Order['invoice']
  amount: number
  payer: Order['payer']
  onPaid: () => void
}

/** Настоящей оплаты в прототипе нет: окно только подтверждает её и переводит заявку дальше. */
export function PayButton({ invoice, amount, payer, onPaid }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const titleRef = useRef<HTMLHeadingElement>(null)
  const timerRef = useRef<number>(undefined)
  const [canConfirm, setCanConfirm] = useState(false)

  const open = () => {
    dialogRef.current?.showModal()
    // С фокусом на кнопке внизу низкий экран прокрутил бы окно мимо номера счёта и суммы.
    titleRef.current?.focus()
    // Кнопка подтверждения может оказаться под пальцем: второе касание не должно её нажать.
    setCanConfirm(false)
    window.clearTimeout(timerRef.current)
    timerRef.current = window.setTimeout(() => setCanConfirm(true), CONFIRM_DELAY_MS)
  }

  const confirm = () => {
    dialogRef.current?.close()
    onPaid()
  }

  // После закрытия окна фокус возвращается на кнопку, и зажатый Enter открыл бы его снова.
  const ignoreHeldKey = (event: KeyboardEvent) => {
    if (event.repeat) event.preventDefault()
  }

  return (
    <>
      <button
        type="button"
        className={buttons.primary}
        onClick={open}
        onKeyDown={ignoreHeldKey}
      >
        Оплатить счёт
      </button>

      <dialog ref={dialogRef} className={styles.dialog} aria-labelledby="pay-title pay-number">
        <h2 id="pay-title" ref={titleRef} tabIndex={-1} className={styles.title}>
          Оплата счёта
        </h2>
        <div className={styles.invoice}>
          <p id="pay-number" className={styles.number}>№ {invoice.number}</p>
          <InvoiceLink
            invoice={invoice}
            className={styles.download}
            label={`Скачать в PDF счёт № ${invoice.number}`}
          >
            Скачать в PDF
          </InvoiceLink>
        </div>
        <p className={styles.amount}>{formatMoney(amount)}</p>
        <h3 className={styles.payerTitle}>Плательщик</h3>
        <PayerList payer={payer} className={styles.payer} />
        <p>Это тестовая оплата, деньги не спишутся.</p>
        <button
          type="button"
          className={buttons.primary}
          onClick={confirm}
          disabled={!canConfirm}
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
