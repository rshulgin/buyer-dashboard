import { formatDate, formatMoney, formatPositions } from './format'
import { groupByEta, isMatched, longestEtaDays, pricedTotal, type Order, type ProcessingStage } from './order'
import { addWorkingDays } from './workdays'

export type StageState = 'done' | 'current' | 'upcoming'

export interface Stage {
  title: string
  hint: string
  state: StageState
}

export interface OrderView {
  headline: string
  explanation: string
  /** Что нужно сделать покупателю прямо сейчас. */
  action: {
    /** optional: делать ничего не нужно, но можно оформить заказ, не дожидаясь подбора. */
    kind: 'none' | 'optional' | 'decide' | 'pay'
    label: string
    note?: string
  }
  /** Две отдельные шкалы: обработка заявки и оплата. */
  progress: { title: string; stages: Stage[] }[]
  payment: { label: string; note: string; tone: 'idle' | 'due' | 'paid' }
  /** null, пока не оценена ни одна позиция. */
  total: { amount: number; caption: string; note: string; isFinal: boolean } | null
  /** null, пока счёт не выставлен. Счёт выставляем на подтверждённый состав заказа. */
  invoice: Order['invoice'] | null
  /** null, пока сроки неизвестны. */
  shipping: { label: string; terms: { eta: string; count: number }[] } | null
}

const STAGES: { id: ProcessingStage; title: string; hint: string }[] = [
  { id: 'received', title: 'Заявка получена', hint: 'Список товаров у нас' },
  { id: 'matching', title: 'Подбор товаров', hint: 'Ищем товары и цены у поставщиков' },
  { id: 'decision', title: 'Согласование', hint: 'Вы проверяете состав и цены' },
  { id: 'confirmed', title: 'Заказ подтверждён', hint: 'Состав и сумма зафиксированы' },
]

/** Переводит состояние заявки на язык покупателя. Все тексты о статусе собраны здесь. */
export function describeOrder(order: Order, today = new Date()): OrderView {
  return {
    ...describeProgress(order, today),
    progress: [
      { title: 'Обработка заявки', stages: describeProcessing(order.processing) },
      { title: 'Оплата', stages: [describePaymentStage(order)] },
    ],
    payment: describePayment(order),
    total: describeTotal(order),
    invoice: order.processing === 'confirmed' ? order.invoice : null,
    shipping: describeShipping(order),
  }
}

function describeProcessing(processing: ProcessingStage): Stage[] {
  const current = STAGES.findIndex(({ id }) => id === processing)
  return STAGES.map(({ id, title, hint }, index) => ({
    title,
    hint,
    // Последний этап — результат, а не работа: когда он наступил, он уже пройден.
    state: index < current || (index === current && id === 'confirmed')
      ? 'done'
      : index === current ? 'current' : 'upcoming',
  }))
}

function describePaymentStage(order: Order): Stage {
  if (order.payment === 'paid') return { title: 'Счёт оплачен', hint: 'Оплата получена', state: 'done' }
  return {
    title: 'Оплата счёта',
    ...(order.processing === 'confirmed'
      ? { hint: 'Счёт выставлен', state: 'current' }
      : { hint: 'После подтверждения заказа', state: 'upcoming' }),
  }
}

/** Даты оплаты в данных нет, поэтому днём оплаты в демо считается сегодня. */
function describeShippingDate(order: Order, today: Date): string {
  const days = longestEtaDays(order.items)
  return days === null
    ? 'Срок отгрузки указан у каждой позиции.'
    : `Отгрузка всех товаров ожидается до ${formatDate(addWorkingDays(today, days))}.`
}

function describeShipping(order: Order): OrderView['shipping'] {
  const terms = groupByEta(order.items)
  if (terms.length === 0) return null
  return { label: order.payment === 'paid' ? 'Готовим к отгрузке' : 'Ждёт оплаты', terms }
}

function describeProgress(
  order: Order,
  today: Date,
): Pick<OrderView, 'headline' | 'explanation' | 'action'> {
  const all = order.items.length
  const matched = order.items.filter(isMatched).length
  const nothing = (label: string) => ({ kind: 'none', label }) as const

  switch (order.processing) {
    case 'received':
      return {
        headline: 'Заявка получена, скоро начнём подбор',
        explanation: `В заявке ${formatPositions(all)}. Подберём товары у поставщиков, и здесь появятся цены и сроки отгрузки.`,
        action: nothing('От вас пока ничего не требуется'),
      }
    case 'matching':
      return {
        headline: `Подбираем товары: готово ${matched} из\u00A0${all}`,
        explanation: `Осталось подобрать: ${unmatchedNames(order)}. Когда закончим, попросим вас проверить состав и цены.`,
        action: {
          kind: 'optional',
          label: 'От вас пока ничего не требуется',
          note: `Не хотите ждать? Оформите подобранное: ${formatPositions(matched)}. Сразу выставим счёт.`,
        },
      }
    case 'decision':
      return {
        headline: `Не нашли ${all - matched} товар из\u00A0${all}`,
        explanation: `У поставщиков нет позиции ${unmatchedIds(order)}: ${unmatchedNames(order)}. Можно оформить заказ без неё или поискать ещё.`,
        action: { kind: 'decide', label: `Что делаем с позицией ${unmatchedIds(order)}?` },
      }
    case 'confirmed':
      return order.payment === 'paid'
        ? {
            headline: 'Заказ оплачен, готовим к отгрузке',
            explanation: describeShippingDate(order, today),
            action: nothing('От вас больше ничего не требуется'),
          }
        : {
            headline: 'Заказ подтверждён, ждём оплату',
            explanation: 'Состав и сумма больше не изменятся. Срок отгрузки считается от дня оплаты.',
            action: {
              kind: 'pay',
              label: `Оплатите счёт на ${formatMoney(pricedTotal(order.items))}`,
            },
          }
  }
}

function describePayment(order: Order): OrderView['payment'] {
  if (order.payment === 'paid') {
    return { label: 'Оплачено', note: 'Оплата получена полностью.', tone: 'paid' }
  }
  if (order.processing === 'confirmed') {
    return { label: 'Ждём оплату', note: 'Счёт окончательный, его можно оплачивать.', tone: 'due' }
  }
  return {
    label: 'Счёт ещё не выставлен',
    note: 'Выставим его, когда вы подтвердите состав заказа. Платить пока не нужно.',
    tone: 'idle',
  }
}

function describeTotal(order: Order): OrderView['total'] {
  const matched = order.items.filter(isMatched).length
  if (matched === 0) return null

  const isFinal = order.processing === 'confirmed'
  const unmatched = unmatchedIds(order)
  const note = isFinal
    ? `Позиция ${unmatched} в заказ не вошла.`
    : order.processing === 'decision'
      ? `Позиция ${unmatched} не входит в сумму. Без неё итог останется таким.`
      : `Позиция ${unmatched} не входит в сумму. Если подберём товар, итог изменится.`

  return {
    amount: pricedTotal(order.items),
    caption: isFinal
      ? `Итог за ${formatPositions(matched)}`
      : `Предварительный итог за ${matched} из\u00A0${order.items.length} позиций`,
    note: unmatched ? note : '',
    isFinal,
  }
}

export const unmatchedIds = (order: Order): string =>
  order.items.filter((item) => !isMatched(item)).map((item) => item.id).join(', ')

const unmatchedNames = (order: Order): string =>
  order.items.filter((item) => !isMatched(item)).map((item) => item.requestedName).join('; ')
