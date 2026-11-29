/**
 * `PageTextReader` — the contract a consumer implements so a reader gets the text of pages it holds only as pixels:
 * pages in, one `{ text, confidence }` per page out. Held at the type level (`npm run typecheck` compiles the tests).
 * Run: npx vitest run src/lib/page-text-reader.test.ts && npm run typecheck
 */
import { describe, expect, expectTypeOf, it } from "vitest";

import type * as Light from "./base-light";
import type { BinaryRef, PageText, PageTextReader } from "./page-text-reader";

describe("PageTextReader", () => {
  it("takes a PDF of pages and optional BCP 47 language hints, gives one text per page", () => {
    expectTypeOf<PageTextReader["readPages"]>().toEqualTypeOf<
      (pdf: BinaryRef, opts?: { languages?: string[] }) => Promise<PageText[]>
    >();
    expectTypeOf<PageText>().toEqualTypeOf<{ text: string; confidence: number }>();
    expect(true).toBe(true);
  });

  it("is what the public entry hands out", () => {
    expectTypeOf<Light.PageTextReader>().toEqualTypeOf<PageTextReader>();
    expectTypeOf<Light.PageText>().toEqualTypeOf<PageText>();
    expect(true).toBe(true);
  });

  it("an implementation needs nothing but the method", async () => {
    const reader: PageTextReader = {
      readPages: () => Promise.resolve([{ text: "Invoice 42", confidence: 0.93 }]),
    };
    await expect(reader.readPages({ bytes: new Uint8Array(), mimeType: "application/pdf" })).resolves.toEqual([
      { text: "Invoice 42", confidence: 0.93 },
    ]);
  });
});
