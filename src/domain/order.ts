/** Формат order.json: так данные приходят из учётной системы. */
export interface RawOrder {
  number: string
  paymentStatus: string
  processedCount: number
  totalCount: number
  currency: string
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

/** Позиция без предложения. Что с ней сейчас происходит, определяет этап заявки. */
export interface UnmatchedItem extends RequestedItem {
  kind: 'unmatched'
}

export type OrderItem = MatchedItem | UnmatchedItem

/** Обработка и оплата записаны отдельно, но оплатить можно только подтверждённый заказ. */
type OrderState =
  | { processing: 'received' | 'matching' | 'decision'; payment: 'unpaid' }
  | { processing: 'confirmed'; payment: 'unpaid' | 'paid' }

export type ProcessingStage = OrderState['processing']

export type Order = OrderState & {
  number: string
  payer: RawOrder['payer']
  items: OrderItem[]
  invoice: RawOrder['invoice']
}

/** Проверяет исходные данные и приводит их к типам, где «нет цены» нельзя спутать с нулём. */
export function parseOrder(raw: RawOrder): Order {
  const items = raw.items.map(parseItem)
  if (raw.currency !== 'RUB') throw new Error(`Неизвестная валюта «${raw.currency}»`)
  if (raw.totalCount !== items.length || raw.processedCount !== items.filter(isMatched).length) {
    throw new Error('Счётчики заявки не совпадают с её позициями')
  }
  if (pricedTotal(items) !== raw.totalKopecks) {
    throw new Error('Итог заявки не равен сумме позиций')
  }
  // В тестовом файле нет поля этапа: он описывает заявку в подборе, а её ещё нельзя оплатить.
  if (raw.paymentStatus !== 'unpaid') {
    throw new Error(`Статус оплаты «${raw.paymentStatus}» невозможен, пока идёт подбор`)
  }
  return {
    number: raw.number,
    payer: raw.payer,
    items,
    invoice: raw.invoice,
    processing: 'matching',
    payment: 'unpaid',
  }
}

function parseItem(raw: RawItem): OrderItem {
  const requested: RequestedItem = {
    id: raw.id,
    requestedName: raw.clientName,
    quantity: raw.quantity,
    unit: raw.unit,
  }
  if (raw.status === 'pending') return { ...requested, kind: 'unmatched' }
  if (raw.status !== 'matched') {
    throw new Error(`Позиция ${raw.id}: неизвестный статус «${raw.status}»`)
  }

  const { supplierName, supplierSku, unitPriceKopecks, lineTotalKopecks } = raw
  if (!supplierName || !supplierSku || !unitPriceKopecks || !lineTotalKopecks) {
    throw new Error(`Позиция ${raw.id}: подобрана, но нет товара поставщика или цены`)
  }
  if (roundKopecks(unitPriceKopecks * raw.quantity) !== lineTotalKopecks) {
    throw new Error(`Позиция ${raw.id}: сумма не равна цене, умноженной на количество`)
  }
  return {
    ...requested,
    kind: 'matched',
    supplierName,
    supplierSku,
    unitPrice: unitPriceKopecks,
    lineTotal: lineTotalKopecks,
    eta: raw.shippingEta || null,
  }
}

/**
 * Количество бывает дробным, а 0.35 * 350 в JavaScript даёт 122.49999999999999.
 * Сначала убираем эту погрешность, затем округляем до копейки.
 */
const roundKopecks = (value: number): number => Math.round(Number(value.toFixed(6)))

export const isMatched = (item: OrderItem): item is MatchedItem => item.kind === 'matched'

export const pricedTotal = (items: OrderItem[]): number =>
  items.filter(isMatched).reduce((sum, item) => sum + item.lineTotal, 0)

/** Самый долгий срок в рабочих днях; null, если он известен не для всех подобранных товаров. */
export function longestEtaDays(items: OrderItem[]): number | null {
  const days = items.filter(isMatched).map(({ eta }) => Number(eta?.match(/(\d+) рабоч/)?.[1]))
  return days.length === 0 || days.some(Number.isNaN) ? null : Math.max(...days)
}

export function groupByEta(items: OrderItem[]): { eta: string | null; count: number }[] {
  const counts = new Map<string | null, number>()
  for (const { eta } of items.filter(isMatched)) counts.set(eta, (counts.get(eta) ?? 0) + 1)
  return Array.from(counts, ([eta, count]) => ({ eta, count }))
}
