import { expect, test } from "@playwright/test";

test("creator portal does not expose a submission form for an absent token", async ({ page }) => {
  await page.goto("/creator.html");
  await expect(page.getByRole("heading", { name: "Submit your deliverable." })).toBeVisible();
  await expect(page.getByRole("alert")).toContainText("invitation is missing or invalid");
  await expect(page.getByRole("button", { name: /Send deliverable/ })).toHaveCount(0);
});

test("creator portal strips an invitation token from the URL before making a request", async ({ page }) => {
  await page.route("**/functions/v1/creator-portal", (route) => route.fulfill({
    status: 404,
    contentType: "application/json",
    body: JSON.stringify({ error: "This invitation is invalid, expired or revoked." }),
  }));
  await page.goto("/creator.html#" + "a".repeat(64));
  await expect(page).toHaveURL(/\/creator\.html$/);
  await expect(page.getByRole("alert")).toContainText("invalid, expired or revoked");
});


test("creator can view a scoped deliverable and submit a cloud link", async ({ page }) => {
  const token = "b".repeat(64);
  await page.route("**/functions/v1/creator-portal", async (route) => {
    const request = route.request().postDataJSON() as {
      action: string;
      token: string;
      creatorName?: string;
      fileUrl?: string;
      rightsAcknowledged?: boolean;
    };
    expect(request.token).toBe(token);
    if (request.action === "preview") {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          campaignName: "Spring launch",
          slot: {
            name: "Founder voiceover",
            kind: "audio",
            requiredCount: 1,
            targetIntegratedLufs: -14,
            maxSamplePeakDbfs: -1,
          },
        }),
      });
      return;
    }
    expect(request.creatorName).toBe("Test Creator");
    expect(request.fileUrl).toBe("https://drive.google.com/file/d/example");
    expect(request.rightsAcknowledged).toBe(true);
    await route.fulfill({
      status: 201,
      contentType: "application/json",
      body: JSON.stringify({
        submissionId: "12345678-1234-1234-1234-123456789abc",
        status: "submitted",
        rightsRecord: "pending",
        message: "Submission received. The campaign owner will review it.",
      }),
    });
  });

  await page.goto("/creator.html#" + token);
  await expect(page).toHaveURL(/\/creator\.html$/);
  await expect(page.getByRole("heading", { name: "Founder voiceover" })).toBeVisible();
  await expect(page.getByText("Spring launch")).toBeVisible();
  await expect(page.getByText("-14 LUFS")).toBeVisible();
  await page.getByLabel("Your name / creator handle").fill("Test Creator");
  await page.getByLabel("Cloud file link").fill("https://drive.google.com/file/d/example");
  await page.locator('input[name="rightsAcknowledged"]').check();
  await page.getByRole("button", { name: /Send deliverable/ }).click();
  await expect(page.getByRole("heading", { name: "Submission received." })).toBeVisible();
  await expect(page.getByText(/Receipt 12345678/)).toBeVisible();
});
