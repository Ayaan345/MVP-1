import { expect, test } from "@playwright/test";

test("creator portal does not expose a submission form for an absent token", async ({ page }) => {
  await page.goto("/creator.html");
  await expect(page.getByRole("heading", { name: "Submit your deliverable." })).toBeVisible();
  await expect(page.getByRole("alert")).toContainText("invitation is missing or invalid");
  await expect(page.getByRole("button", { name: /Send deliverable/ })).toHaveCount(0);
});

test("creator portal strips an invitation token from the URL before making a request", async ({ page }) => {
  await page.route("**/functions/v1/creator-portal", (route) => route.abort());
  await page.goto("/creator.html#" + "a".repeat(64));
  await expect(page).toHaveURL(/\/creator\.html$/);
  await expect(page.getByRole("alert")).toContainText("could not be checked");
});
