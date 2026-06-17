// E2E smoke: counter can mark a future workday as blocked; account manager sees it grayed.

import { test, expect } from "@playwright/test";

test("counter: block a date, account manager sees it grayed", async ({ browser }) => {
  // 1. Counter blocks a date
  const counterCtx = await browser.newContext();
  const counterPage = await counterCtx.newPage();
  await counterPage.goto("/login?callbackUrl=/counter/blocked-dates");
  await counterPage.getByLabel("工号").fill("10001");
  await counterPage.getByLabel("密码").fill("counter123");
  await counterPage.getByRole("button", { name: "登录" }).click();
  await counterPage.goto("/counter/blocked-dates");
  await counterPage.getByLabel("原因").fill("E2E 测试");
  await counterPage.getByRole("button", { name: "添加" }).click();
  await expect(counterPage.getByText("E2E 测试").first()).toBeVisible();

  // 2. Account manager sees the blocked date as grayed
  const mgrCtx = await browser.newContext();
  const mgrPage = await mgrCtx.newPage();
  await mgrPage.goto("/login?callbackUrl=/app");
  await mgrPage.getByLabel("工号").fill("20001");
  await mgrPage.getByLabel("密码").fill("manager123");
  await mgrPage.getByRole("button", { name: "登录" }).click();
  await mgrPage.goto("/app");
  await expect(mgrPage.locator("[title*='E2E 测试']").first()).toBeVisible();
});
