/**
 * `RESERVED_HREF_FORM` — the one href form the library mints itself, `#<name>`, which a reader never takes from a file.
 * Run: npx vitest run src/lib/ir.reserved-href.test.ts
 */
import { describe, expect, it } from "vitest";

import { RESERVED_HREF_FORM } from "./ir";

describe("RESERVED_HREF_FORM", () => {
  it("holds the anchor form the library mints", () => {
    expect(RESERVED_HREF_FORM.test("#chapter-2")).toBe(true);
  });

  it("holds no consumer's own form: a scheme a consumer rewrites into is the consumer's to guard", () => {
    expect(
      ["drive:abc", "DRIVE:abc", "https://example.com/#x", "mailto:a@example.com"].map((h) =>
        RESERVED_HREF_FORM.test(h),
      ),
    ).toEqual([false, false, false, false]);
  });
});
