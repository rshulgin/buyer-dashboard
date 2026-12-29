import type { RefObject } from 'react'
import { formatEta, formatPositions } from '../domain/format'
import { groupByEta, type Order } from '../domain/order'
import { unmatchedIds, type OrderView } from '../domain/status'
import { StagePipeline } from './StagePipeline'
import styles from './StatusPanel.module.css'

interface Props {
  order: Order
  view: OrderView
  notice: string
  headlineRef: RefObject<HTMLHeadingElement | null>
  onAccept: () => void
  onKeepSearching: () => void
}

export function StatusPanel({ order, view, notice, headlineRef, onAccept, onKeepSearching }: Props) {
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
          {order.payment === 'paid' && (
            <ul className={styles.etas}>
              {groupByEta(order.items).map(({ eta, count }) => (
                <li key={eta}>
                  <strong>{formatPositions(count)}</strong>: {formatEta(eta)}
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className={isRequired ? styles.required : styles.calm}>
          <p className={styles.actionLabel}>{action.label}</p>
          {action.note && <p className={styles.actionNote}>{action.note}</p>}
          {(action.kind === 'decide' || action.kind === 'optional') && (
            <div className={styles.buttons}>
              <button
                type="button"
                className={isRequired ? styles.primary : styles.secondary}
                onClick={onAccept}
              >
                Оформить без позиции {unmatchedIds(order)}
              </button>
              {action.kind === 'decide' && (
                <button type="button" className={styles.secondary} onClick={onKeepSearching}>
                  Искать дальше
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      <StagePipeline stages={view.stages} isWaitingForBuyer={isRequired} />
    </section>
  )
}
