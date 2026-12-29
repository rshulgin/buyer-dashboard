import { describe, expect, it } from 'vitest'
import { INVOICE_TOTAL_KOPECKS, scenarioOrder } from './testing'
import { DEFAULT_SCENARIO, parseScenarioId, SCENARIOS, type ScenarioId } from './scenarios'
import { pricedTotal } from './order'
import { describeOrder } from './status'

const view = (id: ScenarioId) => describeOrder(scenarioOrder(id))
const plain = (text: string) => text.replace(/[\u00A0\u202F]/g, ' ')

describe('демо-состояния', () => {
  it('по умолчанию показывают исходные данные: 9 из 10', () => {
    expect(DEFAULT_SCENARIO).toBe('matching')
    expect(plain(view('matching').headline)).toBe('Подбираем товары: готово 9 из 10')
  })

  it('неизвестное или пустое состояние в адресе заменяется основным', () => {
    expect(parseScenarioId(null)).toBe('matching')
    expect(parseScenarioId('toString')).toBe('matching')
    expect(parseScenarioId('paid')).toBe('paid')
  })

  it.each(SCENARIOS.filter(({ id }) => id !== 'received'))(
    'итог в состоянии «$label» совпадает с суммой в PDF-счёте',
    ({ id }) => {
      expect(pricedTotal(scenarioOrder(id).items)).toBe(INVOICE_TOTAL_KOPECKS)
    },
  )
})

describe('шкала: обработка и оплата', () => {
  it.each<[ScenarioId, string[], string[]]>([
    ['received', ['current', 'upcoming', 'upcoming', 'upcoming'], ['upcoming']],
    ['matching', ['done', 'current', 'upcoming', 'upcoming'], ['upcoming']],
    ['decision', ['done', 'done', 'current', 'upcoming'], ['upcoming']],
    ['confirmed', ['done', 'done', 'done', 'done'], ['current']],
    ['paid', ['done', 'done', 'done', 'done'], ['done']],
  ])('%s', (id, processing, payment) => {
    const { progress } = view(id)
    expect(progress.map(({ title }) => title)).toEqual(['Обработка заявки', 'Оплата'])
    expect(progress.map(({ stages }) => stages.map(({ state }) => state))).toEqual([processing, payment])
  })
})

describe('что требуется от покупателя', () => {
  it('до начала подбора ничего', () => {
    expect(view('received').action.kind).toBe('none')
  })
  it('пока идёт подбор, ничего, но можно не ждать и оформить подобранное', () => {
    expect(view('matching').action.kind).toBe('optional')
    expect(view('matching').action.label).toBe('От вас пока ничего не требуется')
  })
  it('если товар не найден, нужно решить, оформлять ли заказ без него', () => {
    expect(view('decision').action.kind).toBe('decide')
  })
  it('после подтверждения заказа нужна оплата, а после оплаты ничего', () => {
    expect(view('confirmed').action.kind).toBe('pay')
    expect(view('paid').action.kind).toBe('none')
  })
})

describe('оплата отделена от обработки', () => {
  it('этапы обработки одинаковы до и после оплаты', () => {
    expect(view('confirmed').progress[0]).toEqual(view('paid').progress[0])
    expect(view('confirmed').payment.label).toBe('Ждём оплату')
    expect(view('paid').payment.label).toBe('Оплачено')
  })
  it('до подтверждения заказа платить не нужно', () => {
    for (const id of ['received', 'matching', 'decision'] as const) {
      expect(view(id).payment.label).toBe('Счёт ещё не выставлен')
      expect(view(id).payment.note).toMatch(/платить пока не нужно/i)
    }
  })
})

describe('итог и счёт', () => {
  it('до начала подбора нет суммы', () => {
    expect(view('received').total).toBeNull()
  })
  it('итог предварительный, пока судьба позиции 10 не решена', () => {
    expect(view('matching').total?.isFinal).toBe(false)
    expect(view('decision').total?.isFinal).toBe(false)
    expect(view('confirmed').total?.isFinal).toBe(true)
  })
  it('счёт появляется только после подтверждения заказа и остаётся после оплаты', () => {
    for (const id of ['received', 'matching', 'decision'] as const) {
      expect(view(id).invoice).toBeNull()
    }
    for (const id of ['confirmed', 'paid'] as const) {
      expect(view(id).invoice?.number).toBe('DEMO-853933')
    }
  })
})

describe('отгрузка', () => {
  it('до подбора сроков нет', () => {
    expect(view('received').shipping).toBeNull()
  })
  it('сроки из данных видны до оплаты, а после неё начинается подготовка', () => {
    const terms = [
      { eta: '2-3 рабочих дня после оплаты', count: 7 },
      { eta: '5-7 рабочих дней после оплаты', count: 2 },
    ]
    expect(view('matching').shipping).toEqual({ label: 'Ждёт оплаты', terms })
    expect(view('confirmed').shipping).toEqual({ label: 'Ждёт оплаты', terms })
    expect(view('paid').shipping).toEqual({ label: 'Готовим к отгрузке', terms })
  })
})

describe('ожидаемая отгрузка', () => {
  const today = new Date(2026, 11, 29)
  const explanation = (id: ScenarioId) => plain(describeOrder(scenarioOrder(id), today).explanation)

  it('после оплаты названа дата по самому долгому сроку: 7 рабочих дней', () => {
    expect(explanation('paid')).toBe('Отгрузка всех товаров ожидается до 18 января.')
  })
  it('до оплаты даты нет', () => {
    expect(explanation('confirmed')).not.toMatch(/ожидается/)
  })
  it('если срок хотя бы одного товара неизвестен, дату не обещаем', () => {
    const order = scenarioOrder('paid')
    const items = order.items.map((item) => (item.kind === 'matched' && item.id === 1 ? { ...item, eta: null } : item))
    expect(describeOrder({ ...order, items }, today).explanation).not.toMatch(/ожидается/)
  })
})
