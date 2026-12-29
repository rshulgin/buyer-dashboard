import { describe, expect, it } from 'vitest'
import { INVOICE_TOTAL_KOPECKS, orderWithUnmatched, scenarioOrder } from './testing'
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
    expect(progress.map(({ stages }) => stages.map(({ state }) => state))).toEqual([
      processing,
      payment,
    ])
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
    expect(view('confirmed').action).toMatchObject({
      kind: 'pay',
      invoice: { number: 'DEMO-853933' },
      amount: INVOICE_TOTAL_KOPECKS,
    })
    expect(view('confirmed').payment.note).toBe('Состав и сумма в счёте окончательные.')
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
      expect(view(id).payment.note).toMatch(/платить пока не нужно/i)
      expect(view(id).action.kind).not.toBe('pay')
    }
    expect(view('received').payment.label).toBe('Счёта пока нет')
    expect(view('matching').payment.label).toBe('Счёт предварительный')
    expect(view('decision').payment.label).toBe('Счёт предварительный')
  })
})

describe('итог и счёт', () => {
  it('до начала подбора нет суммы', () => {
    expect(view('received').total).toBeNull()
  })
  it('итог предварительный, пока судьба позиции 10 не решена', () => {
    const caption = (id: ScenarioId) => plain(view(id).total?.caption ?? '')
    expect(caption('matching')).toBe('Предварительный итог за 9 из 10 позиций')
    expect(caption('decision')).toBe('Предварительный итог за 9 из 10 позиций')
    expect(caption('confirmed')).toBe('Итог за 9 позиций')
  })
  it('счёт можно скачать с этапа подбора, когда есть первые цены', () => {
    expect(view('received').invoice).toBeNull()
    expect(describeOrder(orderWithUnmatched(10, 'matching')).invoice).toBeNull()
    expect(describeOrder(orderWithUnmatched(10, 'matching')).payment.label).toBe('Счёта пока нет')
    for (const id of ['matching', 'decision', 'confirmed', 'paid'] as const) {
      expect(view(id).invoice).toMatchObject({
        number: 'DEMO-853933',
        note: 'Счёт № DEMO-853933 на 9\u00A0позиций. Документ тестовый, не для реальных платежей.',
      })
    }
  })
})

describe('отгрузка', () => {
  it('до подбора сроков нет', () => {
    expect(view('received').shipping).toBeNull()
  })
  it('сроки видны заранее, но оплату ждём только по выставленному счёту', () => {
    const terms = [
      { eta: '2-3 рабочих дня после оплаты', count: 7 },
      { eta: '5-7 рабочих дней после оплаты', count: 2 },
    ]
    expect(view('matching').shipping).toEqual({ label: 'После оплаты', terms })
    expect(view('decision').shipping).toEqual({ label: 'После оплаты', terms })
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
  it.each([
    ['неизвестен', null, 'Для части товаров срок отгрузки ещё уточняем.'],
    ['не в рабочих днях', '10 календарных дней', 'Срок отгрузки указан у каждой позиции.'],
  ])('если срок одного товара %s, дату не обещаем', (_, eta, expected) => {
    const order = scenarioOrder('paid')
    const items = order.items.map((item) =>
      item.kind === 'matched' && item.id === 1 ? { ...item, eta } : item,
    )
    expect(describeOrder({ ...order, items }, today).explanation).toBe(expected)
  })
})

describe('тексты для разного числа неподобранных позиций', () => {
  const texts = (count: number, id: ScenarioId) => {
    const { headline, explanation, action, total, notices } = describeOrder(
      orderWithUnmatched(count, id),
    )
    return {
      headline: plain(headline),
      explanation,
      label: action.label,
      accept: 'accept' in action ? action.accept : undefined,
      keepSearching: 'keepSearching' in action ? action.keepSearching : undefined,
      total: total?.note,
      accepted: notices.accepted,
    }
  }

  it('все подобраны: покупатель проверяет и подтверждает заказ', () => {
    expect(texts(0, 'decision')).toEqual({
      headline: 'Подобрали все товары, проверьте заказ',
      explanation: 'Проверьте состав, цены и сроки. После подтверждения счёт можно будет оплатить.',
      label: 'Всё верно?',
      accept: 'Подтвердить заказ',
      keepSearching: undefined,
      total: 'В сумму входят все позиции заявки.',
      accepted: 'Оформили заказ. Счёт можно оплатить.',
    })
    expect(texts(0, 'matching')).toMatchObject({
      headline: 'Подбираем товары: готово 10 из 10',
      explanation: 'Все товары подобраны. Скоро попросим вас проверить состав и цены.',
      accept: 'Подтвердить заказ',
    })
    expect(texts(0, 'confirmed').total).toBe('В сумму входят все позиции заявки.')
  })

  it('не подобрана одна', () => {
    expect(texts(1, 'decision')).toEqual({
      headline: 'Не нашли 1 товар из 10',
      explanation:
        'У поставщиков нет позиции 10: Тройник DN160/110 45°. ' +
        'Можно оформить заказ без неё или поискать ещё.',
      label: 'Что делаем с позицией 10?',
      accept: 'Оформить без позиции 10',
      keepSearching: 'Искать дальше',
      total: 'Позиция 10 не входит в сумму. Без неё итог останется таким.',
      accepted: 'Оформили заказ без позиции 10. Счёт можно оплатить.',
    })
  })

  it('не подобраны две', () => {
    expect(texts(2, 'decision')).toEqual({
      headline: 'Не нашли 2 товара из 10',
      explanation:
        'У поставщиков нет позиций 9, 10: Клапан обратный DN110; Тройник DN160/110 45°. ' +
        'Можно оформить заказ без них или поискать ещё.',
      label: 'Что делаем с позициями 9, 10?',
      accept: 'Оформить без позиций 9, 10',
      keepSearching: 'Искать дальше',
      total: 'Позиции 9, 10 не входят в сумму. Без них итог останется таким.',
      accepted: 'Оформили заказ без позиций 9, 10. Счёт можно оплатить.',
    })
    expect(texts(2, 'matching').total).toBe(
      'Позиции 9, 10 не входят в сумму. Если подберём товары, итог изменится.',
    )
    expect(texts(2, 'confirmed').total).toBe('Позиции 9, 10 в заказ не вошли.')
  })

  it('не подобрана ни одна: оформлять нечего', () => {
    expect(texts(10, 'matching').accept).toBeUndefined()
    expect(describeOrder(orderWithUnmatched(10, 'matching')).action.kind).toBe('none')
    expect(texts(10, 'decision').accept).toBeUndefined()
    expect(texts(10, 'decision').explanation).toMatch(/Можем поискать ещё\.$/)
  })

  it('подобрана одна: падежи в итоге', () => {
    const caption = (id: ScenarioId) =>
      plain(describeOrder(orderWithUnmatched(9, id)).total?.caption ?? '')
    expect(caption('confirmed')).toBe('Итог за 1 позицию')
    expect(caption('matching')).toBe('Предварительный итог за 1 из 10 позиций')
  })
})
