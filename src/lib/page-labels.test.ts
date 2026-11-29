/**
 * `resolveLabels` — the one place a caller's labels meet ours — and `labelLanguageOf`, the fold of a BCP 47 tag to our tables.
 * Failure values recorded before the code existed: `resolveLabels` did not exist, so a caller had no way in at all.
 * Run: npx vitest run --project=main src/lib/page-labels.test.ts
 */
import { describe, expect, expectTypeOf, it } from "vitest";

import { labelLanguageOf, pageLabels, resolveLabels } from "./page-labels";
import type { LabelLanguage } from "./page-labels";
import type { PageLanguage } from "./reader-types";

describe("resolveLabels", () => {
  it("no override: the page language's own table, unchanged", () => {
    expect(resolveLabels("fr").slideTabTitle(2)).toBe("Diapositive 2");
    expect(resolveLabels("en").slideTabTitle(2)).toBe("Slide 2");
    expect(resolveLabels("fr")).toEqual(pageLabels("fr"));
  });

  it("one field given replaces that field only", () => {
    const labels = resolveLabels("fr", { slideTabTitle: (n) => `Folie ${n}` });
    expect(labels.slideTabTitle(1)).toBe("Folie 1");
    expect(labels.pdfPageTabTitle(1)).toBe("Page 1");
    expect(labels.noteCallLabel(1)).toBe("[1]");
  });

  it("every field given: nothing of ours is left", () => {
    const labels = resolveLabels("en", {
      slideTabTitle: (n) => `Folie ${n}`,
      pdfPageTabTitle: (n) => `Seite ${n}`,
      noteCallLabel: (n) => `(${n})`,
    });
    expect([labels.slideTabTitle(3), labels.pdfPageTabTitle(3), labels.noteCallLabel(3)]).toEqual([
      "Folie 3",
      "Seite 3",
      "(3)",
    ]);
  });

  it("an empty override is the page language's table", () => {
    expect(resolveLabels("en", {})).toEqual(pageLabels("en"));
  });
});

describe("the page language, loosely written", () => {
  it("reads a POSIX locale (`fr_FR`) like its tag, and an absent value as English, never throwing", () => {
    expect(["fr_FR", "FR_be", "en_US"].map(labelLanguageOf)).toEqual(["fr", "fr", "en"]);
    expect(labelLanguageOf(undefined as unknown as string)).toBe("en");
  });
});

describe("the page language is a BCP 47 tag, folded to the tables the library carries", () => {
  it("takes the primary language subtag, case ignored: French tables for `fr`, English for any other", () => {
    expect(["fr", "fr-CA", "FR-be", "en", "en-GB", "de", "de-CH", "pl", "ja-JP"].map(labelLanguageOf)).toEqual([
      "fr",
      "fr",
      "fr",
      "en",
      "en",
      "en",
      "en",
      "en",
      "en",
    ]);
  });

  it("writes the labels of the folded language", () => {
    expect(pageLabels("fr-CA").slideTabTitle(4)).toBe("Diapositive 4");
    expect(resolveLabels("de-DE").slideTabTitle(4)).toBe("Slide 4");
  });

  it("is a string at the type level: any tag is accepted", () => {
    expectTypeOf<PageLanguage>().toEqualTypeOf<string>();
    expectTypeOf(labelLanguageOf).returns.toEqualTypeOf<LabelLanguage>();
    expectTypeOf<LabelLanguage>().toEqualTypeOf<"en" | "fr">();
  });
});
