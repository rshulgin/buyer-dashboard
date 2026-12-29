/** Формат order.json: так данные приходят из учётной системы. */
export interface RawOrder {
  number: string
  paymentStatus: string
  totalKopecks: number
  payer: { name: string; inn: string; kpp: string; address: string; email: string }
  invoice: { number: string; filename: string }
  items: RawItem[]
}

interface RawItem {
  id: number
  clientName: string
  supplierName: string | null
  supplierSku: string | null
  quantity: number
  unit: string
  unitPriceKopecks: number | null
  lineTotalKopecks: number | null
  shippingEta: string | null
  status: string
}

interface RequestedItem {
  id: number
  requestedName: string
  quantity: number
  unit: string
}

/** Товар поставщика подобран. Только у такой позиции есть цена и сумма. */
export interface MatchedItem extends RequestedItem {
  kind: 'matched'
  supplierName: string
  supplierSku: string
  unitPrice: number
  lineTotal: number
  /** null, если срок отгрузки неизвестен. */
  eta: string | null
}

/**
 * Позиция без предложения:
 * searching: ещё подбираем; unavailable: не нашли, решает покупатель;
 * excluded: заказ оформлен без неё.
 */
export interface UnmatchedItem extends RequestedItem {
  kind: 'searching' | 'unavailable' | 'excluded'
}

export type OrderItem = MatchedItem | UnmatchedItem

export type ProcessingStage = 'received' | 'matching' | 'decision' | 'confirmed'
export type PaymentStatus = 'unpaid' | 'paid'

export interface Order {
  number: string
  payer: RawOrder['payer']
  items: OrderItem[]
  invoice: RawOrder['invoice']
  /** Обработка и оплата независимы, поэтому это два отдельных поля. */
  processing: ProcessingStage
  payment: PaymentStatus
}

/** Проверяет исходные данные и приводит их к типам, где «нет цены» нельзя спутать с нулём. */
export function parseOrder(raw: RawOrder): Order {
  const items = raw.items.map(parseItem)
  if (pricedTotal(items) !== raw.totalKopecks) {
    throw new Error('Итог заявки не равен сумме позиций')
  }
  return {
    number: raw.number,
    payer: raw.payer,
    items,
    invoice: raw.invoice,
    // В тестовом файле нет поля этапа: он описывает заявку в процессе подбора.
    processing: 'matching',
    payment: raw.paymentStatus === 'paid' ? 'paid' : 'unpaid',
  }
}

function parseItem(raw: RawItem): OrderItem {
  const requested: RequestedItem = {
    id: raw.id,
    requestedName: raw.clientName,
    quantity: raw.quantity,
    unit: raw.unit,
  }
  if (raw.status === 'pending') return { ...requested, kind: 'searching' }
  if (raw.status !== 'matched') {
    throw new Error(`Позиция ${raw.id}: неизвестный статус «${raw.status}»`)
  }

  const { supplierName, supplierSku, unitPriceKopecks, lineTotalKopecks } = raw
  if (!supplierName || !supplierSku || !unitPriceKopecks || !lineTotalKopecks) {
    throw new Error(`Позиция ${raw.id}: подобрана, но нет товара поставщика или цены`)
  }
  if (unitPriceKopecks * raw.quantity !== lineTotalKopecks) {
    throw new Error(`Позиция ${raw.id}: сумма не равна цене, умноженной на количество`)
  }
  return {
    ...requested,
    kind: 'matched',
    supplierName,
    supplierSku,
    unitPrice: unitPriceKopecks,
    lineTotal: lineTotalKopecks,
    eta: raw.shippingEta,
  }
}

export const isMatched = (item: OrderItem): item is MatchedItem => item.kind === 'matched'

export const pricedTotal = (items: OrderItem[]): number =>
  items.filter(isMatched).reduce((sum, item) => sum + item.lineTotal, 0)

/** Самый долгий срок в рабочих днях; null, если он известен не для всех подобранных товаров. */
export function longestEtaDays(items: OrderItem[]): number | null {
  const days = items.filter(isMatched).map(({ eta }) => Number(eta?.match(/(\d+) рабоч/)?.[1]))
  return days.length === 0 || days.some(Number.isNaN) ? null : Math.max(...days)
}

export function groupByEta(items: OrderItem[]): { eta: string; count: number }[] {
  const counts = new Map<string, number>()
  for (const item of items) {
    if (isMatched(item) && item.eta) counts.set(item.eta, (counts.get(item.eta) ?? 0) + 1)
  }
  return Array.from(counts, ([eta, count]) => ({ eta, count }))
}
