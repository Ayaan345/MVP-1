import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";

test("loads a brief, maps a delivered caption and exports the audit", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Load example brief" }).click();
  await expect(page.locator(".slot-editor")).toHaveCount(5);

  await page.getByTestId("asset-file-input").setInputFiles({
    name: "captions.srt",
    mimeType: "application/x-subrip",
    buffer: Buffer.from("1\n00:00:00,000 --> 00:00:02,000\nA sample caption\n"),
  });

  await expect(page.getByText("captions.srt", { exact: true })).toBeVisible();
  await page.getByLabel("Assign captions.srt to a deliverable slot").selectOption({ label: "Caption file" });
  await page.getByRole("button", { name: /Run package audit/ }).click();

  await expect(page.getByRole("heading", { name: "Audit findings" })).toBeVisible();
  await expect(page.getByText("Blocking issues found")).toBeVisible();

  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: "Export CSV" }).click(),
  ]);
  expect(download.suggestedFilename()).toContain("-audit.csv");
});

test("reads real image dimensions inside the MediaInfo worker", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Load example brief" }).click();
  await page.getByRole("button", { name: /Add deliverable/ }).click();
  await page.getByLabel("Deliverable name 6").fill("Image proof");
  await page.getByLabel("Media kind 6").selectOption("image");

  await page.getByTestId("asset-file-input").setInputFiles({
    name: "proof.png",
    mimeType: "image/png",
    buffer: Buffer.from(
      "iVBORw0KGgoAAAANSUhEUgAAABAAAAAJCAYAAAA7KqwyAAAAFklEQVR42mO4FGXznxLMMGrAqAFADAA+nloAjZFPAgAAAABJRU5ErkJggg==",
      "base64",
    ),
  });

  await expect(page.getByText("16 × 9", { exact: true })).toBeVisible({ timeout: 30000 });
  await expect(page.getByText("Inspected", { exact: true })).toBeVisible();
});

test("reads H.264 video metadata from a real MP4 in the MediaInfo worker", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Load example brief" }).click();
  await page.getByRole("button", { name: /Add deliverable/ }).click();
  await page.getByLabel("Deliverable name 6").fill("Video proof");
  await page.getByLabel("Media kind 6").selectOption("video");

  const fixture = readFileSync(new URL("../fixtures/h264-24fps.mp4", import.meta.url));
  await page.getByTestId("asset-file-input").setInputFiles({
    name: "reelmanifest-fixture.mp4",
    mimeType: "video/mp4",
    buffer: fixture,
  });

  await expect(page.getByText("160 × 90", { exact: true })).toBeVisible({ timeout: 30000 });
  await expect(page.getByText(/24\.00 fps/)).toBeVisible();
  await expect(page.getByText(/1\.00 s/)).toBeVisible();
  await expect(page.getByText(/avc1|H\.264/i)).toBeVisible();
});

test("cancels a stalled metadata inspection without adding the unfinished file", async ({ page }) => {
  await page.addInitScript(() => {
    const NativeWorker = window.Worker;
    window.Worker = class extends NativeWorker {
      postMessage(_message: unknown, _options?: Transferable[] | StructuredSerializeOptions): void {
        // Intentionally hold the metadata request so the cancel path can be exercised.
      }
    };
  });

  await page.goto("/");
  const fixture = readFileSync(new URL("../fixtures/h264-24fps.mp4", import.meta.url));
  await page.getByTestId("asset-file-input").setInputFiles({
    name: "cancelled-reel.mp4",
    mimeType: "video/mp4",
    buffer: fixture,
  });

  await expect(page.getByRole("status")).toContainText("Inspecting cancelled-reel.mp4 locally");
  await page.getByRole("button", { name: "Cancel inspection" }).click();
  await expect(page.getByRole("alert")).toContainText("Inspection cancelled");
  await expect(page.getByText("No files in this package yet.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Cancel inspection" })).toHaveCount(0);
});

test("shows a useful empty state and works at a mobile viewport", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "The brief", exact: true })).toBeVisible();
  await expect(page.getByText("No files in this package yet.")).toBeVisible();
  await page.getByRole("button", { name: "Load example brief" }).click();
  await page.getByRole("button", { name: /Run package audit/ }).click();
  await expect(page.getByRole("heading", { name: "Audit findings" })).toBeVisible();
  const horizontalOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  expect(horizontalOverflow).toBe(false);
});
