import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

test('на телефоне этапы свёрнуты в одну полосу и раскрываются', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 })
  await page.goto('./')
  const toggle = page.getByRole('button', { name: /Все этапы/ })
  const pipes = page.locator('[data-pipe]')
  // Блок подписей этапа: в свёрнутом виде он сжат до точки, но остаётся в разметке.
  const labels = page.getByText('Ищем товары и цены у поставщиков').locator('..')
  const tops = () =>
    pipes.evaluateAll((all) => new Set(all.map((pipe) => pipe.getBoundingClientRect().top)).size)
  const height = async () => (await labels.boundingBox())!.height

  await expect(toggle).toContainText('Шаг 2 из 4')
  await expect(toggle).toContainText('Подбор товаров')
  await expect(toggle).toBeInViewport()
  expect(await tops()).toBe(1)
  expect(await height()).toBeLessThanOrEqual(1)

  await toggle.click()
  await expect(toggle).toHaveAttribute('aria-expanded', 'true')
  expect(await tops()).toBe(5)
  expect(await height()).toBeGreaterThan(10)
  const { violations } = await new AxeBuilder({ page }).analyze()
  expect(violations.map(({ id }) => id)).toEqual([])

  await toggle.click()
  expect(await tops()).toBe(1)
})

for (const width of [320, 360]) {
  test(`в свёрнутом виде обработка и оплата подписаны отдельно, ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 740 })
    await page.goto('./')
    const pipes = page.locator('[data-pipe]')
    const parts = [
      ['Обработка заявки', pipes.first()],
      ['Оплата', pipes.last()],
    ] as const
    for (const [title, pipe] of parts) {
      const label = page.locator('main p').getByText(title, { exact: true })
      const box = (await label.boundingBox())!
      const strip = (await pipe.boundingBox())!
      expect(box.height).toBeGreaterThan(10)
      expect(box.y + box.height).toBeLessThanOrEqual(strip.y)
      expect(Math.abs(box.x - strip.x)).toBeLessThan(2)
    }
  })
}

test('в свёрнутой полосе видно движение идущего этапа', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 })
  await page.goto('./')
  const current = page.locator('[aria-current="step"] [data-pipe]')
  const position = () => current.evaluate((pipe) => getComputedStyle(pipe).backgroundPositionX)
  await expect(current).toBeVisible()
  const before = await position()
  await expect.poll(position).not.toBe(before)
})

test('на широком экране этапы показаны сразу, без кнопки', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.goto('./')
  await expect(page.getByRole('button', { name: /Все этапы/ })).toHaveCount(0)
  const hint = await page.getByText('Ищем товары и цены у поставщиков').boundingBox()
  expect(hint!.height).toBeGreaterThan(10)
})
