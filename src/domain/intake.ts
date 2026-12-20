export const MAX_ASSET_COUNT = 500;
export const MAX_ASSET_FILE_BYTES = 2 * 1024 * 1024 * 1024;
export const MAX_PACKAGE_BYTES = 10 * 1024 * 1024 * 1024;

export interface IntakeFile {
  readonly name: string;
  readonly size: number;
}

export interface ExistingPackage {
  readonly assetCount: number;
  readonly totalBytes: number;
}

/**
 * Validates an entire batch before any file is inspected or added.
 * This prevents a large/hostile selection from partially mutating the project.
 */
export function validateFileBatch(
  existing: ExistingPackage,
  incoming: readonly IntakeFile[],
): string | null {
  if (incoming.length === 0) return null;

  if (
    !Number.isSafeInteger(existing.assetCount) ||
    existing.assetCount < 0 ||
    !Number.isSafeInteger(existing.totalBytes) ||
    existing.totalBytes < 0
  ) {
    return "The current package has invalid size metadata. Clear the package and try again.";
  }

  if (existing.assetCount + incoming.length > MAX_ASSET_COUNT) {
    return "This project supports up to " + MAX_ASSET_COUNT +
      " files in one campaign. Split the package into smaller batches.";
  }

  let incomingBytes = 0;
  for (const file of incoming) {
    if (!Number.isSafeInteger(file.size) || file.size < 0) {
      return "The selected file " + safeDisplayName(file.name) + " has an invalid size and cannot be inspected.";
    }
    if (file.size > MAX_ASSET_FILE_BYTES) {
      return safeDisplayName(file.name) + " exceeds the 2 GiB per-file limit. Split or export a smaller media file.";
    }
    incomingBytes += file.size;
    if (!Number.isSafeInteger(incomingBytes)) {
      return "The selected package is too large to inspect safely in this browser.";
    }
  }

  if (existing.totalBytes + incomingBytes > MAX_PACKAGE_BYTES) {
    return "This campaign exceeds the 10 GiB total package limit. Split the package into smaller campaigns.";
  }

  return null;
}

function safeDisplayName(value: string): string {
  const normalized = [...value]
    .filter((character) => {
      const codePoint = character.codePointAt(0) ?? 0;
      return codePoint >= 0x20 && codePoint !== 0x7f;
    })
    .join("")
    .trim();
  return normalized.slice(0, 120) || "Unnamed file";
}
