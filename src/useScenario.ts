import { useEffect, useState } from 'react'
import { parseScenarioId, type ScenarioId } from './domain/scenarios'

const PARAM = 'state'

export const scenarioHref = (id: ScenarioId): string => `?${PARAM}=${id}`

const readScenario = (): ScenarioId =>
  parseScenarioId(new URLSearchParams(window.location.search).get(PARAM))

/** Состояние живёт в адресе: на него можно дать ссылку, а «Назад» возвращает предыдущее. */
export function useScenario() {
  // notice — сообщение о последнем действии покупателя.
  const [state, setState] = useState(() => ({ scenario: readScenario(), notice: '' }))

  useEffect(() => {
    // «Назад» и «Вперёд»: сообщение относилось к прежнему шагу, поэтому убираем его.
    const onNavigate = () => setState({ scenario: readScenario(), notice: '' })
    window.addEventListener('popstate', onNavigate)
    return () => window.removeEventListener('popstate', onNavigate)
  }, [])

  const setScenario = (scenario: ScenarioId, notice = '') => {
    if (scenario === readScenario()) return
    window.history.pushState(null, '', scenarioHref(scenario))
    setState({ scenario, notice })
  }

  return { ...state, setScenario }
}
