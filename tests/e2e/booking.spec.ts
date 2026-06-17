// E2E smoke: account-manager can book an AM slot on a future workday.
// Requires: dev server running on :3000, fresh seed.

import { test, expect } from "@playwright/test";

test("account manager: book AM, see it in my-appointments", async ({ page }) => {
  await page.goto("/login?callbackUrl=/app");
  await page.getByLabel("工号").fill("20001");
  await page.getByLabel("密码").fill("manager123");
  await page.getByRole("button", { name: "登录" }).click();
  await expect(page).toHaveURL(/\/app/);

  // Click any selectable day cell
  const firstSelectable = page.locator("button:not([disabled])", { has: page.locator("text=可预约") }).first();
  await firstSelectable.click();

  // BookingDialog opens
  await expect(page.getByText("新建预约")).toBeVisible();
  await page.getByLabel("公司名称").fill("Playwright Test Co");
  await page.getByRole("button", { name: "确认预约" }).click();

  // Dialog closes
  await expect(page.getByText("新建预约")).toBeHidden();

  // My appointments page shows the new row
  await page.goto("/app/my-appointments");
  await expect(page.getByText("Playwright Test Co")).toBeVisible();
});
