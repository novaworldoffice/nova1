import { test, expect } from "@playwright/test";

// The store opens in Persian by default; these journeys assert the English copy.
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("nova.language", "en"));
});

test("homepage → collection → product → bag → checkout → admin tracking", async ({ page }) => {
  await page.goto("/");

  await page.locator(".categories").getByRole("link", { name: "Gaming" }).click();
  await expect(page.getByRole("heading", { name: "Gaming", exact: true })).toBeVisible();

  const card = page.locator(".card").filter({
    has: page.getByRole("heading", { name: "Portal 2", exact: true })
  });

  await card.getByRole("heading", { name: "Portal 2" }).getByRole("link").click();

  await expect(page.locator("h1")).toHaveText("Portal 2");

  await page.getByRole("button", { name: "Add to bag", exact: true }).click();
  await page.getByRole("button", { name: "Open bag", exact: true }).click();

  await page.getByRole("dialog").getByRole("link", {
    name: "Open shopping bag"
  }).click();

  await expect(page.locator("h1")).toHaveText("Your shopping bag");

  await page.getByLabel("Promotion code").fill("NOVA10");
  await page.getByRole("button", { name: "Apply code" }).click();

  // Portal 2: 2,867,000 Toman - 10% discount + free digital shipping.
  await expect(page.locator(".summary .fact").last()).toContainText("2,580,300 Toman");

  await page.getByRole("link", { name: "Continue to checkout" }).click();

  await page.getByLabel("Demo customer name").fill("Journey Tester");
  await page.getByRole("button", { name: "Continue", exact: true }).click();

  await page.getByLabel("Fictional shipping address").fill(
    "42 Test Avenue, Demo City"
  );
  await page.getByRole("button", { name: "Continue", exact: true }).click();

  await expect(page.locator("main")).toContainText("Digital demo delivery");
  await page.getByRole("button", { name: "Continue", exact: true }).click();

  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Continue", exact: true }).click();

  await page.getByRole("button", { name: "Place demo order" }).click();

  await expect(page.locator("h1")).toHaveText(/^Order NV-/);
  await expect(page.locator("main")).toContainText("Total 2,580,300 Toman");
  await expect(page.locator("main")).toContainText("No payment was collected");

  const orderId = (await page.locator("h1").innerText()).replace(/^Order /, "");

  await page.getByRole("link", { name: "NOVA Admin", exact: true }).click();
  await page.getByRole("button", { name: "Orders", exact: true }).click();

  const orderRow = page.locator(".fact").filter({
    has: page.getByRole("link", { name: orderId, exact: true })
  });

  await orderRow.getByLabel("Status").selectOption("Shipped");
  await orderRow.getByRole("link", { name: orderId }).click();

  await expect(page.locator(".receipt .pill")).toHaveText("Shipped");

  // Verify persistence, not just the current React render.
  await page.reload();
  await expect(page.locator(".receipt .pill")).toHaveText("Shipped");
});

test("admin → create → edit → search storefront → delete", async ({ page }) => {
  await page.goto("/#/admin");

  await page.getByRole("button", { name: "Products", exact: true }).click();
  await page.getByRole("button", { name: "Add product", exact: true }).click();

  let dialog = page.getByRole("dialog");

  await dialog.getByLabel("Product name").fill("NOVA Studio Test Lamp");
  await dialog.getByLabel("Brand", { exact: true }).fill("NOVA Studio");
  await dialog.getByLabel("Collection").fill("Lifestyle");
  await dialog.getByLabel("Price (Toman)", { exact: true }).fill("4990000");
  await dialog.getByLabel("Previous price (Toman)", { exact: true }).fill("5990000");
  await dialog.getByLabel("Stock", { exact: true }).fill("8");
  await dialog.getByLabel("Description").fill(
    "A sample lamp created during the inventory workflow test."
  );

  await dialog.getByRole("button", { name: "Save product" }).click();

  let row = page.locator(".adminline").filter({ hasText: "NOVA Studio Test Lamp" });
  await expect(row).toContainText("4,990,000 Toman");

  await row.getByRole("button", { name: "Edit NOVA Studio Test Lamp", exact: true }).click();
  dialog = page.getByRole("dialog");
  await dialog.getByLabel("Price (Toman)", { exact: true }).fill("4490000");
  await dialog.getByRole("button", { name: "Save product" }).click();

  await expect(row).toContainText("4,490,000 Toman");

  const search = page.getByRole("textbox", { name: "Search the collection" });
  await search.fill("NOVA Studio Test Lamp");
  await search.press("Enter");

  const listing = page.locator("main .card");
  await expect(listing).toHaveCount(1);
  await expect(listing).toContainText("NOVA Studio Test Lamp");
  await expect(listing).toContainText("4,490,000 Toman");

  await page.getByRole("link", { name: "NOVA Admin", exact: true }).click();
  await page.getByRole("button", { name: "Products", exact: true }).click();

  row = page.locator(".adminline").filter({ hasText: "NOVA Studio Test Lamp" });
  await row.getByRole("button", { name: "Delete NOVA Studio Test Lamp", exact: true }).click();
  await page.getByRole("dialog").getByRole("button", {
    name: "Confirm deletion"
  }).click();

  await expect(row).toHaveCount(0);
});

test("direct product link survives refresh; unknown page has a recovery link", async ({ page }) => {
  await page.goto("/#/p/game-620");
  await expect(page.locator("h1")).toHaveText("Portal 2");

  await page.reload();
  await expect(page.locator("h1")).toHaveText("Portal 2");

  await page.goto("/#/nothing-here");
  await expect(page.getByRole("link", { name: "Return to the shop" })).toBeVisible();
});
