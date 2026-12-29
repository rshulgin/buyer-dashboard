import {
  formatDate,
  formatMoney,
  formatPositions,
  formatPositionsAccusative,
  pluralize,
} from './format'
import {
  groupByEta,
  isMatched,
  longestEtaDays,
  pricedTotal,
  type Order,
  type ProcessingStage,
} from './order'
import { addWorkingDays } from './workdays'

export type StageState = 'done' | 'current' | 'upcoming'

export interface Stage {
  title: string
  hint: string
  state: StageState
}

/** Что нужно сделать покупателю прямо сейчас. accept и keepSearching — надписи на кнопках. */
export type BuyerAction =
  | { kind: 'none'; label: string }
  /** Делать ничего не нужно, но можно оформить заказ, не дожидаясь подбора. */
  | { kind: 'optional'; label: string; note: string; accept: string }
  | { kind: 'decide'; label: string; accept?: string; keepSearching?: string }
  | {
      kind: 'pay'
      label: string
      invoice: Order['invoice']
      amount: number
      payer: Order['payer']
    }

export interface OrderView {
  headline: string
  explanation: string
  action: BuyerAction
  /** Сообщения, которые подтверждают действие покупателя. */
  notices: { accepted: string; searching: string; paid: string }
  /** Две отдельные шкалы: обработка заявки и оплата. */
  progress: { title: string; stages: Stage[] }[]
  payment: { label: string; note: string; tone: 'idle' | 'due' | 'paid' }
  /** null, пока не оценена ни одна позиция. */
  total: { amount: number; caption: string; note: string } | null
  /** null, пока нет ни одной цены. До подтверждения заказа счёт предварительный. */
  invoice: (Order['invoice'] & { note: string }) | null
  /** null, пока сроки неизвестны. */
  shipping: { label: string; terms: { eta: string; count: number }[] } | null
}

const STAGES: { id: ProcessingStage; title: string; hint: string }[] = [
  { id: 'received', title: 'Заявка получена', hint: 'Список товаров у нас' },
  { id: 'matching', title: 'Подбор товаров', hint: 'Ищем товары и цены у поставщиков' },
  { id: 'decision', title: 'Согласование', hint: 'Вы проверяете состав и цены' },
  { id: 'confirmed', title: 'Заказ подтверждён', hint: 'Состав и сумма зафиксированы' },
]

/** Переводит состояние заявки на язык покупателя. */
export function describeOrder(order: Order, today = new Date()): OrderView {
  return {
    ...describeProgress(order, today),
    notices: describeNotices(order),
    progress: [
      { title: 'Обработка заявки', stages: describeProcessing(order.processing) },
      { title: 'Оплата', stages: [describePaymentStage(order)] },
    ],
    payment: describePayment(order),
    total: describeTotal(order),
    invoice: describeInvoice(order),
    shipping: describeShipping(order),
  }
}

function describeProcessing(processing: ProcessingStage): Stage[] {
  const current = STAGES.findIndex(({ id }) => id === processing)
  return STAGES.map(({ id, title, hint }, index) => ({
    title,
    hint,
    // Последний этап — результат, а не работа: когда он наступил, он уже пройден.
    state:
      index < current || (index === current && id === 'confirmed')
        ? 'done'
        : index === current
          ? 'current'
          : 'upcoming',
  }))
}

function describePaymentStage(order: Order): Stage {
  if (order.payment === 'paid')
    return { title: 'Счёт оплачен', hint: 'Оплата получена', state: 'done' }
  return {
    title: 'Оплата счёта',
    ...(order.processing === 'confirmed'
      ? { hint: 'Счёт можно оплатить', state: 'current' }
      : { hint: 'После подтверждения заказа', state: 'upcoming' }),
  }
}

/** Даты оплаты в данных нет, поэтому днём оплаты в демо считается сегодня. */
function describeShippingDate(order: Order, today: Date): string {
  if (order.items.some((item) => isMatched(item) && item.eta === null)) {
    return 'Для части товаров срок отгрузки ещё уточняем.'
  }
  const days = longestEtaDays(order.items)
  return days === null
    ? 'Срок отгрузки указан у каждой позиции.'
    : `Отгрузка всех товаров ожидается до ${formatDate(addWorkingDays(today, days))}.`
}

function describeShipping(order: Order): OrderView['shipping'] {
  const terms = groupByEta(order.items).map(({ eta, count }) => ({
    eta: eta ?? 'срок уточняем',
    count,
  }))
  if (terms.length === 0) return null
  if (order.payment === 'paid') return { label: 'Готовим к отгрузке', terms }
  return { label: order.processing === 'confirmed' ? 'Ждёт оплаты' : 'После оплаты', terms }
}

function describeProgress(
  order: Order,
  today: Date,
): Pick<OrderView, 'headline' | 'explanation' | 'action'> {
  const all = order.items.length
  const { count, ids, names, isMany } = describeUnmatched(order)
  const matched = all - count
  const nothing = (label: string) => ({ kind: 'none', label }) as const
  const accept = describeAccept(order)
  const amount = pricedTotal(order.items)

  switch (order.processing) {
    case 'received':
      return {
        headline: 'Заявка получена, скоро начнём подбор',
        explanation:
          `В заявке ${formatPositions(all)}. Подберём товары у поставщиков, ` +
          'и здесь появятся цены и сроки отгрузки.',
        action: nothing('От вас пока ничего не требуется'),
      }
    case 'matching':
      return {
        headline: `Подбираем товары: готово ${matched} из\u00A0${all}`,
        explanation:
          count === 0
            ? 'Все товары подобраны. Скоро попросим вас проверить состав и цены.'
            : `Осталось подобрать: ${names}. ` +
              'Когда закончим, попросим вас проверить состав и цены.',
        action: accept
          ? {
              kind: 'optional',
              label: 'От вас пока ничего не требуется',
              note:
                `Не хотите ждать? Оформите подобранное: ${formatPositions(matched)}. ` +
                'Счёт сразу можно будет оплатить.',
              accept,
            }
          : nothing('От вас пока ничего не требуется'),
      }
    case 'decision':
      if (count === 0) {
        return {
          headline: 'Подобрали все товары, проверьте заказ',
          explanation:
            'Проверьте состав, цены и сроки. После подтверждения счёт можно будет оплатить.',
          action: { kind: 'decide', label: 'Всё верно?', accept },
        }
      }
      return {
        headline:
          `Не нашли ${count} ${pluralize(count, ['товар', 'товара', 'товаров'])} ` +
          `из\u00A0${all}`,
        explanation:
          `У поставщиков нет ${isMany ? 'позиций' : 'позиции'} ${ids}: ${names}. ` +
          (accept
            ? `Можно оформить заказ без ${isMany ? 'них' : 'неё'} или поискать ещё.`
            : 'Можем поискать ещё.'),
        action: {
          kind: 'decide',
          label: `Что делаем с ${isMany ? 'позициями' : 'позицией'} ${ids}?`,
          accept,
          keepSearching: 'Искать дальше',
        },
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
            explanation:
              'Состав и сумма больше не изменятся. Срок отгрузки считается от дня оплаты.',
            action: {
              kind: 'pay',
              label: `Оплатите счёт на ${formatMoney(amount)}`,
              invoice: order.invoice,
              amount,
              payer: order.payer,
            },
          }
  }
}

/** Надпись на кнопке оформления. Если не подобрано ничего, оформлять нечего. */
function describeAccept(order: Order): string | undefined {
  if (!order.items.some(isMatched)) return undefined
  const without = withoutUnmatched(order)
  return without ? `Оформить ${without}` : 'Подтвердить заказ'
}

function describePayment(order: Order): OrderView['payment'] {
  if (order.payment === 'paid') {
    return { label: 'Оплачено', note: 'Оплата получена полностью.', tone: 'paid' }
  }
  if (order.processing === 'confirmed') {
    return { label: 'Ждём оплату', note: 'Состав и сумма в счёте окончательные.', tone: 'due' }
  }
  const [label, reason] = order.items.some(isMatched)
    ? ['Счёт предварительный', 'Состав ещё может измениться.']
    : ['Счёта пока нет', 'Он появится, когда подберём первые товары.']
  return { label, note: `${reason} Платить пока не нужно.`, tone: 'idle' }
}

function describeInvoice(order: Order): OrderView['invoice'] {
  const matched = order.items.filter(isMatched).length
  if (matched === 0) return null
  const positions = formatPositionsAccusative(matched)
  const note =
    `Счёт № ${order.invoice.number} на ${positions}. ` +
    'Документ тестовый, не для реальных платежей.'
  return { ...order.invoice, note }
}

function describeTotal(order: Order): OrderView['total'] {
  const all = order.items.length
  const matched = all - describeUnmatched(order).count
  if (matched === 0) return null
  return {
    amount: pricedTotal(order.items),
    caption:
      order.processing === 'confirmed'
        ? `Итог за ${formatPositionsAccusative(matched)}`
        : `Предварительный итог за ${matched} из\u00A0${all} ` +
          pluralize(all, ['позиции', 'позиций', 'позиций']),
    note: describeTotalNote(order),
  }
}

function describeTotalNote(order: Order): string {
  const { count, ids, isMany } = describeUnmatched(order)
  if (count === 0) return 'В сумму входят все позиции заявки.'

  const subject = `${isMany ? 'Позиции' : 'Позиция'} ${ids}`
  if (order.processing === 'confirmed') {
    return `${subject} в заказ не ${isMany ? 'вошли' : 'вошла'}.`
  }
  const excluded = `${subject} не ${isMany ? 'входят' : 'входит'} в сумму.`
  return order.processing === 'decision'
    ? `${excluded} Без ${isMany ? 'них' : 'неё'} итог останется таким.`
    : `${excluded} Если подберём ${isMany ? 'товары' : 'товар'}, итог изменится.`
}

function describeNotices(order: Order): OrderView['notices'] {
  const { ids, isMany } = describeUnmatched(order)
  return {
    accepted:
      `${['Оформили заказ', withoutUnmatched(order)].join(' ').trim()}. ` +
      'Счёт можно оплатить.',
    searching: `Ищем ${isMany ? 'позиции' : 'позицию'} ${ids} дальше.`,
    paid: 'Оплата подтверждена.',
  }
}

/** «без позиции 10», «без позиций 9, 10» или пустая строка, если подобрано всё. */
function withoutUnmatched(order: Order): string {
  const { count, ids, isMany } = describeUnmatched(order)
  return count === 0 ? '' : `без ${isMany ? 'позиций' : 'позиции'} ${ids}`
}

function describeUnmatched(order: Order) {
  const items = order.items.filter((item) => !isMatched(item))
  return {
    count: items.length,
    isMany: items.length > 1,
    ids: items.map(({ id }) => id).join(', '),
    names: items.map(({ requestedName }) => requestedName).join('; '),
  }
}
