const NBSP = '\u00A0'

/** Деньги хранятся целым числом копеек, в рубли переводим только при выводе. */
export function formatMoney(kopecks: number): string {
  return new Intl.NumberFormat('ru-RU', {
    style: 'currency',
    currency: 'RUB',
    minimumFractionDigits: kopecks % 100 === 0 ? 0 : 2,
  }).format(kopecks / 100)
}

export function formatQuantity(quantity: number, unit: string): string {
  return `${new Intl.NumberFormat('ru-RU').format(quantity)}${NBSP}${unit}`
}

/** «2-3 рабочих дня» → «2–3 рабочих дня»; число не отрывается от слова. */
export function formatEta(eta: string): string {
  return eta.replace(/(\d+)-(\d+) /, `$1–$2${NBSP}`)
}

export const formatDate = (date: Date): string =>
  new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long' })
    .format(date)
    .replace(' ', NBSP)

/** Не даёт оторвать единицу измерения от числа в названии товара: «2000 мм», «3 м». */
export const formatProductName = (name: string): string =>
  name.replace(/(\d) (?=мм|м(?![а-яё]))/g, `$1${NBSP}`)

/** Формы слова для 1, 2 и 5: ['позиция', 'позиции', 'позиций']. */
export function pluralize(count: number, forms: [string, string, string]): string {
  const rule = new Intl.PluralRules('ru-RU').select(count)
  return rule === 'one' ? forms[0] : rule === 'few' ? forms[1] : forms[2]
}

/** «1 позиция» */
export const formatPositions = (count: number): string =>
  `${count}${NBSP}${pluralize(count, ['позиция', 'позиции', 'позиций'])}`

/** «за 1 позицию», «на 1 позицию» */
export const formatPositionsAccusative = (count: number): string =>
  `${count}${NBSP}${pluralize(count, ['позицию', 'позиции', 'позиций'])}`
