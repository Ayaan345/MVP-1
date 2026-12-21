import { expect, test } from "@playwright/test";

test.describe("public pricing and legal pages", () => {
  test("pricing distinguishes the pilot from unavailable subscriptions", async ({ page }) => {
    await page.goto("/pricing.html");
    await expect(page.getByRole("heading", { name: /clear scope/i })).toBeVisible();
    await expect(page.getByText("$29", { exact: false }).first()).toBeVisible();
    await expect(page.getByText(/does not collect payments/i)).toBeVisible();
    await expect(page.getByText(/no recurring charges or automatic renewal/i)).toBeVisible();
  });

  test("terms describe product limits and disclaimers", async ({ page }) => {
    await page.goto("/terms.html");
    await expect(page.getByRole("heading", { name: /terms of service/i })).toBeVisible();
    await expect(page.getByRole("heading", { name: /what the service does/i })).toBeVisible();
    await expect(page.getByText(/not a malware scanner/i)).toBeVisible();
    await expect(page.getByText(/mandatory consumer protections/i)).toBeVisible();
  });

  test("privacy page states the actual local-media and cloud-vault boundary", async ({ page }) => {
    await page.goto("/privacy.html");
    await expect(page.getByRole("heading", { name: /your files stay/i })).toBeVisible();
    await expect(page.getByText(/does not upload media bytes/i)).toBeVisible();
    await expect(page.getByText(/campaign name and validated delivery manifest/i)).toBeVisible();
    await expect(page.getByRole("link", { name: "Terms" }).first()).toHaveAttribute("href", "/terms.html");
  });

  test("refund page keeps mandatory rights and explains the non-checkout status", async ({ page }) => {
    await page.goto("/refunds.html");
    await expect(page.getByRole("heading", { name: /fair terms/i })).toBeVisible();
    await expect(page.getByText(/no payment is collected on this website/i)).toBeVisible();
    await expect(page.getByRole("heading", { name: /your statutory rights/i })).toBeVisible();
  });

  test("app footer links to every public policy page", async ({ page }) => {
    await page.goto("/");
    const footer = page.getByRole("contentinfo").last();
    await expect(footer.getByRole("link", { name: "Pricing" })).toHaveAttribute("href", "/pricing.html");
    await expect(footer.getByRole("link", { name: "Terms" })).toHaveAttribute("href", "/terms.html");
    await expect(footer.getByRole("link", { name: "Privacy" })).toHaveAttribute("href", "/privacy.html");
    await expect(footer.getByRole("link", { name: "Refunds" })).toHaveAttribute("href", "/refunds.html");
  });
  test("new account creation requires acknowledgement of the Terms and Privacy Policy", async ({ page }) => {
    await page.goto("/");
    const createAccountToggle = page.getByRole("button", { name: "Create an account" });
    await expect(createAccountToggle).toBeVisible();
    await createAccountToggle.click();

    const consent = page.getByRole("checkbox");
    await expect(consent).toBeVisible();
    await expect(page.getByRole("link", { name: "Terms of Service" })).toHaveAttribute("href", "/terms.html");
    await expect(page.getByRole("link", { name: "Privacy Policy" })).toHaveAttribute("href", "/privacy.html");
    await expect(page.getByRole("button", { name: "Create account" })).toBeDisabled();

    await consent.check();
    await expect(page.getByRole("button", { name: "Create account" })).toBeEnabled();
  });
});
