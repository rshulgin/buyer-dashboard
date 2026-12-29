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
})
