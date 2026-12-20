import { readFileSync } from "node:fs";

const path = "package-lock.json";
let lock;

try {
  lock = JSON.parse(readFileSync(path, "utf8"));
} catch (error) {
  const message = error instanceof Error ? error.message : "unknown read error";
  process.stderr.write("Cannot read package-lock.json: " + message + "\n");
  process.exit(1);
}

if (!lock.packages || typeof lock.packages !== "object") {
  process.stderr.write("package-lock.json has no packages map.\n");
  process.exit(1);
}

const commercialAllowlist = new Set([
  "MIT",
  "Apache-2.0",
  "BSD-2-Clause",
  "BSD-3-Clause",
  "ISC",
  "MPL-2.0",
  "0BSD", // Zero-Clause BSD; reviewed as a permissive commercial-use license.
]);

const counts = new Map();
const violations = [];
let checkedPackageCount = 0;

for (const [packagePath, metadata] of Object.entries(lock.packages)) {
  if (!packagePath) continue;
  checkedPackageCount += 1;
  const name = packagePath.replace(/^node_modules\//, "");
  const license = metadata && typeof metadata === "object" ? metadata.license : null;

  if (typeof license !== "string" || !commercialAllowlist.has(license)) {
    violations.push({ name, license: license ?? "missing" });
    continue;
  }

  counts.set(license, (counts.get(license) ?? 0) + 1);
}

for (const [license, count] of [...counts.entries()].sort(([a], [b]) => a.localeCompare(b))) {
  process.stdout.write(license + ": " + count + " package(s)\n");
}

if (violations.length > 0) {
  process.stderr.write("\nUnreviewed or unapproved package licenses:\n");
  for (const violation of violations) {
    process.stderr.write("- " + violation.name + ": " + violation.license + "\n");
  }
  process.exit(1);
}

process.stdout.write("All " + checkedPackageCount + " resolved package entries use reviewed commercial-use licenses.\n");
process.stdout.write("MPL-2.0 dependencies are permitted for commercial use; modifications to MPL-covered files remain subject to MPL file-level source obligations.\n");
