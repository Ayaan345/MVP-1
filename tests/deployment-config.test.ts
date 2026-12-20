import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

interface VercelHeader {
  readonly key: string;
  readonly value: string;
}

interface VercelConfiguration {
  readonly framework?: string;
  readonly installCommand?: string;
  readonly buildCommand?: string;
  readonly outputDirectory?: string;
  readonly headers?: readonly {
    readonly source: string;
    readonly headers: readonly VercelHeader[];
  }[];
}

const config = JSON.parse(
  readFileSync(resolve(process.cwd(), "vercel.json"), "utf8"),
) as VercelConfiguration;

describe("production deployment configuration", () => {
  it("uses the pinned npm install, tested production build, and Vite output directory", () => {
    expect(config.framework).toBe("vite");
    expect(config.installCommand).toContain("npm ci");
    expect(config.buildCommand).toBe("npm run build");
    expect(config.outputDirectory).toBe("dist");
  });

  it("applies security headers to every hosted route", () => {
    const siteHeaders = config.headers?.find((entry) => entry.source === "/(.*)")?.headers ?? [];
    const values = new Map(siteHeaders.map((header) => [header.key.toLowerCase(), header.value]));

    expect(values.get("strict-transport-security")).toContain("max-age=");
    expect(values.get("x-content-type-options")).toBe("nosniff");
    expect(values.get("x-frame-options")).toBe("DENY");
    expect(values.get("referrer-policy")).toBe("no-referrer");
    expect(values.get("permissions-policy")).toContain("camera=()");
    expect(values.get("cross-origin-opener-policy")).toBe("same-origin");
    expect(values.get("cross-origin-resource-policy")).toBe("same-origin");
  });

  it("keeps the content policy same-origin while permitting required local WASM workers", () => {
    const siteHeaders = config.headers?.find((entry) => entry.source === "/(.*)")?.headers ?? [];
    const policy = siteHeaders.find((header) => header.key.toLowerCase() === "content-security-policy")?.value ?? "";

    expect(policy).toContain("default-src 'self'");
    expect(policy).toContain("script-src 'self' 'wasm-unsafe-eval'");
    expect(policy).toContain("style-src 'self'");
    expect(policy).not.toContain("style-src 'self' 'unsafe-inline'");
    expect(policy).toContain("worker-src 'self' blob:");
    expect(policy).toContain("connect-src 'self' https://pivbzqbuukhgiujydyul.supabase.co");
    expect(policy).toContain("object-src 'none'");
    expect(policy).toContain("frame-ancestors 'none'");
    expect(policy).not.toMatch(/(?:^|[; ])'unsafe-eval'(?:[; ]|$)/);
  });
});
