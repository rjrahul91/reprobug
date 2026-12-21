/**
 * Deterministic, collision-resistant error fingerprint generator.
 * Works in both Node.js and browser environments without external dependencies.
 */
export function normalizeMessageForFingerprint(message: string): string {
  return message
    .toLowerCase()
    .replace(/\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/g, "<uuid>")
    .replace(/\b0x[0-9a-f]+\b/g, "<hex>")
    .replace(/\b\d+\b/g, "<num>")
    .replace(/https?:\/\/[^\s)]+/g, "<url>")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 300);
}

/**
 * FNV-1a 64-bit hash encoded as 16-char lowercase hex string.
 */
function fnv1a64Hex(input: string): string {
  let hash = 0xcbf29ce484222325n;
  const prime = 0x100000001b3n;
  for (let i = 0; i < input.length; i++) {
    hash ^= BigInt(input.charCodeAt(i));
    hash = BigInt.asUintN(64, hash * prime);
  }
  return hash.toString(16).padStart(16, "0");
}

export function computeErrorFingerprint(input: {
  name: string;
  message: string;
  sourceFile?: string;
  line?: number;
}): string {
  const name = input.name.trim().toLowerCase();
  const message = normalizeMessageForFingerprint(input.message);
  const file = (input.sourceFile ?? "")
    .split("?")[0]
    .split("#")[0]
    .split("/")
    .slice(-2)
    .join("/")
    .toLowerCase();
  const line = typeof input.line === "number" ? String(input.line) : "";
  return fnv1a64Hex([name, message, file, line].join("|"));
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}
