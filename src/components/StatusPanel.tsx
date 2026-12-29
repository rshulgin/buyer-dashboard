import type { RefObject } from 'react'
import type { OrderView } from '../domain/status'
import buttons from './buttons.module.css'
import { PayButton } from './PayButton'
import { StagePipeline } from './StagePipeline'
import styles from './StatusPanel.module.css'

interface Props {
  view: OrderView
  notice: string
  headlineRef: RefObject<HTMLHeadingElement | null>
  onAccept: () => void
  onKeepSearching: () => void
  onPaid: () => void
}

export function StatusPanel({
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
          {action.kind === 'optional' && <p className={styles.actionNote}>{action.note}</p>}
          {(action.kind === 'optional' || action.kind === 'decide') && (
            <div className={styles.buttons}>
              {action.accept && (
                <button
                  type="button"
                  className={isRequired ? buttons.primary : buttons.secondary}
                  onClick={onAccept}
                >
                  {action.accept}
                </button>
              )}
              {action.kind === 'decide' && action.keepSearching && (
                <button type="button" className={buttons.secondary} onClick={onKeepSearching}>
                  {action.keepSearching}
                </button>
              )}
            </div>
          )}
          {action.kind === 'pay' && (
            <div className={styles.buttons}>
              <PayButton
                invoiceNumber={action.invoiceNumber}
                amount={action.amount}
                payer={action.payer}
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
