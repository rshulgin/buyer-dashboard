import source from '../data/order.json'
import { parseOrder, type Order, type RawOrder } from './order'
import { applyScenario, type ScenarioId } from './scenarios'

/** Сумма, напечатанная в invoice-demo.pdf. */
export const INVOICE_TOTAL_KOPECKS = 131_786_00

export const scenarioOrder = (id: ScenarioId): Order =>
  applyScenario(parseOrder(source), id)

/** Та же заявка, где не подобраны последние count позиций. Цена позиции 10 есть только в тестах. */
export function orderWithUnmatched(count: number, id: ScenarioId): Order {
  const items: RawOrder['items'] = source.items.map((item, index) => {
    if (index >= source.items.length - count) return { ...item, status: 'pending' }
    if (item.status === 'matched') return item
    return {
      ...item,
      supplierName: 'Тройник из теста',
      supplierSku: 'TEST-010',
      unitPriceKopecks: 100,
      lineTotalKopecks: 100 * item.quantity,
      shippingEta: '2-3 рабочих дня после оплаты',
      status: 'matched',
    }
  })
  const matched = items.filter(({ status }) => status === 'matched')
  const raw: RawOrder = {
    ...source,
    items,
    processedCount: matched.length,
    totalKopecks: matched.reduce((sum, item) => sum + (item.lineTotalKopecks ?? 0), 0),
  }
  return applyScenario(parseOrder(raw), id)
}
