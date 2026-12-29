import { readFile } from 'node:fs/promises'
import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import { SCENARIOS } from '../src/domain/scenarios'

test('основное состояние: 9 из 10 позиций и предварительный итог', async ({ page }) => {
  await page.goto('./')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Заявка № 853933')
  await expect(
    page.getByRole('heading', { name: 'Подбираем товары: готово 9 из 10' }),
  ).toBeVisible()
  await expect(page.getByTestId('total')).toHaveText('131 786 ₽')

  const pending = page.getByRole('row', { name: /Тройник DN160\/110/ })
  await expect(pending).toContainText('Пока не подобран')
  await expect(pending).not.toContainText('₽')
})

test('с главной: оформить без позиции 10 и скачать исходный PDF-счёт', async ({ page }) => {
  await page.goto('./')
  await expect(page.getByRole('link', { name: 'Скачать счёт' })).toHaveCount(0)
  await page.getByRole('button', { name: 'Оформить без позиции 10' }).click()
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('link', { name: 'Скачать счёт' }).click(),
  ])
  expect(download.suggestedFilename()).toBe('invoice-DEMO-853933.pdf')
  const saved = await readFile(await download.path())
  expect(saved.equals(await readFile('public/materials/invoice-demo.pdf'))).toBe(true)
})

test('покупатель оформляет заказ без ненайденной позиции', async ({ page }) => {
  await page.goto('./?state=decision')
  await page.getByRole('button', { name: 'Оформить без позиции 10' }).click()
  await expect(page).toHaveURL(/state=confirmed/)
  const headline = page.getByRole('heading', { name: 'Заказ подтверждён, ждём оплату' })
  await expect(headline).toBeFocused()
  await expect(page.getByRole('status')).toContainText('Оформили заказ')

  await page.goBack()
  await expect(page.getByRole('heading', { name: 'Не нашли 1 товар из 10' })).toBeVisible()
  await expect(page.getByRole('status')).toBeEmpty()
})

test('сообщение о решении не появляется у более ранней записи с тем же состоянием', async ({
  page,
}) => {
  await page.goto('./')
  await page.getByRole('link', { name: 'Товар не найден' }).click()
  await page.getByRole('button', { name: 'Искать дальше' }).click()
  await expect(page.getByRole('status')).toHaveText('Ищем позицию 10 дальше.')
  await page.goBack()
  await page.goBack()
  await expect(page).not.toHaveURL(/state=/)
  await expect(page.getByRole('status')).toBeEmpty()
})

test('сообщение не возвращается после перезагрузки и после «Назад» с оплаты', async ({ page }) => {
  await page.goto('./?state=decision')
  await page.getByRole('button', { name: 'Оформить без позиции 10' }).click()
  await expect(page.getByRole('status')).toContainText('Оформили заказ')
  await page.getByRole('button', { name: 'Оплатить счёт' }).click()
  await page.getByRole('button', { name: 'Подтвердить оплату' }).click()
  await page.goBack()
  await expect(page.getByRole('heading', { name: /ждём оплату/ })).toBeVisible()
  await expect(page.getByRole('status')).toBeEmpty()

  await page.goto('./?state=decision')
  await page.getByRole('button', { name: 'Оформить без позиции 10' }).click()
  await page.reload()
  await expect(page.getByRole('heading', { name: /ждём оплату/ })).toBeVisible()
  await expect(page.getByRole('status')).toBeEmpty()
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

test('повторный выбор того же состояния не добавляет записей в историю', async ({ page }) => {
  await page.goto('./')
  const historyLength = () => page.evaluate(() => window.history.length)
  const before = await historyLength()
  await page.getByRole('link', { name: 'Идёт подбор' }).click()
  await page.getByRole('link', { name: 'Идёт подбор' }).click()
  expect(await historyLength()).toBe(before)
})

test('покупатель подтверждает оплату в окне', async ({ page }) => {
  await page.goto('./?state=confirmed')
  const payButton = page.getByRole('button', { name: 'Оплатить счёт' })
  const dialog = page.getByRole('dialog', { name: 'Оплата счёта № DEMO-853933' })

  await payButton.click()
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

test('покупатель просит искать дальше', async ({ page }) => {
  await page.goto('./?state=decision')
  await page.getByRole('button', { name: 'Искать дальше' }).click()
  await expect(
    page.getByRole('heading', { name: 'Подбираем товары: готово 9 из 10' }),
  ).toBeVisible()
})

test('анимация стоит, пока нужно действие покупателя', async ({ page }) => {
  const playState = () =>
    page
      .locator('[aria-current="step"] [data-pipe]')
      .first()
      .evaluate((pipe) => getComputedStyle(pipe).animationPlayState.split(', ')[0])
  await page.goto('./?state=matching')
  expect(await playState()).toBe('running')
  await page.goto('./?state=decision')
  expect(await playState()).toBe('paused')
})

test('идущий этап анимирован, но не при отключённых в системе анимациях', async ({ page }) => {
  const animation = () =>
    page
      .locator('[aria-current="step"] [data-pipe]')
      .evaluate((pipe) => getComputedStyle(pipe).animationName)
  await page.goto('./')
  expect(await animation()).not.toBe('none')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  expect(await animation()).toBe('none')
})

test.describe('заполнение шкалы', () => {
  // Эти тесты читают кадры анимации и зависят от скорости машины, поэтому в CI их повторяем.
  test.describe.configure({ retries: process.env.CI ? 2 : 0 })

  for (const start of ['matching', 'decision']) {
    test(`из состояния ${start} отрезки шкалы заполняются по очереди, оплата последней`, async ({
      page,
    }) => {
      await page.goto(`./?state=${start}`)
      const frames = await page.evaluate(async () => {
        const pipes = [...document.querySelectorAll('[data-pipe]')]
        const read = () => ({
          // Доля заполнения каждого отрезка: 0 — пусто, 1 — заполнен.
          fills: pipes.map((pipe) => new DOMMatrix(getComputedStyle(pipe, '::before').transform).a),
          paymentIsOn: getComputedStyle(pipes[4]!).backgroundImage !== 'none',
        })
        const accept = [...document.querySelectorAll('button')].find((b) =>
          b.textContent?.includes('Оформить'),
        )
        accept?.click()
        const result: ReturnType<typeof read>[] = []
        const until = performance.now() + 2500
        while (performance.now() < until) {
          await new Promise(requestAnimationFrame)
          result.push(read())
        }
        return result
      })

      const moving = frames.map(({ fills }) => fills.filter((fill) => fill > 0 && fill < 1).length)
      expect(Math.max(...moving)).toBe(1)
      for (const { fills, paymentIsOn } of frames) {
        if (paymentIsOn) expect(fills.slice(0, 4)).toEqual([1, 1, 1, 1])
      }
      expect(frames.at(-1)).toEqual({ fills: [1, 1, 1, 1, 0], paymentIsOn: true })
    })
  }
})

test('до подбора нет ни суммы, ни счёта', async ({ page }) => {
  await page.goto('./?state=received')
  await expect(page.getByRole('heading', { name: /Заявка получена/ })).toBeVisible()
  await expect(page.locator('main')).not.toContainText('₽')
  await expect(page.getByRole('link', { name: 'Скачать счёт' })).toHaveCount(0)
})

for (const { id, label } of SCENARIOS) {
  for (const width of [360, 768, 1440]) {
    test(`«${label}», ${width}px: доступность и отсутствие горизонтальной прокрутки`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 900 })
      await page.goto(`./?state=${id}`)
      await expect(page.getByRole('table')).toBeVisible()
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      )
      expect(overflow).toBe(0)
      const { violations } = await new AxeBuilder({ page }).analyze()
      expect(violations.map(({ id, nodes }) => `${id}: ${nodes[0]?.html}`)).toEqual([])
    })
  }
}
