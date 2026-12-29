// @vitest-environment happy-dom
import { cleanup, render, screen } from '@testing-library/react'
import { createRef } from 'react'
import { afterEach, describe, expect, it } from 'vitest'
import type { Order } from '../domain/order'
import { describeOrder } from '../domain/status'
import { orderWithUnmatched, scenarioOrder } from '../domain/testing'
import { ItemsTable } from './ItemsTable'
import { StatusPanel } from './StatusPanel'
import { Summary } from './Summary'

afterEach(cleanup)

const withoutFirstEta = (order: Order): Order => ({
  ...order,
  items: order.items.map((item) =>
    item.kind === 'matched' && item.id === 1 ? { ...item, eta: null } : item,
  ),
})

const showStatus = (order: Order) =>
  render(
    <StatusPanel
      view={describeOrder(order)}
      notice=""
      headlineRef={createRef()}
      onAccept={() => undefined}
      onKeepSearching={() => undefined}
      onPaid={() => undefined}
    />,
  )

describe('если не подобрано ничего', () => {
  // Кнопка «Все этапы» только раскрывает шкалу и решением не считается.
  const decisions = () =>
    screen
      .getAllByRole('button')
      .map(({ textContent }) => textContent)
      .filter((name) => !name.includes('Все этапы'))

  it('во время подбора кнопок нет', () => {
    showStatus(orderWithUnmatched(10, 'matching'))
    expect(decisions()).toEqual([])
  })

  it('на согласовании можно только искать дальше', () => {
    showStatus(orderWithUnmatched(10, 'decision'))
    expect(decisions()).toEqual(['Искать дальше'])
  })
})

describe('если срок отгрузки товара неизвестен', () => {
  const order = withoutFirstEta(scenarioOrder('confirmed'))

  it('блок «Отгрузка» учитывает и этот товар', () => {
    render(<Summary view={describeOrder(order)} />)
    const terms = screen.getAllByRole('listitem').map(({ textContent }) => textContent)
    expect(terms).toHaveLength(3)
    expect(terms.join()).toMatch(/1\sпозиция: срок уточняем/)
  })

  it('в строке таблицы это сказано прямо', () => {
    render(<ItemsTable order={order} total={null} />)
    expect(screen.getByText('Срок уточняем')).toBeTruthy()
  })
})

it('в счёте на одну позицию верный падеж', () => {
  const order = orderWithUnmatched(9, 'confirmed')
  render(<Summary view={describeOrder(order)} />)
  expect(screen.getByText(/Счёт №/).textContent).toMatch(/на 1\sпозицию\./)
})
