// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { App } from './App'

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

describe('решения покупателя', () => {
  it('оформление и оплата меняют состояние, сообщение и фокус', () => {
    open('')
    click('Оформить без позиции 10')
    expect(notice()).toBe('Оформили заказ без позиции 10. Счёт готов.')
    expect(document.activeElement).toBe(headline())
    expect(screen.getByRole('link', { name: 'Скачать счёт, PDF' }).getAttribute('download')).toBe(
      'invoice-DEMO-853933.pdf',
    )

    click('Оплатить счёт')
    click('Закрыть без оплаты')
    expect(window.location.search).toBe('?state=confirmed')

    click('Оплатить счёт')
    click('Подтвердить оплату')
    expect(window.location.search).toBe('?state=paid')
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

  it('чужие данные в history.state не ломают страницу', () => {
    window.history.replaceState({ notice: { foreign: true } }, '', '/')
    render(<App />)
    expect(notice()).toBe('')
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
    link.addEventListener('click', (event) => {
      expect(event.defaultPrevented).toBe(false)
    })
    fireEvent.click(link, { ctrlKey: true })
    expect(headline().textContent).toContain('Подбираем товары')
  })
})
