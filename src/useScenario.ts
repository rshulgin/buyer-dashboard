import { useCallback, useSyncExternalStore } from 'react'
import { parseScenarioId, type ScenarioId } from './domain/scenarios'

const PARAM = 'state'

export const scenarioHref = (id: ScenarioId): string => `?${PARAM}=${id}`

const readScenario = (): ScenarioId =>
  parseScenarioId(new URLSearchParams(window.location.search).get(PARAM))

const subscribe = (onChange: () => void) => {
  window.addEventListener('popstate', onChange)
  return () => window.removeEventListener('popstate', onChange)
}

/** Состояние живёт в адресе: на него можно дать ссылку, а «Назад» возвращает предыдущее. */
export function useScenario(): [ScenarioId, (id: ScenarioId) => void] {
  const scenario = useSyncExternalStore(subscribe, readScenario)
  const setScenario = useCallback((id: ScenarioId) => {
    window.history.pushState(null, '', scenarioHref(id))
    // pushState сам не сообщает об изменении адреса.
    window.dispatchEvent(new PopStateEvent('popstate'))
  }, [])
  return [scenario, setScenario]
}
