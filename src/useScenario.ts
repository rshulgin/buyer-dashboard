import { useSyncExternalStore } from 'react'
import { parseScenarioId, type ScenarioId } from './domain/scenarios'

const PARAM = 'state'

export const scenarioHref = (id: ScenarioId): string => `?${PARAM}=${id}`

const readScenario = (): ScenarioId =>
  parseScenarioId(new URLSearchParams(window.location.search).get(PARAM))

const subscribe = (onChange: () => void) => {
  window.addEventListener('popstate', onChange)
  return () => window.removeEventListener('popstate', onChange)
}

/** Сообщение хранится в самой записи истории, поэтому после «Назад» оно исчезает. */
interface HistoryState {
  notice: string
}

const readNotice = (): string =>
  (window.history.state as Partial<HistoryState> | null)?.notice ?? ''

function setScenario(id: ScenarioId, notice = ''): void {
  if (id === readScenario()) return
  const state: HistoryState = { notice }
  window.history.pushState(state, '', scenarioHref(id))
  // pushState сам не сообщает об изменении адреса.
  window.dispatchEvent(new PopStateEvent('popstate'))
}

/** Состояние живёт в адресе: на него можно дать ссылку, а «Назад» возвращает предыдущее. */
export function useScenario() {
  const scenario = useSyncExternalStore(subscribe, readScenario)
  const notice = useSyncExternalStore(subscribe, readNotice)
  return { scenario, notice, setScenario }
}
