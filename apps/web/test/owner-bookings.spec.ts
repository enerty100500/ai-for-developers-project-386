import { expect, test } from "@playwright/test";

test("the owner sees the meeting that a guest booked from the catalog", async ({ page }) => {
  const title = "Обсуждение проекта";
  const guestName = "Анна Петрова";
  const guestEmail = "anna@example.com";
  const comment = "Поговорим о запуске";

  await page.goto("/owner");
  await page.getByLabel("Идентификатор").fill("project-review");
  await page.getByLabel("Название").fill(title);
  await page.getByLabel("Описание").fill("Встреча на полчаса");
  await page.getByLabel("Длительность (минуты)").fill("30");
  await page.getByRole("button", { name: "Создать тип встречи" }).click();
  await expect(page.getByText(`Тип встречи «${title}» создан.`)).toBeVisible();

  await page.goto("/");
  await page.getByRole("link", { name: "Записаться" }).click();
  await page.getByRole("button", { name: `Выбрать тип встречи: ${title}` }).click();

  const dates = page.getByRole("combobox", { name: "Дата встречи" });
  // Skip the first available date to give the booking time to complete even near a slot boundary.
  const futureDate = dates.locator("option:enabled:not([value=''])").nth(1);
  const date = (await futureDate.getAttribute("value"))!;
  await dates.selectOption(date);
  const [year, month, day] = date.split("-");
  const availableTimes = page.getByRole("group", { name: "Свободное время" });
  await availableTimes.getByRole("radio", { name: "09:00–09:30" }).check();

  const confirmation = page.getByRole("form", { name: "Подтверждение записи" });
  await confirmation.getByLabel("Имя").fill(guestName);
  await confirmation.getByLabel("Email").fill(guestEmail);
  await confirmation.getByLabel("Комментарий (необязательно)").fill(comment);
  await confirmation.getByRole("button", { name: "Подтвердить запись" }).click();
  await expect(page.getByRole("heading", { name: "Запись подтверждена" })).toBeVisible();

  await page.goto("/owner");
  const bookings = page.getByRole("region", { name: "Предстоящие записи" });
  const booking = bookings.getByRole("listitem").filter({ hasText: title });
  await expect(booking).toHaveCount(1);
  await expect(booking.getByText(`${day}.${month}.${year}, 09:00–09:30 МСК`)).toBeVisible();
  await expect(booking.getByText(guestName)).toBeVisible();
  await expect(booking.getByText(guestEmail)).toBeVisible();
  await expect(booking.getByText(comment)).toBeVisible();
});
