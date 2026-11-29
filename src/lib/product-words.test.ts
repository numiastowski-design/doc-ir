// The source names no product: no publishing platform, no host runtime, no model provider, no app. An occurrence of any
// word below in `src/` (tests and their supports aside, they may quote one to test the scan) or in `scripts/` (not
// shipped, but read in the public repository) fails here.
import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

const ROOT = fileURLToPath(new URL("../..", import.meta.url));
const SCANNED = ["src", "scripts"];

/** The product words, each matched case ignored. */
const PRODUCT_WORDS: Readonly<Record<string, RegExp>> = {
  forge: /\bforge\b/giu,
  confluence: /\bconfluence\b/giu,
  atlassian: /\batlassian\b/giu,
  rovo: /\brovo\b/giu,
  gemini: /\bgemini\b/giu,
  miksumia: /\bmiksumia\b/giu,
  "drive:": /\bdrive:/giu,
  "ac:": /\bac:/giu,
  d2c: /\bd2c\b/giu,
};

const shippedSources = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return shippedSources(path);
    const shipped = entry.name.endsWith(".ts") && !/\.test(?:\.support)?\.ts$/u.test(entry.name);
    return shipped ? [path] : [];
  });

const occurrences = (): Record<string, Record<string, number>> => {
  const found: Record<string, Record<string, number>> = {};
  for (const path of SCANNED.flatMap((dir) => shippedSources(join(ROOT, dir)))) {
    // CRLF folded at the read: a checkout on Windows must count the same.
    const text = readFileSync(path, "utf8").replace(/\r\n/gu, "\n");
    for (const [word, pattern] of Object.entries(PRODUCT_WORDS)) {
      const count = text.match(pattern)?.length ?? 0;
      if (count === 0) continue;
      const file = relative(ROOT, path).split("\\").join("/");
      (found[file] ??= {})[word] = count;
    }
  }
  return found;
};

describe("product words in shipped source", () => {
  it("holds none", () => {
    expect(occurrences()).toEqual({});
  });

  it("🔴 the scan sees a product word where one is written", () => {
    expect("Published to Confluence through Forge".match(PRODUCT_WORDS.confluence!)?.length).toBe(1);
    expect("a `drive:abc` link".match(PRODUCT_WORDS["drive:"]!)?.length).toBe(1);
    expect("a forgery, a mac: address".match(PRODUCT_WORDS.forge!)).toBeNull();
    expect("a mac: address".match(PRODUCT_WORDS["ac:"]!)).toBeNull();
    expect('Symbol.for("d2c.flag")'.match(PRODUCT_WORDS.d2c!)?.length).toBe(1);
    expect("ad2cb".match(PRODUCT_WORDS.d2c!)).toBeNull();
  });
});
