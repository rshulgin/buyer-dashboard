import { describe, expect, it } from 'vitest'
import source from '../data/order.json'
import { groupByEta, parseOrder, pricedTotal, type RawOrder } from './order'

const raw = source as RawOrder
const order = parseOrder(raw)

const withItem = (index: number, patch: Partial<RawOrder['items'][number]>): RawOrder => ({
  ...raw,
  items: raw.items.map((item, i) => (i === index ? { ...item, ...patch } : item)),
})

describe('тестовые данные', () => {
  it('содержат 10 позиций: 9 подобраны, одна ожидает подбора', () => {
    expect(order.items).toHaveLength(10)
    expect(order.items.filter((item) => item.kind === 'matched')).toHaveLength(9)
    expect(order.items.filter((item) => item.kind === 'unmatched').map((item) => item.id)).toEqual([
      10,
    ])
  })

  it('дают итог 131 786 ₽, равный итогу в исходном файле', () => {
    expect(pricedTotal(order.items)).toBe(13178600)
    expect(pricedTotal(order.items)).toBe(raw.totalKopecks)
  })

  it('у неподобранной позиции вообще нет цены, а не цена 0', () => {
    expect(order.items[9]).not.toHaveProperty('unitPrice')
    expect(order.items[9]).not.toHaveProperty('lineTotal')
  })
})

describe('parseOrder отклоняет некорректные данные', () => {
  it('подобранный товар без цены', () => {
    expect(() => parseOrder(withItem(0, { unitPriceKopecks: null }))).toThrow(/Позиция 1/)
  })
  it('сумму строки, которая не равна цене, умноженной на количество', () => {
    expect(() => parseOrder(withItem(0, { lineTotalKopecks: 1 }))).toThrow(/Позиция 1/)
  })
  it('итог, который не равен сумме строк', () => {
    expect(() => parseOrder({ ...raw, totalKopecks: 1 })).toThrow(/Итог/)
  })
  it('неизвестный статус позиции', () => {
    expect(() => parseOrder(withItem(0, { status: 'lost' }))).toThrow(/lost/)
  })
  it('неизвестный статус оплаты', () => {
    expect(() => parseOrder({ ...raw, paymentStatus: 'refunded' })).toThrow(/refunded/)
  })
  it('оплату заявки, которая ещё в подборе', () => {
    expect(() => parseOrder({ ...raw, paymentStatus: 'paid' })).toThrow(/paid/)
  })
  it('валюту, отличную от рубля', () => {
    expect(() => parseOrder({ ...raw, currency: 'USD' })).toThrow(/USD/)
  })
  it.each([{ processedCount: 3 }, { totalCount: 99 }])(
    'счётчики, которые не совпадают с позициями: %o',
    (counts) => {
      expect(() => parseOrder({ ...raw, ...counts })).toThrow(/Счётчики/)
    },
  )
})

it('пустой срок отгрузки считается неизвестным', () => {
  const [item] = parseOrder(withItem(0, { shippingEta: '' })).items
  expect(item).toMatchObject({ kind: 'matched', eta: null })
})

describe('дробное количество', () => {
  it.each([
    ['2,3 м по 980 ₽', 2.3, 98_000, 225_400],
    ['0,35 м по 3,50 ₽: ровно полкопейки', 0.35, 350, 123],
  ])('не считается ошибкой: %s', (_, quantity, unitPriceKopecks, lineTotalKopecks) => {
    const fractional = withItem(0, { quantity, unit: 'м', unitPriceKopecks, lineTotalKopecks })
    const totalKopecks = raw.totalKopecks - 1_630_400 + lineTotalKopecks
    expect(pricedTotal(parseOrder({ ...fractional, totalKopecks }).items)).toBe(totalKopecks)
  })
})

describe('groupByEta', () => {
  it('считает позиции с одинаковым сроком отгрузки', () => {
    expect(groupByEta(order.items)).toEqual([
      { eta: '2-3 рабочих дня после оплаты', count: 7 },
      { eta: '5-7 рабочих дней после оплаты', count: 2 },
    ])
  })
})
