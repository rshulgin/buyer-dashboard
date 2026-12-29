import { describe, expect, it } from 'vitest'
import { formatEta, formatMoney, formatProductName, formatQuantity, pluralize } from './format'

/** Intl ставит неразрывные пробелы; для сравнения приводим их к обычным. */
const plain = (text: string) => text.replace(/[\u00A0\u202F]/g, ' ')

describe('formatMoney', () => {
  it('переводит копейки в рубли и не показывает нулевые копейки', () => {
    expect(plain(formatMoney(13178600))).toBe('131 786 ₽')
  })
  it('показывает копейки, если они есть', () => {
    expect(plain(formatMoney(203850))).toBe('2 038,50 ₽')
  })
})

describe('formatEta', () => {
  it('ставит тире в диапазоне дней', () => {
    expect(plain(formatEta('2-3 рабочих дня после оплаты'))).toBe('2–3 рабочих дня после оплаты')
  })
})

describe('formatProductName', () => {
  it('не отрывает миллиметры и метры от числа, остальные пробелы не трогает', () => {
    expect(formatProductName('Труба DN110 SN4, 2000 мм')).toBe('Труба DN110 SN4, 2000\u00A0мм')
    expect(formatProductName('Труба Ду110, 3 м')).toBe('Труба Ду110, 3\u00A0м')
    expect(formatProductName('Труба 110 медная')).toBe('Труба 110 медная')
  })
})

describe('formatQuantity', () => {
  it('не отрывает единицу измерения от числа', () => {
    expect(formatQuantity(8, 'шт.')).toBe('8\u00A0шт.')
  })
})

describe('pluralize', () => {
  it.each([
    [1, 'позиция'],
    [2, 'позиции'],
    [5, 'позиций'],
    [11, 'позиций'],
    [21, 'позиция'],
  ])('%i → %s', (count, expected) => {
    expect(pluralize(count, ['позиция', 'позиции', 'позиций'])).toBe(expected)
  })
})
