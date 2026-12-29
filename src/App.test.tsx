// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { App } from './App'
import source from './data/order.json'

const open = (search: string) => {
  window.history.pushState(null, '', `/${search}`)
  render(<App />)
}
const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }))
const headline = () => screen.getByRole('heading', { level: 2, name: /подбор|нашли|Заказ|Подб/ })
const notice = () => screen.getByRole('status').textContent
const row = (name: RegExp) => screen.getByRole('row', { name })

beforeEach(() => window.history.replaceState(null, '', '/'))
afterEach(cleanup)

describe('строка неподобранной позиции зависит от этапа заявки', () => {
  it.each([
    ['', 'Пока не подобран'],
    ['?state=decision', 'Не нашли у поставщиков'],
    ['?state=confirmed', 'Не вошёл в заказ'],
    ['?state=paid', 'Не вошёл в заказ'],
  ])('%s: %s', (search, text) => {
    open(search)
    expect(within(row(/Тройник DN160\/110/)).getByText(text)).toBeTruthy()
    expect(row(/Тройник DN160\/110/).textContent).not.toContain('₽')
  })

  it('до начала подбора не подобрана ни одна', () => {
    open('?state=received')
    expect(screen.getAllByText('Пока не подобран')).toHaveLength(10)
  })
})

describe('свёрнутая шкала этапов', () => {
  it.each([
    ['?state=received', 'Шаг 1 из 4', 'Заявка получена'],
    ['', 'Шаг 2 из 4', 'Подбор товаров'],
    ['?state=decision', 'Шаг 3 из 4', 'Согласование'],
    ['?state=confirmed', 'Обработка завершена', 'Заказ подтверждён'],
    ['?state=paid', 'Обработка завершена', 'Заказ подтверждён'],
  ])('%s: %s', (search, step, title) => {
    open(search)
    const toggle = screen.getByRole('button', { name: /Все этапы/ })
    expect(toggle.textContent).toContain(step)
    expect(toggle.textContent).toContain(title)
    // Оплата — отдельный процесс и в шаги обработки не входит.
    expect(toggle.textContent).not.toMatch(/оплат|оплач/i)
  })

  it('сначала свёрнута, нажатие раскрывает и сворачивает её', () => {
    open('')
    const toggle = screen.getByRole('button', { name: /Все этапы/ })
    expect(toggle.getAttribute('aria-expanded')).toBe('false')
    fireEvent.click(toggle)
    expect(toggle.getAttribute('aria-expanded')).toBe('true')
    fireEvent.click(toggle)
    expect(toggle.getAttribute('aria-expanded')).toBe('false')
  })
})

describe('решения покупателя', () => {
  it('оформление и оплата меняют состояние, сообщение и фокус', async () => {
    open('')
    click('Оформить без позиции 10')
    expect(notice()).toBe('Оформили заказ без позиции 10. Счёт можно оплатить.')
    expect(document.activeElement).toBe(headline())
    expect(screen.getByRole('link', { name: 'Скачать счёт, PDF' }).getAttribute('download')).toBe(
      'invoice-DEMO-853933.pdf',
    )

    click('Оплатить счёт')
    click('Закрыть без оплаты')
    expect(window.location.search).toBe('?state=confirmed')

    click('Оплатить счёт')
    expect(document.activeElement).toBe(screen.getByRole('heading', { name: /Оплата счёта/ }))
    const confirm = screen.getByRole<HTMLButtonElement>('button', { name: 'Подтвердить оплату' })
    expect(confirm.disabled).toBe(true)
    await waitFor(() => expect(confirm.disabled).toBe(false))
    fireEvent.click(confirm)
    expect(window.location.search).toBe('?state=paid')
    expect(notice()).toBe('Оплата подтверждена.')
    expect(headline().textContent).toBe('Заказ оплачен, готовим к отгрузке')
    expect(document.title).toContain('Заказ оплачен')
  })

  it('«Искать дальше» возвращает к подбору', () => {
    open('?state=decision')
    click('Искать дальше')
    expect(notice()).toBe('Ищем позицию 10 дальше.')
    expect(window.location.search).toBe('?state=matching')
  })

  it('после перехода по истории браузера сообщения нет', async () => {
    open('?state=decision')
    click('Оформить без позиции 10')
    window.dispatchEvent(new PopStateEvent('popstate'))
    await waitFor(() => expect(notice()).toBe(''))
  })

  it('в окне оплаты видны реквизиты плательщика', () => {
    open('?state=confirmed')
    click('Оплатить счёт')
    const text = screen.getByRole('dialog').textContent
    const { name, inn, kpp, address, email } = source.payer
    for (const value of [name, inn, kpp, address, email]) expect(text).toContain(value)
  })

  it('счёт можно скачать и из окна оплаты', () => {
    open('?state=confirmed')
    click('Оплатить счёт')
    const inDialog = within(screen.getByRole('dialog')).getByRole('link', {
      name: 'Скачать в PDF счёт № DEMO-853933',
    })
    expect(inDialog.textContent).toBe('Скачать в PDF')
    const onPage = screen.getByRole('link', { name: 'Скачать счёт, PDF' })
    expect(inDialog.getAttribute('href')).toBe(onPage.getAttribute('href'))
    expect(inDialog.getAttribute('download')).toBe('invoice-DEMO-853933.pdf')
  })

  it('окно оплаты открывает нажатие, но не автоповтор зажатой клавиши', () => {
    open('?state=confirmed')
    const pay = screen.getByRole('button', { name: 'Оплатить счёт' })
    // false означает, что действие браузера отменено и клика не будет.
    expect(fireEvent.keyDown(pay, { key: 'Enter', repeat: true })).toBe(false)
    expect(fireEvent.keyDown(pay, { key: 'Enter' })).toBe(true)
  })
})

describe('демо-панель', () => {
  it('переключает состояние и отмечает выбранное', () => {
    open('')
    fireEvent.click(screen.getByRole('link', { name: /Оплачено/ }))
    expect(window.location.search).toBe('?state=paid')
    expect(screen.getByRole('link', { name: /Оплачено/ }).getAttribute('aria-current')).toBe('true')
  })

  it('Ctrl+клик оставляет браузеру', () => {
    open('')
    const link = screen.getByRole('link', { name: /Оплачено/ })
    // true означает, что страница не отменила обычное действие ссылки.
    expect(fireEvent.click(link, { ctrlKey: true })).toBe(true)
    expect(headline().textContent).toContain('Подбираем товары')
  })
})
