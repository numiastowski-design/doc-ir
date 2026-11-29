// The shipped source names no product: no publishing platform, no host runtime, no model provider. A new occurrence of
// any word below in `src/` (tests and their supports aside) fails here; the allow-list holds the occurrences that exist
// today, file by file and word by word, counted, so it can only shrink.
import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

const SRC = fileURLToPath(new URL("..", import.meta.url));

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
};

/** To be removed by the neutral-types lot: the occurrences the current types still hold (`ColumnsLayout` and its
 *  platform values, `INTERNAL_HREF_FORM` and the `drive:` link target it guards). Path relative to `src/`. */
const ALLOWED: Readonly<Record<string, Readonly<Record<string, number>>>> = {
  "lib/ir.ts": { confluence: 2, "ac:": 1, "drive:": 3 },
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
  for (const path of shippedSources(SRC)) {
    // CRLF folded at the read: a checkout on Windows must count the same.
    const text = readFileSync(path, "utf8").replace(/\r\n/gu, "\n");
    for (const [word, pattern] of Object.entries(PRODUCT_WORDS)) {
      const count = text.match(pattern)?.length ?? 0;
      if (count === 0) continue;
      const file = relative(SRC, path).split("\\").join("/");
      (found[file] ??= {})[word] = count;
    }
  }
  return found;
};

describe("product words in shipped source", () => {
  it("holds exactly the allow-listed occurrences, and no new one", () => {
    expect(occurrences()).toEqual(ALLOWED);
  });

  it("🔴 the scan sees a product word where one is written", () => {
    expect("Published to Confluence through Forge".match(PRODUCT_WORDS.confluence!)?.length).toBe(1);
    expect("a `drive:abc` link".match(PRODUCT_WORDS["drive:"]!)?.length).toBe(1);
    expect("a forgery, a mac: address".match(PRODUCT_WORDS.forge!)).toBeNull();
    expect("a mac: address".match(PRODUCT_WORDS["ac:"]!)).toBeNull();
  });
});
