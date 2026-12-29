import type { Order, OrderItem, UnmatchedItem } from './order'

/** Состояния для демонстрации. id попадает в адрес страницы: ?state=paid */
export const SCENARIOS = [
  { id: 'received', label: 'Заявка получена' },
  { id: 'matching', label: 'Идёт подбор' },
  { id: 'decision', label: 'Товар не найден' },
  { id: 'confirmed', label: 'Ждём оплату' },
  { id: 'paid', label: 'Оплачено' },
] as const

export type ScenarioId = (typeof SCENARIOS)[number]['id']

/**
 * Позиции и суммы ровно как в исходных данных. Счёт там уже есть,
 * но покупателю мы показываем его только после подтверждения заказа.
 */
export const DEFAULT_SCENARIO: ScenarioId = 'matching'

export const parseScenarioId = (value: string | null): ScenarioId =>
  SCENARIOS.find(({ id }) => id === value)?.id ?? DEFAULT_SCENARIO

/**
 * Получает состояние из исходной заявки. Цены нигде не придумываются:
 * меняются только этап и оплата, а до начала подбора убираем ещё и предложения.
 */
export function applyScenario(order: Order, id: ScenarioId): Order {
  switch (id) {
    case 'received':
      return {
        ...order,
        processing: 'received',
        payment: 'unpaid',
        items: order.items.map(withoutOffer),
      }
    case 'matching':
      return order
    case 'decision':
      return { ...order, processing: 'decision', payment: 'unpaid' }
    case 'confirmed':
      return { ...order, processing: 'confirmed', payment: 'unpaid' }
    case 'paid':
      return { ...order, processing: 'confirmed', payment: 'paid' }
  }
}

const withoutOffer = ({ id, requestedName, quantity, unit }: OrderItem): UnmatchedItem => ({
  id,
  requestedName,
  quantity,
  unit,
  kind: 'unmatched',
})
