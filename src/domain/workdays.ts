/** Нерабочие праздничные дни, одинаковые каждый год (ст. 112 ТК РФ), в формате «месяц-день». */
const HOLIDAYS = new Set([
  '1-1', '1-2', '1-3', '1-4', '1-5', '1-6', '1-7', '1-8',
  '2-23', '3-8', '5-1', '5-9', '6-12', '11-4',
])

/**
 * Перенесённые выходные. Список на каждый год утверждает правительство:
 * постановления № 1466 (2026 год) и № 1187 (2027 год).
 */
const MOVED_DAYS_OFF = new Set([
  '2026-12-31',
  '2027-2-22', '2027-5-3', '2027-5-10', '2027-6-14', '2027-11-5', '2027-12-31',
])

function isWorkingDay(date: Date): boolean {
  const weekday = date.getDay()
  const monthDay = `${date.getMonth() + 1}-${date.getDate()}`
  return (
    weekday !== 0 &&
    weekday !== 6 &&
    !HOLIDAYS.has(monthDay) &&
    !MOVED_DAYS_OFF.has(`${date.getFullYear()}-${monthDay}`)
  )
}

/** Отсчёт начинается со следующего дня: «7 рабочих дней после оплаты». */
export function addWorkingDays(from: Date, days: number): Date {
  const date = new Date(from.getFullYear(), from.getMonth(), from.getDate())
  let left = days
  while (left > 0) {
    date.setDate(date.getDate() + 1)
    if (isWorkingDay(date)) left -= 1
  }
  return date
}
