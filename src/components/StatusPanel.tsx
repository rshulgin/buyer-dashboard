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

        <div className={action.kind === 'none' ? styles.calm : styles.required}>
          <p className={styles.actionLabel}>{action.label}</p>
          {action.kind === 'decide' && (
            <div className={styles.buttons}>
              <button type="button" className={styles.primary} onClick={onAccept}>
                Оформить без позиции {unmatchedIds(order)}
              </button>
              <button type="button" className={styles.secondary} onClick={onKeepSearching}>
                Искать дальше
              </button>
            </div>
          )}
        </div>
      </div>

      <StagePipeline stages={view.stages} />
    </section>
  )
}
