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
  await page.getByRole("button", { name: /Add deliverable/ }).click();
  await page.getByLabel("Deliverable name 1").fill("Archive handoff");
  await page.getByLabel("Media kind 1").selectOption("other");

  await page.getByTestId("asset-file-input").setInputFiles({
    name: "handoff.zip",
    mimeType: "application/zip",
    buffer: Buffer.from("not a real archive; metadata inspection is unsupported"),
  });

  await expect(page.getByText("Unsupported file type", { exact: true })).toBeVisible();
  await page.getByLabel("Assign handoff.zip to a deliverable slot").selectOption({ label: "Archive handoff" });
  await page.getByRole("button", { name: /Run package audit/ }).click();
  await expect(page.locator(".report-status strong")).toHaveText("Review required");
  await expect(page.locator(".finding-list").getByText(/outside the supported media inspection formats/)).toBeVisible();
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

test("keeps deliverable controls readable at mobile, tablet and desktop widths", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Load example brief" }).click();

  for (const width of [320, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    const layout = await page.evaluate(() => {
      const overlapPairs: string[] = [];
      const slotRows = Array.from(document.querySelectorAll<HTMLElement>(".slot-fields"));

      for (const [rowIndex, row] of slotRows.entries()) {
        const controls = Array.from(row.children).filter(
          (element): element is HTMLElement =>
            element instanceof HTMLElement && element.matches(".field, .remove-slot"),
        );

        for (let left = 0; left < controls.length; left += 1) {
          const first = controls[left];
          if (!first) continue;
          const firstRect = first.getBoundingClientRect();

          for (let right = left + 1; right < controls.length; right += 1) {
            const second = controls[right];
            if (!second) continue;
            const secondRect = second.getBoundingClientRect();
            const horizontalOverlap =
              Math.min(firstRect.right, secondRect.right) - Math.max(firstRect.left, secondRect.left);
            const verticalOverlap =
              Math.min(firstRect.bottom, secondRect.bottom) - Math.max(firstRect.top, secondRect.top);
            if (horizontalOverlap > 1 && verticalOverlap > 1) {
              overlapPairs.push("row " + rowIndex + ": control " + left + " overlaps control " + right);
            }
          }
        }
      }

      return {
        documentWidth: document.documentElement.scrollWidth,
        viewportWidth: window.innerWidth,
        overlapPairs,
      };
    });

    expect(layout.documentWidth, "horizontal page overflow at " + width + "px").toBeLessThanOrEqual(layout.viewportWidth);
    expect(layout.overlapPairs, "overlapping deliverable controls at " + width + "px").toEqual([]);
  }
});

test("exports and reimports a campaign manifest without losing constraints", async ({ page }, testInfo) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Load example brief" }).click();
  await page.locator("#campaign-name").fill("Preserved campaign / <draft>");

  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: "Export JSON" }).click(),
  ]);
  const manifestPath = testInfo.outputPath("campaign-manifest.json");
  await download.saveAs(manifestPath);

  await page.locator("#campaign-name").fill("Temporary edited name");
  await page.getByLabel("Import campaign manifest").setInputFiles(manifestPath);

  await expect(page.locator("#campaign-name")).toHaveValue("Preserved campaign / <draft>");
  await expect(page.locator(".slot-editor")).toHaveCount(5);
  await expect(page.getByLabel("Deliverable name 1")).toHaveValue("Hook 01 · clean vertical");
  await expect(page.getByLabel("Aspect ratio 1")).toHaveValue("9:16");
});

test("reads H.264 metadata from a MOV container in the MediaInfo worker", async ({ page }) => {
  const fixture = await readFile(
    new URL("../fixtures/reelmanifest-24fps-h264.mov", import.meta.url),
  );

  await page.goto("/");
  await page.getByRole("button", { name: "Load example brief" }).click();
  await page.getByRole("button", { name: /Add deliverable/ }).click();
  await page.getByLabel("Deliverable name 6").fill("MOV proof");
  await page.getByLabel("Media kind 6").selectOption("video");

  await page.getByTestId("asset-file-input").setInputFiles({
    name: "reelmanifest-24fps-h264.mov",
    mimeType: "video/quicktime",
    buffer: fixture,
  });

  await expect(page.getByText("160 × 90", { exact: true })).toBeVisible({ timeout: 30000 });
  await expect(page.getByText(/24\.00 fps/)).toBeVisible();
  await expect(page.getByText(/AVC|avc1|H\.264/i)).toBeVisible();
});

test("reads VP9 video metadata from a WebM file in the MediaInfo worker", async ({ page }) => {
  const fixture = await readFile(
    new URL("../fixtures/reelmanifest-24fps-vp9.webm", import.meta.url),
  );

  await page.goto("/");
  await page.getByRole("button", { name: "Load example brief" }).click();
  await page.getByRole("button", { name: /Add deliverable/ }).click();
  await page.getByLabel("Deliverable name 6").fill("WebM proof");
  await page.getByLabel("Media kind 6").selectOption("video");

  await page.getByTestId("asset-file-input").setInputFiles({
    name: "reelmanifest-24fps-vp9.webm",
    mimeType: "video/webm",
    buffer: fixture,
  });

  await expect(page.getByText("160 × 90", { exact: true })).toBeVisible({ timeout: 30000 });
  await expect(page.getByText(/24\.00 fps/)).toBeVisible();
  await expect(page.locator(".asset-table .asset-subline").filter({ hasText: /V_VP9|VP9|vp09/i })).toBeVisible();
});

test("reads MP3 codec, channel count and sample rate from an audio file", async ({ page }) => {
  const fixture = await readFile(
    new URL("../fixtures/reelmanifest-48khz-mono.mp3", import.meta.url),
  );

  await page.goto("/");
  await page.getByRole("button", { name: "Load example brief" }).click();
  await page.getByRole("button", { name: /Add deliverable/ }).click();
  await page.getByLabel("Deliverable name 6").fill("Audio proof");
  await page.getByLabel("Media kind 6").selectOption("audio");

  await page.getByTestId("asset-file-input").setInputFiles({
    name: "reelmanifest-48khz-mono.mp3",
    mimeType: "audio/mpeg",
    buffer: fixture,
  });

  await expect(page.locator(".asset-table .metadata-primary").filter({ hasText: /MP3|MPEG Audio/i })).toBeVisible({ timeout: 30000 });
  await expect(page.locator(".asset-table .asset-subline").filter({ hasText: /1 ch/ })).toBeVisible();
  await expect(page.locator(".asset-table .asset-subline").filter({ hasText: /48000 Hz/ })).toBeVisible();
});

test("rejects more than 500 files as one atomic batch", async ({ page }) => {
  await page.goto("/");
  const files = Array.from({ length: 501 }, (_, index) => ({
    name: "archive-" + index + ".zip",
    mimeType: "application/zip",
    buffer: Buffer.from("x"),
  }));

  await page.getByTestId("asset-file-input").setInputFiles(files);

  await expect(page.getByRole("alert")).toContainText("supports up to 500 files");
  await expect(page.getByText("No files in this package yet.")).toBeVisible();
  await expect(page.locator(".asset-table tbody tr")).toHaveCount(0);
});

test("supports keyboard-first access to the brief workflow", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "ReelManifest home" })).toBeFocused();

  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "Load example brief" })).toBeFocused();
  await page.keyboard.press("Enter");

  await expect(page.locator(".slot-editor")).toHaveCount(5);
  await expect(page.getByLabel("Deliverable name 1")).toBeVisible();
});

test("accepts the 500-file campaign limit and renders every inventory row", async ({ page }) => {
  await page.goto("/");
  const files = Array.from({ length: 500 }, (_, index) => ({
    name: "caption-" + String(index + 1).padStart(3, "0") + ".srt",
    mimeType: "application/x-subrip",
    buffer: Buffer.from("1\\n00:00:00,000 --> 00:00:01,000\\nCaption " + (index + 1) + "\\n"),
  }));

  await page.getByTestId("asset-file-input").setInputFiles(files);

  await expect(page.locator(".asset-table tbody tr")).toHaveCount(500, { timeout: 30000 });
  await expect(page.locator(".inventory-count")).toHaveText("500 files");
  await expect(page.getByText("caption-001.srt", { exact: true })).toBeVisible();
  await expect(page.getByText("caption-500.srt", { exact: true })).toBeVisible();
});


test("suggests a specific slot from filename evidence and requires human acceptance", async ({ page }) => {
  const fixture = await readFile(
    new URL("../fixtures/reelmanifest-24fps-h264.mp4", import.meta.url),
  );

  await page.goto("/");
  await page.getByRole("button", { name: "Load example brief" }).click();
  await page.getByTestId("asset-file-input").setInputFiles({
    name: "hook-01-clean-vertical.mp4",
    mimeType: "video/mp4",
    buffer: fixture,
  });

  const accept = page.getByRole("button", {
    name: "Accept suggested Hook 01 · clean vertical for hook-01-clean-vertical.mp4",
  });
  await expect(accept).toBeVisible({ timeout: 30000 });
  await expect(page.getByLabel("Assign hook-01-clean-vertical.mp4 to a deliverable slot"))
    .toHaveValue("");
  await accept.click();
  await expect(page.getByLabel("Assign hook-01-clean-vertical.mp4 to a deliverable slot"))
    .toHaveValue("hook-01");
});


test("shows a slot as blocked when its delivered file fails technical requirements", async ({ page }) => {
  const fixture = await readFile(
    new URL("../fixtures/reelmanifest-24fps-h264.mp4", import.meta.url),
  );

  await page.goto("/");
  await page.getByRole("button", { name: "Load example brief" }).click();
  await page.getByTestId("asset-file-input").setInputFiles({
    name: "hook-01-clean-vertical.mp4",
    mimeType: "video/mp4",
    buffer: fixture,
  });

  const assignment = page.getByLabel("Assign hook-01-clean-vertical.mp4 to a deliverable slot");
  await expect(assignment).toBeVisible({ timeout: 30000 });
  await assignment.selectOption({ label: "Hook 01 · clean vertical" });
  await page.getByRole("button", { name: /Run package audit/ }).click();

  const slot = page.locator(".slot-result").filter({ hasText: "Hook 01 · clean vertical" });
  await expect(slot.locator(".slot-result-count")).toHaveText("1 / 1");
  await expect(slot.locator(".slot-result-status")).toHaveText("Blocked");
});


test("rejects an oversized file before inspecting or adding it", async ({ page }) => {
  await page.goto("/");
  await page.evaluate(() => {
    const input = document.querySelector<HTMLInputElement>('[data-testid="asset-file-input"]');
    if (!input) throw new Error("File input was not found.");
    const file = new File(["x"], "oversized.mp4", { type: "video/mp4" });
    Object.defineProperty(file, "size", { configurable: true, value: 2 * 1024 * 1024 * 1024 + 1 });
    const transfer = new DataTransfer();
    transfer.items.add(file);
    input.files = transfer.files;
    input.dispatchEvent(new Event("change", { bubbles: true }));
  });

  await expect(page.getByRole("alert")).toContainText("oversized.mp4 exceeds the 2 GiB");
  await expect(page.locator(".asset-table tbody tr")).toHaveCount(0);
  await expect(page.getByText("0 files", { exact: true })).toBeVisible();
});

test("rejects an over-budget package atomically even when each file is below the per-file limit", async ({ page }) => {
  await page.goto("/");
  await page.evaluate(() => {
    const input = document.querySelector<HTMLInputElement>('[data-testid="asset-file-input"]');
    if (!input) throw new Error("File input was not found.");
    const transfer = new DataTransfer();
    for (let index = 0; index < 9; index += 1) {
      const file = new File(["x"], "clip-" + index + ".mp4", { type: "video/mp4" });
      Object.defineProperty(file, "size", { configurable: true, value: 1_300_000_000 });
      transfer.items.add(file);
    }
    input.files = transfer.files;
    input.dispatchEvent(new Event("change", { bubbles: true }));
  });

  await expect(page.getByRole("alert")).toContainText("10 GiB total package limit");
  await expect(page.locator(".asset-table tbody tr")).toHaveCount(0);
  await expect(page.getByText("0 files", { exact: true })).toBeVisible();
});


test("keeps selected media local and never sends filenames or file payloads in network requests", async ({ page }) => {
  const fixture = await readFile(
    new URL("../fixtures/reelmanifest-24fps-h264.mp4", import.meta.url),
  );
  const observed: Array<{ url: string; method: string; bodyBytes: number }> = [];
  page.on("request", (request) => {
    observed.push({
      url: request.url(),
      method: request.method(),
      bodyBytes: request.postDataBuffer()?.byteLength ?? 0,
    });
  });

  await page.goto("/");
  await page.getByTestId("asset-file-input").setInputFiles({
    name: "private-client-footage.mp4",
    mimeType: "video/mp4",
    buffer: fixture,
  });
  await expect(page.getByText("Inspected", { exact: true })).toBeVisible({ timeout: 30000 });

  expect(observed.every((request) => request.bodyBytes === 0)).toBe(true);
  expect(observed.every((request) => request.method === "GET")).toBe(true);
  expect(observed.some((request) => request.url.includes("private-client-footage.mp4"))).toBe(false);
});


test("offers a password reset request without revealing whether an account exists", async ({ page }) => {
  let recoveryRequestSeen = false;
  await page.route((url) => url.pathname.endsWith("/auth/v1/recover"), async (route) => {
    recoveryRequestSeen = true;
    expect(route.request().method()).toBe("POST");
    const body = route.request().postDataJSON() as { email?: string };
    expect(body.email).toBe("producer@example.com");
    await route.fulfill({ status: 200, contentType: "application/json", body: "{}" });
  });

  await page.goto("/");
  await page.getByRole("button", { name: "Forgot password?" }).click();
  await page.getByLabel("Email address").fill("producer@example.com");
  await page.getByRole("button", { name: "Send reset link" }).click();
  await expect(page.getByRole("status").filter({ hasText: "If an account exists for that address" })).toBeVisible();
  expect(recoveryRequestSeen).toBe(true);
});

test("offers the three common aspect-ratio starter templates", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("button", { name: "Start 9:16 vertical" })).toBeVisible();
  await page.getByRole("button", { name: "Start 1:1 square" }).click();
  await expect(page.locator("#campaign-name")).toHaveValue("New campaign · 1:1");
  await expect(page.getByLabel("Aspect ratio 1")).toHaveValue("1:1");
  await expect(page.getByLabel("MIN WIDTH")).toHaveValue("1080");
  await expect(page.getByLabel("MIN HEIGHT")).toHaveValue("1080");
});

test("measures blank-brief to first report export and downloads a local timing record", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Start blank-to-report timer" }).click();
  await page.getByRole("button", { name: "Load example brief" }).click();
  await page.getByRole("button", { name: /Run package audit/ }).click();

  const [reportDownload] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: "Export HTML report" }).click(),
  ]);
  expect(reportDownload.suggestedFilename()).toContain("-audit.html");
  await expect(page.getByRole("button", { name: "Download measurement CSV" })).toBeVisible();

  const [measurementDownload] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: "Download measurement CSV" }).click(),
  ]);
  expect(measurementDownload.suggestedFilename()).toBe("reelmanifest-trial-measurement.csv");
});


test("shows cloud-source connectors but keeps provider actions disabled until browser keys are configured", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Bring files from a cloud drive" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Choose from Google Drive" })).toBeDisabled();
  await expect(page.getByRole("button", { name: "Choose from Dropbox" })).toBeDisabled();
  await expect(page.getByText(/Local file selection remains available/)).toBeVisible();
});
