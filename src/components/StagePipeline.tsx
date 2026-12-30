import { useState, type CSSProperties } from 'react'
import type { OrderView, StageState } from '../domain/status'
import styles from './StagePipeline.module.css'

const STATE_LABEL: Record<StageState, string> = {
  done: 'Готово',
  current: 'Сейчас',
  upcoming: 'Дальше',
}

interface Props {
  progress: OrderView['progress']
  /** Работа стоит и ждёт покупателя: движение в трубе останавливается. */
  isWaitingForBuyer: boolean
}

export function StagePipeline({ progress, isWaitingForBuyer }: Props) {
  const [isExpanded, setIsExpanded] = useState(false)
  const all = progress.flatMap(({ stages }) => stages)
  const done = all.filter(({ state }) => state === 'done').length
  // Шаги считаем только у обработки: оплата — отдельный процесс со своей подписью.
  const steps = progress[0]?.stages ?? []
  const current = steps.findIndex(({ state }) => state === 'current')
  const filledBefore = usePrevious(done)

  /** Сколько отрезков закрасится раньше этого. Уже закрашенные в очереди не участвуют. */
  const turnOf = (group: number, position: number): number => {
    const before = progress.slice(0, group).reduce((sum, { stages }) => sum + stages.length, 0)
    return Math.max(0, before + position - filledBefore)
  }

  return (
    <div className={styles.progress} data-waiting={isWaitingForBuyer} data-expanded={isExpanded}>
      {/* Кнопка есть только на узком экране: там этапы свёрнуты в одну полосу. */}
      <button
        type="button"
        className={styles.toggle}
        aria-expanded={isExpanded}
        onClick={() => setIsExpanded(!isExpanded)}
      >
        <span className={styles.step}>
          {current === -1 ? 'Обработка завершена' : `Шаг ${current + 1} из ${steps.length}`}
        </span>{' '}
        <span className={styles.stepTitle}>{steps.at(current)?.title}</span>{' '}
        <span className={styles.more}>Все этапы</span>
      </button>
      {progress.map(({ title, stages }, index) => (
        <div key={title} className={styles.group}>
          <p id={`progress-${index}`} className={styles.groupTitle}>
            {title}
          </p>
          <ol className={styles.pipeline} aria-labelledby={`progress-${index}`}>
            {stages.map((stage, position) => (
              <li
                key={position}
                className={styles.stage}
                data-state={stage.state}
                style={{ '--turn': turnOf(index, position) } as CSSProperties}
                aria-current={stage.state === 'current' ? 'step' : undefined}
              >
                <span className={styles.pipe} data-pipe aria-hidden="true" />
                <div className={styles.text}>
                  <p className={styles.state}>{STATE_LABEL[stage.state]}</p>
                  <p className={styles.title}>{stage.title}</p>
                  <p className={styles.hint}>{stage.hint}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      ))}
    </div>
  )
}

/** Значение до последнего изменения; при первом показе равно текущему. */
function usePrevious(value: number): number {
  const [history, setHistory] = useState({ value, previous: value })
  if (history.value === value) return history.previous
  setHistory({ value, previous: history.value })
  return history.value
}
