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

/** Соответствует исходным учебным данным без изменений. */
export const DEFAULT_SCENARIO: ScenarioId = 'matching'

export const parseScenarioId = (value: string | null): ScenarioId =>
  SCENARIOS.find(({ id }) => id === value)?.id ?? DEFAULT_SCENARIO

/**
 * Получает состояние из исходной заявки. Цены нигде не придумываются:
 * меняются только этап, оплата и судьба неподобранной позиции.
 */
export function applyScenario(order: Order, id: ScenarioId): Order {
  switch (id) {
    case 'received':
      return {
        ...order,
        processing: 'received',
        invoice: null,
        items: order.items.map((item) => withoutOffer(item, 'searching')),
      }
    case 'matching':
      return order
    case 'decision':
      return { ...order, processing: 'decision', items: resolveUnmatched(order.items, 'unavailable') }
    case 'confirmed':
      return { ...order, processing: 'confirmed', items: resolveUnmatched(order.items, 'excluded') }
    case 'paid':
      return { ...applyScenario(order, 'confirmed'), payment: 'paid' }
  }
}

const resolveUnmatched = (items: OrderItem[], kind: UnmatchedItem['kind']): OrderItem[] =>
  items.map((item) => (item.kind === 'matched' ? item : withoutOffer(item, kind)))

const withoutOffer = (
  { id, requestedName, quantity, unit }: OrderItem,
  kind: UnmatchedItem['kind'],
): UnmatchedItem => ({ id, requestedName, quantity, unit, kind })
