import { test, expect } from '@playwright/test';

test('открытие модалки и отправка формы (квиз)', async ({ page }) => {
  // 1. Десктопный размер окна
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/');

  // 2. Скролл, чтобы появилась плавающая кнопка
  await page.evaluate(() => window.scrollTo(0, 800));
  await page.waitForTimeout(600);

  // 3. Клик по плавающей кнопке (ищем по классу, который не зависит от A/B теста)
  const orderButton = page.locator('button.floating-cta');
  await orderButton.waitFor({ state: 'visible' });
  await orderButton.click({ force: true });

  // 4. Ждем модалку
  const modal = page.getByTestId('order-modal');
  await expect(modal).toBeVisible({ timeout: 10000 });

  // 5. Проходим шаги квиза
  // Шаг 1: Тип мероприятия
  await modal.locator('button[class*="text-left"]').first().click();
  await page.waitForTimeout(400);

  // Шаг 2: Дата (выбираем "Дата еще не выбрана" и жмем Далее)
  await modal.getByText('Дата еще не выбрана').click();
  await page.waitForTimeout(200);
  await modal.getByRole('button', { name: 'Далее' }).click();
  await page.waitForTimeout(400);

  // Шаг 3: Гости
  await modal.locator('button[class*="text-left"]').first().click();
  await page.waitForTimeout(400);

  // Шаг 4: Аудитория
  await modal.locator('button[class*="text-left"]').first().click();
  await page.waitForTimeout(400);

  // Шаг 5: Площадка (выбираем "На природе", чтобы не было вопроса про окна)
  await modal.getByText('На природе / на открытой площадке').click();
  await page.waitForTimeout(400);

  // 6. Заполняем контакты
  await page.waitForTimeout(400);
  await modal.getByPlaceholder('Ваше имя').fill('Тест');
  
  // Телефон с маской
  await modal.getByPlaceholder('+7 (999) 123-45-67').fill('+79991234567');
  
  // Ставим галочку согласия
  await modal.locator('input[type="checkbox"]').check();

  // 7. Ждем, пока кнопка отправки станет активной, и кликаем
  const submitButton = modal.getByRole('button', { name: /Отправить заявку/i });
  await expect(submitButton).toBeEnabled();
  
  // Перехватываем ответ API, чтобы увидеть статус
  const apiResponsePromise = page.waitForResponse(
    (response) => response.url().includes('/api/leads') && response.request().method() === 'POST'
  );
  
  await submitButton.click();

  const apiResponse = await apiResponsePromise;
  expect(apiResponse.status()).toBe(200);

  // 8. Проверяем успех
  await expect(page.getByText('Заявка отправлена!')).toBeVisible({ timeout: 10000 });
});