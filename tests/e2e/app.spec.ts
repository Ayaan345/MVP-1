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
    buffer: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAABAAAAAJCAYAAAA7KqwyAAAAFklEQVR42mO4FGXznxLMMGrAqAFADAA+nloAjZFPAgAAAABJRU5ErkJggg==", "base64"),
  });

  await expect(page.getByText("16 × 9", { exact: true })).toBeVisible({ timeout: 30000 });
  await expect(page.getByText("Inspected", { exact: true })).toBeVisible();
});

test("reads H.264 video metadata from a real MP4 in the MediaInfo worker", async ({ page }) => {
  page.on("console", (message) => {
    if (message.text().includes("ReelManifest MediaInfo frame-rate diagnostics")) {
      console.log(message.text());
    }
  });
  await page.goto("/");
  await page.getByRole("button", { name: "Load example brief" }).click();
  await page.getByRole("button", { name: /Add deliverable/ }).click();
  await page.getByLabel("Deliverable name 6").fill("Video proof");
  await page.getByLabel("Media kind 6").selectOption("video");

  await page.getByTestId("asset-file-input").setInputFiles({
    name: "reelmanifest-fixture.mp4",
    mimeType: "video/mp4",
    buffer: Buffer.from("AAAAIGZ0eXBpc29tAAACAGlzb21pc28yYXZjMW1wNDEAAAOCbW9vdgAAAGxtdmhkAAAAAAAAAAAAAAAAAAAD6AAAA+gAAQAAAQAAAAAAAAAAAAAAAAEAAAAAAAAAAAAAAAAAAAABAAAAAAAAAAAAAAAAAABAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAgAAAq10cmFrAAAAXHRraGQAAAADAAAAAAAAAAAAAAABAAAAAAAAA+gAAAAAAAAAAAAAAAAAAAAAAAEAAAAAAAAAAAAAAAAAAAABAAAAAAAAAAAAAAAAAABAAAAAAUAAAAC0AAAAAAAkZWR0cwAAABxlbHN0AAAAAAAAAAEAAAPoAAAAAAABAAAAAAIlbWRpYQAAACBtZGhkAAAAAAAAAAAAAAAAAAAwAAAAMABVxAAAAAAALWhkbHIAAAAAAAAAAHZpZGUAAAAAAAAAAAAAAABWaWRlb0hhbmRsZXIAAAAB0G1pbmYAAAAUdm1oZAAAAAEAAAAAAAAAAAAAACRkaW5mAAAAHGRyZWYAAAAAAAAAAQAAAAx1cmwgAAAAAQAAAZBzdGJsAAAAuHN0c2QAAAAAAAAAAQAAAKhhdmMxAAAAAAAAAAEAAAAAAAAAAAAAAAAAAAAAAUAAtABIAAAASAAAAAAAAAABFUxhdmM2MS4xOS4xMDEgbGlibXgyNjNAAAAAAAAAAAAAAAGP//AAAALmF2Y0MBQsAM/+EAF2dCwAzaBQZ+fARAAAADAEAAAAwjxQqoAQAEaM4PyAAAABBwYXNwAAAAAQAAAAEAAAAUYnRydAAAAAAAADO4AAAAAAAAABhzdHRzAAAAAAAAAAEAAAAYAAACAAAAABRzdHNzAAAAAAAAAAEAAAABAAAAHHN0c2MAAAAAAAAAAQAAAAEAAAAYAAAAAQAAAHRzdHN6AAAAAAAAAAAAAAAYAAADaQAAACIAAAAiAAAAIgAAACIAAAAiAAAAIgAAACIAAAAAAAAiAAAAIgAAACIAAAAiAAAAIgAAACIAAAAiAAAAIgAAACIAAAAiAAAAFHN0Y28AAAAAAAAAAQAAA7IAAABhdWR0YQAAAFltZXRhAAAAAAAAACFoZGxyAAAAAAAAAABtZGlyYXBwbAAAAAAAAAAAAAAAACxpbHN0AAAAJKl0b28AAAAcZGF0YQAAAAEAAAAATGF2ZjYxLjcuMTAzAAAACGZyZWUAAAZ/bWRhdAAAAl0GBf//WdxF6b3m2Ui3lizYINkj7u94MjY0IC0gY29yZSAxNjQgcjMxMDggMzFlMTlmOSAtIEguMjY0L01QRUctNCBBVkMgY29kZWMgLSBDb3B5bGVmdCAyMDAzLTIwMjMgLSBodHRwOi8vd3d3LnZpZGVvbGFuLm9yZy94MjY0Lmh0bWwgLSBvcHRpb25zOiBjYWJhYz0wIHJlZj0xIGRlYmxvY2s9MDowOjAgYW5hbHlzZT0wOjAgbWU9ZGlhIHN1Ym1lPTAgcHN5PTEgcHN5X3JkPTEuMDA6MC4wMCBtaXhlZF9yZWY9MCBtZV9yYW5nZT0xNiBjaHJvbWFfbWU9MSB0cmVsbGlzPTAgOHg4ZGN0PTAgY3FtPTAgZGVhZHpvbmU9MjEsMTEgZmFzdF9wc2tpcD0xIGNocm9tYV9xcF9vZmZzZXQ9MCB0aHJlYWRzPTMgbG9va2FoZWFkX3RocmVhZHM9MyBzbGljZWRfdGhyZWFkcz0xIHNsaWNlcz0zIG5yPTAgZGVjaW1hdGU9MSBpbnRlcmxhY2VkPTAgYmx1cmF5X2NvbXBhdD0wIGNvbnN0cmFpbmVkX2ludHJhPTAgYmZyYW1lcz0wIHdlaWdodHA9MCBrZXlpbnQ9MjUwIGtleWludF9taW49MjQgc2NlbmVjdXQ9MCBpbnRyYV9yZWZyZXNoPTAgcmM9Y3JmIG1idHJlZT0wIGNyZj0yMy4wIHFjb21wPTAuNjAgcXBtaW49MCBxcG1heD02OSBxcHN0ZXA9NCBpcF9yYXRpbz0xLjQwIGFxPTAAgAAAAFNliIQ6EYoAAhjxwABA9jgACHlJycnJycnJycnJycnJycnJycnJ1111111111111111111111111111111111111111111111111111111111114AAAAFRlAoiIQ6EYoAAhjxwABA9jgACHlJycnJycnJycnJycnJycnJ1111111111111111111111111111111111111111111111111111111111114AAABVZQFCIhDoRigACGPHAAED2OAAIeUnJycnJycnJycnJycnJycnXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXgAAAAAZBmiAqgKMAAAAIQQKJogKoCjAAAAAIQQFCaICqAowAAAAGQZpALoCjAAAACEECiaQC6AowAAAACEEBQmkAugKMAAAABkGaYC6AowAAAAhBAommAugKMAAAAAhBAUJpgLoCjAAAAAZBmoAugKMAAAAIQQKJqALoCjAAAAAIQQFCagC6AowAAAAGQZqgLoCjAAAACEECiaoC6AowAAAACEEBQmqAugKMAAAABkGawC6AowAAAAhBAomsAugKMAAAAAhBAUJrALoCjAAAAAZBmuAugKMAAAAIQQKJrgLoCjAAAAAIQQFCa4C6AowAAAAGQZsAMoCjAAAACEECibADKAowAAAACEEBQmwAygKMAAAABkGbIDKAowAAAAhBAomyAygKMAAAAAhBAUJsgMoCjAAAAAZBm0AygKMAAAAIQQKJtAMoCjAAAAAIQQFCbQDKAowAAAAGQZtgMoCjAAAACEECibYDKAowAAAACEEBQm2AygKMAAAABkGbgDKAowAAAAhBAom4AygKMAAAAAhBAUJuAMoCjAAAAAZBm6AygKMAAAAIQQKJugMoCjAAAAAIQQFCboDKAowAAAAGQZvAMoCjAAAACEECibwDKAowAAAACEEBQm8AygKMAAAABkGb4DKAowAAAAhBAom+AygKMAAAAAhBAUJvgMoCjAAAAAZBmgAygKMAAAAIQQKJoAMoCjAAAAAIQQFCaADKAowAAAAGQZogMoCjAAAACEECiaIDKAowAAAACEEBQmiAygKMAAAABkGaQDKAowAAAAhBAomkAygKMAAAAAhBAUJpAMoCjAAAAAZBmmAygKMAAAAIQQKJpgMoCjAAAAAIQQFCaYDKAowAAAAGQZqAMoCjAAAACEECiagDKAowAAAACEEBQmoAygKMAAAABkGaoDKAowAAAAhBAomqAygKMAAAAAhBAUJqgMoCjAAAAAZBmsAygKMAAAAIQQKJrAMoCjAAAAAIQQFCawDKAowAAAAGQZrgMoCjAAAACEECia4DKAowAAAACEEBQmuAygKM", "base64"),
  });

  await expect(page.getByText("320 × 180", { exact: true })).toBeVisible({ timeout: 30000 });
  await expect(page.getByText(/24\.00 fps/)).toBeVisible();
  await expect(page.getByText(/1\.00 s/)).toBeVisible();
  await expect(page.getByText(/avc1|H\.264/i)).toBeVisible();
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