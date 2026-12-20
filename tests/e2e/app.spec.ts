import { readFile } from "node:fs/promises";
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
  const externalRequests: string[] = [];
  page.on("request", (request) => {
    const url = new URL(request.url());
    const isNetworkRequest = url.protocol === "http:" || url.protocol === "https:";
    const isLocalOrigin = url.hostname === "127.0.0.1" || url.hostname === "localhost";
    if (isNetworkRequest && !isLocalOrigin) {
      externalRequests.push(request.url());
    }
  });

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
  expect(externalRequests).toEqual([]);
});

test("reads H.264 video metadata from a real MP4 in the MediaInfo worker", async ({ page }) => {
  const fixture = await readFile(
    new URL("../fixtures/reelmanifest-24fps-h264.mp4", import.meta.url),
  );

  await page.goto("/");
  await page.getByRole("button", { name: "Load example brief" }).click();
  await page.getByRole("button", { name: /Add deliverable/ }).click();
  await page.getByLabel("Deliverable name 6").fill("Video proof");
  await page.getByLabel("Media kind 6").selectOption("video");

  await page.getByTestId("asset-file-input").setInputFiles({
    name: "reelmanifest-24fps-h264.mp4",
    mimeType: "video/mp4",
    buffer: fixture,
  });

  await expect(page.getByText("160 × 90", { exact: true })).toBeVisible({ timeout: 30000 });
  await expect(page.getByText(/24\.00 fps/)).toBeVisible();
  await expect(page.getByText(/1\.00 s/)).toBeVisible();
  await expect(page.getByText(/AVC|avc1|H\.264/i)).toBeVisible();
});

test("marks unsupported file types for review instead of calling them inspected", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Load example brief" }).click();
  await page.getByRole("button", { name: /Add deliverable/ }).click();
  await page.getByLabel("Deliverable name 6").fill("Archive handoff");
  await page.getByLabel("Media kind 6").selectOption("other");

  await page.getByTestId("asset-file-input").setInputFiles({
    name: "handoff.zip",
    mimeType: "application/zip",
    buffer: Buffer.from("not a real archive; metadata inspection is unsupported"),
  });

  await expect(page.getByText("Unsupported file type", { exact: true })).toBeVisible();
  await page.getByLabel("Assign handoff.zip to a deliverable slot").selectOption({ label: "Archive handoff" });
  await page.getByRole("button", { name: /Run package audit/ }).click();
  await expect(page.getByText("Blocking issues found")).toBeVisible();
  await expect(page.getByText(/outside the supported media inspection formats/)).toBeVisible();
});

test("rejects malformed imports without replacing the active campaign", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Load example brief" }).click();

  await page.getByLabel("Import campaign manifest").setInputFiles({
    name: "invalid-manifest.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify({
      version: 9,
      name: "Should not replace active campaign",
      slots: [],
    })),
  });

  await expect(page.getByRole("alert")).toContainText("Only manifest version 1 is supported");
  await expect(page.locator("#campaign-name")).toHaveValue("Northstar — spring UGC drop");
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
