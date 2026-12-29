import { useEffect, useRef } from 'react'
import styles from './App.module.css'
import { DemoBar } from './components/DemoBar'
import { ItemsTable } from './components/ItemsTable'
import { PayerDetails } from './components/PayerDetails'
import { StatusPanel } from './components/StatusPanel'
import { Summary } from './components/Summary'
import source from './data/order.json'
import { parseOrder } from './domain/order'
import { applyScenario, type ScenarioId } from './domain/scenarios'
import { describeOrder } from './domain/status'
import { useScenario } from './useScenario'

const baseOrder = parseOrder(source)

export function App() {
  const { scenario, notice, setScenario } = useScenario()
  const headlineRef = useRef<HTMLHeadingElement>(null)

  const order = applyScenario(baseOrder, scenario)
  const view = describeOrder(order)

  useEffect(() => {
    document.title = `${view.headline} · Заявка № ${order.number}`
  }, [view.headline, order.number])

  /** Кнопки решения после нажатия исчезают, поэтому переводим фокус на новый статус. */
  const decide = (id: ScenarioId, message: string) => {
    setScenario(id, message)
    headlineRef.current?.focus()
  }

  return (
    <>
      <DemoBar current={scenario} onSelect={(id) => setScenario(id)} />
      <main className={styles.page}>
        <header className={styles.header}>
          <h1 className={styles.title}>Заявка № {order.number}</h1>
          <p className={styles.payer}>{order.payer.name}</p>
        </header>

        <StatusPanel
          view={view}
          notice={notice}
          headlineRef={headlineRef}
          onAccept={() => decide('confirmed', view.notices.accepted)}
          onKeepSearching={() => decide('matching', view.notices.searching)}
          onPaid={() => decide('paid', view.notices.paid)}
        />
        <Summary order={order} view={view} />
        <ItemsTable order={order} total={view.total} />
        <PayerDetails payer={order.payer} />

        <footer className={styles.footer}>
          Тестовый прототип. Все реквизиты и документы вымышлены.
        </footer>
      </main>
    </>
  )
}
