// E2E smoke: admin can create a branch and a user, see them in the lists.

import { test, expect } from "@playwright/test";

test("admin: create branch and user", async ({ page }) => {
  await page.goto("/login?callbackUrl=/admin");
  await page.getByLabel("工号").fill("admin");
  await page.getByLabel("密码").fill("admin123");
  await page.getByRole("button", { name: "登录" }).click();
  await expect(page).toHaveURL(/\/admin/);

  // Branches
  await page.goto("/admin/branches");
  await page.getByLabel("名称").fill("E2E 测试网点");
  await page.getByRole("button", { name: "添加" }).click();
  await expect(page.getByText("E2E 测试网点")).toBeVisible();

  // Users
  await page.goto("/admin/users");
  await page.getByLabel("工号").fill("99999");
  await page.getByLabel("姓名").fill("E2E 客户经理");
  await page.getByLabel("密码").fill("password123");
  await page.getByRole("button", { name: "添加" }).click();
  await expect(page.getByText("99999")).toBeVisible();
});
