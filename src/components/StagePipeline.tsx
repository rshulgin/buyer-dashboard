import type { OrderView, StageState } from '../domain/status'
import styles from './StagePipeline.module.css'

const STATE_LABEL: Record<StageState, string> = {
  done: 'Готово',
  current: 'Сейчас',
  upcoming: 'Дальше',
}

export function StagePipeline({ stages }: { stages: OrderView['stages'] }) {
  return (
    <ol className={styles.pipeline} aria-label="Этапы обработки заявки">
      {stages.map(({ title, hint, state }) => (
        <li
          key={title}
          className={styles.stage}
          data-state={state}
          aria-current={state === 'current' ? 'step' : undefined}
        >
          <span className={styles.pipe} aria-hidden="true" />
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
