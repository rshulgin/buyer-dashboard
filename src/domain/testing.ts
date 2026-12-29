import source from '../data/order.json'
import { parseOrder, type Order, type RawOrder } from './order'
import { applyScenario, type ScenarioId } from './scenarios'

/** Сумма, напечатанная в invoice-demo.pdf. */
export const INVOICE_TOTAL_KOPECKS = 131_786_00

export const scenarioOrder = (id: ScenarioId): Order =>
  applyScenario(parseOrder(source as RawOrder), id)
