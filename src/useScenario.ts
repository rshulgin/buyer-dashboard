import { useSyncExternalStore } from 'react'
import { parseScenarioId, type ScenarioId } from './domain/scenarios'

const PARAM = 'state'

export const scenarioHref = (id: ScenarioId): string => `?${PARAM}=${id}`

const readScenario = (): ScenarioId =>
  parseScenarioId(new URLSearchParams(window.location.search).get(PARAM))

/** Сообщение о последнем действии покупателя. */
let lastNotice = ''
const readNotice = (): string => lastNotice

const listeners = new Set<() => void>()

const subscribe = (onChange: () => void) => {
  // «Назад» и «Вперёд»: сообщение относилось к прежнему шагу, поэтому убираем его.
  const onNavigate = () => {
    lastNotice = ''
    onChange()
  }
  listeners.add(onChange)
  window.addEventListener('popstate', onNavigate)
  return () => {
    listeners.delete(onChange)
    window.removeEventListener('popstate', onNavigate)
  }
}

function setScenario(id: ScenarioId, message = ''): void {
  if (id === readScenario()) return
  window.history.pushState(null, '', scenarioHref(id))
  lastNotice = message
  listeners.forEach((onChange) => onChange())
}

/** Состояние живёт в адресе: на него можно дать ссылку, а «Назад» возвращает предыдущее. */
export function useScenario() {
  const scenario = useSyncExternalStore(subscribe, readScenario)
  const notice = useSyncExternalStore(subscribe, readNotice)
  return { scenario, notice, setScenario }
}
