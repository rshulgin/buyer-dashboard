import type { OrderView, StageState } from '../domain/status'
import styles from './StagePipeline.module.css'

const STATE_LABEL: Record<StageState, string> = {
  done: 'Готово',
  current: 'Сейчас',
  upcoming: 'Дальше',
}

interface Props {
  stages: OrderView['stages']
  /** Работа стоит и ждёт покупателя: движение в трубе останавливается. */
  isWaitingForBuyer: boolean
}

export function StagePipeline({ stages, isWaitingForBuyer }: Props) {
  return (
    <ol
      className={styles.pipeline}
      data-waiting={isWaitingForBuyer}
      aria-label="Этапы обработки заявки"
    >
      {stages.map(({ title, hint, state }) => (
        <li
          key={title}
          className={styles.stage}
          data-state={state}
          aria-current={state === 'current' ? 'step' : undefined}
        >
          <span className={styles.pipe} data-pipe aria-hidden="true" />
          <div className={styles.text}>
            <p className={styles.state}>{STATE_LABEL[state]}</p>
            <p className={styles.title}>{title}</p>
            <p className={styles.hint}>{hint}</p>
          </div>
        </li>
      ))}
    </ol>
  )
}
