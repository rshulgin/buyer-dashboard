import { describe, expect, it } from 'vitest'
import { addWorkingDays } from './workdays'

const add = (from: [number, number, number], days: number) => {
  const [year, month, day] = from
  const result = addWorkingDays(new Date(year, month - 1, day), days)
  return [result.getFullYear(), result.getMonth() + 1, result.getDate()]
}

describe('addWorkingDays', () => {
  it('пропускает субботу и воскресенье', () => {
    expect(add([2027, 4, 9], 1)).toEqual([2027, 4, 12])
  })
  it('пропускает новогодние каникулы и перенесённый выходной 31 декабря', () => {
    expect(add([2026, 12, 29], 7)).toEqual([2027, 1, 18])
    expect(add([2026, 12, 30], 7)).toEqual([2027, 1, 19])
  })
  it('пропускает праздники среди недели', () => {
    expect(add([2027, 11, 3], 1)).toEqual([2027, 11, 8])
  })
  it.each([
    ['22 февраля', [2027, 2, 19], [2027, 2, 24]],
    ['3 мая', [2027, 4, 30], [2027, 5, 4]],
    ['10 мая', [2027, 5, 7], [2027, 5, 11]],
    ['14 июня', [2027, 6, 11], [2027, 6, 15]],
    ['31 декабря', [2027, 12, 30], [2028, 1, 10]],
  ] as const)('пропускает перенесённый выходной 2027 года: %s', (_, from, expected) => {
    expect(add([...from], 1)).toEqual(expected)
  })
})
