import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

test('покупатель подтверждает оплату в окне', async ({ page }) => {
  await page.goto('./?state=confirmed')
  const payButton = page.getByRole('button', { name: 'Оплатить счёт' })
  const dialog = page.getByRole('dialog', { name: 'Оплата счёта № DEMO-853933' })

  // С клавиатуры: Safari не ставит фокус на кнопку по клику, и возвращать его было бы некуда.
  await payButton.press('Enter')
  await expect(dialog).toContainText('131 786 ₽')
  await expect(dialog.getByRole('definition')).toHaveText([
    'ООО Учебный покупатель',
    '0000000000',
    '000000000',
    'Учебный адрес, дом 0',
    'buyer@example.com',
  ])
  await expect(dialog.getByRole('button', { name: 'Подтвердить оплату' })).toBeEnabled()
  const { violations } = await new AxeBuilder({ page }).include('dialog').analyze()
  expect(violations.map(({ id }) => id)).toEqual([])

  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
  await expect(page).toHaveURL(/state=confirmed/)
  await expect(payButton).toBeFocused()

  await payButton.click()
  await dialog.getByRole('button', { name: 'Подтвердить оплату' }).click()
  await expect(page).toHaveURL(/state=paid/)
  await expect(
    page.getByRole('heading', { name: 'Заказ оплачен, готовим к отгрузке' }),
  ).toBeFocused()
  await expect(page.getByRole('list', { name: 'Оплата' })).toContainText('Готово')
  await expect(page.getByText(/Отгрузка всех товаров ожидается до \d+\s[а-я]+\./)).toBeVisible()
})

test('зажатый Enter открывает окно оплаты, но не подтверждает её', async ({ page }) => {
  await page.goto('./?state=confirmed')
  await page.getByRole('button', { name: 'Оплатить счёт' }).focus()
  // Повторный down без up браузер получает как автоповтор зажатой клавиши.
  for (let i = 0; i < 4; i += 1) await page.keyboard.down('Enter')
  await page.keyboard.up('Enter')
  await expect(page.getByRole('dialog')).toBeVisible()
  await expect(page).toHaveURL(/state=confirmed/)

  const confirm = page.getByRole('button', { name: 'Подтвердить оплату' })
  await expect(confirm).toBeEnabled()
  await confirm.press('Enter')
  await expect(page).toHaveURL(/state=paid/)
})

test('зажатый Enter на крестике закрывает окно оплаты и не открывает снова', async ({ page }) => {
  await page.goto('./?state=confirmed')
  await page.getByRole('button', { name: 'Оплатить счёт' }).click()
  await page.getByRole('button', { name: 'Закрыть без оплаты' }).focus()
  for (let i = 0; i < 4; i += 1) await page.keyboard.down('Enter')
  await page.keyboard.up('Enter')
  await expect(page.getByRole('dialog')).toBeHidden()
})

test('двойное нажатие на «Оплатить счёт» не подтверждает оплату', async ({ page }) => {
  // На этом размере кнопка подтверждения появляется там же, где была кнопка оплаты.
  await page.setViewportSize({ width: 375, height: 667 })
  await page.goto('./')
  await page.getByRole('button', { name: 'Оформить без позиции 10' }).click()
  const box = (await page.getByRole('button', { name: 'Оплатить счёт' }).boundingBox())!
  const point = [box.x + box.width / 2, box.y + box.height / 2] as const
  await page.mouse.click(...point)
  const confirm = page.getByRole('button', { name: 'Подтвердить оплату' })
  const target = (await confirm.boundingBox())!
  expect(point[1]).toBeGreaterThan(target.y)
  expect(point[1]).toBeLessThan(target.y + target.height)

  await page.mouse.click(...point)
  await expect(confirm).toBeEnabled()
  await expect(page).toHaveURL(/state=confirmed/)
})

for (const width of [360, 1280]) {
  test(`в окне оплаты кнопка скачивания стоит напротив номера счёта, ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 800 })
    await page.goto('./?state=confirmed')
    await page.getByRole('button', { name: 'Оплатить счёт' }).click()
    const dialog = page.getByRole('dialog', { name: 'Оплата счёта № DEMO-853933' })
    const link = dialog.getByRole('link', { name: 'Скачать в PDF' })

    const number = (await dialog.getByText('№ DEMO-853933').boundingBox())!
    const button = (await link.boundingBox())!
    expect(button.x).toBeGreaterThanOrEqual(number.x + number.width)
    const center = (box: typeof number) => box.y + box.height / 2
    expect(Math.abs(center(button) - center(number))).toBeLessThan(2)

    const [download] = await Promise.all([page.waitForEvent('download'), link.click()])
    expect(download.suggestedFilename()).toBe('invoice-DEMO-853933.pdf')
    await expect(dialog).toBeVisible()
    await expect(page).toHaveURL(/state=confirmed/)
  })
}

test.describe('на сенсорном экране', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })

  test('после касания кнопка скачивания не остаётся закрашенной', async ({ page }) => {
    await page.goto('./?state=confirmed')
    await page.getByRole('button', { name: 'Оплатить счёт' }).tap()
    const link = page.getByRole('dialog').getByRole('link', { name: 'Скачать в PDF' })
    await Promise.all([page.waitForEvent('download'), link.tap()])
    await expect(link).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')
  })
})

test('на низком экране окно оплаты открывается с начала', async ({ page }) => {
  await page.setViewportSize({ width: 667, height: 375 })
  await page.goto('./?state=confirmed')
  await page.getByRole('button', { name: 'Оплатить счёт' }).click()
  const dialog = page.getByRole('dialog')
  await expect(dialog.getByRole('heading', { name: /Оплата счёта/ })).toBeFocused()
  await expect(dialog.getByText('131 786 ₽')).toBeInViewport({ ratio: 1 })
  await expect(dialog.getByRole('button', { name: 'Закрыть без оплаты' })).toBeInViewport()
})

test('на экране 360 px почта в окне оплаты помещается в одну строку', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 })
  await page.goto('./?state=confirmed')
  await page.getByRole('button', { name: 'Оплатить счёт' }).click()
  const heights = await page
    .getByRole('dialog')
    .getByRole('definition')
    .evaluateAll((values) => values.map((value) => value.getBoundingClientRect().height))
  // ИНН всегда занимает одну строку.
  expect(heights[4]).toBe(heights[1])
})
