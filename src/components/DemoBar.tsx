import type { MouseEvent } from 'react'
import { SCENARIOS, type ScenarioId } from '../domain/scenarios'
import { scenarioHref } from '../useScenario'
import styles from './DemoBar.module.css'

interface Props {
  current: ScenarioId
  onSelect: (id: ScenarioId) => void
}

export function DemoBar({ current, onSelect }: Props) {
  const select = (event: MouseEvent, id: ScenarioId) => {
    // Ctrl/Cmd+клик оставляем браузеру: ссылка откроется в новой вкладке.
    if (event.metaKey || event.ctrlKey || event.shiftKey) return
    event.preventDefault()
    onSelect(id)
  }

  return (
    <nav className={styles.bar} aria-label="Демо-режим: состояния заявки">
      <div className={styles.inner}>
        <p className={styles.caption}>Демо-режим: выберите состояние заявки</p>
        <ol className={styles.list}>
          {SCENARIOS.map(({ id, label }, index) => (
            <li key={id}>
              <a
                className={styles.link}
                href={scenarioHref(id)}
                aria-current={id === current ? 'true' : undefined}
                onClick={(event) => select(event, id)}
              >
                <span className={styles.number}>{index + 1}</span>
                <span className={styles.label}>{label}</span>
              </a>
            </li>
          ))}
        </ol>
      </div>
    </nav>
  )
}
