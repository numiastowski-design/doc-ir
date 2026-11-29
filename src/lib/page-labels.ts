/** The labels the readers write INTO the document they read: a presentation's tab (« Slide N » / « Diapositive N »), a PDF's tab
 *  (« Page N »), a Word note call (« [N] »), in the page language (`PageLanguage`, a BCP 47 tag folded to French or English) — or IN THE CALLER'S OWN
 *  WORDS: `resolveLabels` lets whoever calls the reading replace any of the three, in a language we do not carry (a caller
 *  that gives none keeps these). They are IR text the reader
 *  composes (`extractor/pptx.ts`, `extractor/pdf-page-tabs.ts`, `extractor/docx-reader/body.ts`) and the second reading
 *  composes again (`pipeline/source-reading-pptx.ts`), so the library owns them; a consumer that writes the same strings on
 *  its page builds its tables FROM these, so the page and the check can never drift apart.
 *  Decides: our two tables, how a BCP 47 tag folds to one of them, and that a caller's override is taken FIELD BY FIELD (what it did not give stays in the page language).
 *  NOT here: the labels only a consumer writes onto a page, the choice of the page language (the consumer's), nor a
 *  document's per-occurrence facts (`lib/reader-types.ts#DocumentNotice`). A LEAF module: its one import is a type.
 *  Called by: `extractor/pptx.ts`, `extractor/pdf-page-tabs.ts`, `extractor/docx-reader/body.ts`, `pipeline/source-reading-pptx.ts`,
 *  and a consumer whose own label tables extend these. */

import type { PageLanguage } from "./reader-types";

/** The labels of one language. `noteCallLabel` carries digits only but sits in both tables: the inventory of page labels stays complete. */
export interface PageLabels {
  /** A presentation's tab and conservation-unit label. */
  slideTabTitle: (number: number) => string;
  /** A PDF's tab label: the rank of the tab among the published tabs (not the printed folio). */
  pdfPageTabTitle: (number: number) => string;
  /** Note-call superscript, digits only (decision of 29/09/2026: kept, WITH
   *  its brackets). */
  noteCallLabel: (n: number) => string;
}

/** The languages whose tables the readers carry: page labels here, and a reader's own (hyphenation, number words). */
export type LabelLanguage = "en" | "fr";

/** The table language of a BCP 47 tag (RFC 5646 §2.2.1: the primary language subtag comes first, case does not
 *  matter): French for `fr`, English for any other language, so that no tag is refused. A POSIX locale's underscore
 *  (`fr_FR`) separates like a hyphen, and a missing value from an untyped caller reads as English. */
export const labelLanguageOf = (tag: PageLanguage): LabelLanguage => {
  const primary = (typeof tag === "string" ? tag : "").split(/[-_]/u, 1)[0] ?? "";
  return primary.toLowerCase() === "fr" ? "fr" : "en";
};

const noteCallLabelOf: PageLabels["noteCallLabel"] = (n) => `[${n}]`;

const EN: PageLabels = {
  slideTabTitle: (number) => `Slide ${number}`,
  pdfPageTabTitle: (number) => `Page ${number}`,
  noteCallLabel: noteCallLabelOf,
};

const FR: PageLabels = {
  slideTabTitle: (number) => `Diapositive ${number}`,
  pdfPageTabTitle: (number) => `Page ${number}`,
  noteCallLabel: noteCallLabelOf,
};

export const pageLabels = (language: PageLanguage): PageLabels => (labelLanguageOf(language) === "fr" ? FR : EN);

/** What a CALLER of the library may give instead of our words: any subset of the labels, so a third party writes « Folie N » or
 *  « (1) » in a language we do not carry, and keeps our table for the rest. */
export type PageLabelOverride = Partial<PageLabels>;

/** The labels one reading writes, the caller's where it gave any, ours in the page language elsewhere.
 *  Field by field on purpose: a label added to `PageLabels` fails to compile HERE instead of silently staying ours. */
export const resolveLabels = (language: PageLanguage, override?: PageLabelOverride): PageLabels => {
  if (override === undefined) return pageLabels(language);
  const ours = pageLabels(language);
  return {
    slideTabTitle: override.slideTabTitle ?? ours.slideTabTitle,
    pdfPageTabTitle: override.pdfPageTabTitle ?? ours.pdfPageTabTitle,
    noteCallLabel: override.noteCallLabel ?? ours.noteCallLabel,
  };
};

/** Note-call label, language-free (digits and brackets: both tables agree) — so `docx-reader/body.ts` needs no language. */
export const noteCallLabel = (n: number): string => EN.noteCallLabel(n);
