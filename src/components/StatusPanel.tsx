import type { RefObject } from 'react'
import type { Order } from '../domain/order'
import { unmatchedIds, type OrderView } from '../domain/status'
import buttons from './buttons.module.css'
import { PayButton } from './PayButton'
import { StagePipeline } from './StagePipeline'
import styles from './StatusPanel.module.css'

interface Props {
  order: Order
  view: OrderView
  notice: string
  headlineRef: RefObject<HTMLHeadingElement | null>
  onAccept: () => void
  onKeepSearching: () => void
  onPaid: () => void
}

export function StatusPanel({
  order,
  view,
  notice,
  headlineRef,
  onAccept,
  onKeepSearching,
  onPaid,
}: Props) {
  const { action } = view
  const isRequired = action.kind === 'decide' || action.kind === 'pay'

  return (
    <section className={styles.panel} aria-labelledby="status-headline">
      <p className={styles.notice} role="status">{notice}</p>

      <div className={styles.lead}>
        <div>
          <h2 id="status-headline" ref={headlineRef} tabIndex={-1} className={styles.headline}>
            {view.headline}
          </h2>
          <p className={styles.explanation}>{view.explanation}</p>
        </div>

        <div className={isRequired ? styles.required : styles.calm}>
          <p className={styles.actionLabel}>{action.label}</p>
          {action.note && <p className={styles.actionNote}>{action.note}</p>}
          {(action.kind === 'decide' || action.kind === 'optional') && (
            <div className={styles.buttons}>
              <button
                type="button"
                className={isRequired ? buttons.primary : buttons.secondary}
                onClick={onAccept}
              >
                Оформить без позиции {unmatchedIds(order)}
              </button>
              {action.kind === 'decide' && (
                <button type="button" className={buttons.secondary} onClick={onKeepSearching}>
                  Искать дальше
                </button>
              )}
            </div>
          )}
          {action.kind === 'pay' && view.invoice && view.total && (
            <div className={styles.buttons}>
              <PayButton
                invoiceNumber={view.invoice.number}
                amount={view.total.amount}
                onPaid={onPaid}
              />
            </div>
          )}
        </div>
      </div>

      <StagePipeline progress={view.progress} isWaitingForBuyer={isRequired} />
    </section>
  )
}
