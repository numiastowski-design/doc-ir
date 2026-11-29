/** The contract for asking a model what an image says, DECLARED by the reading library and implemented by a consumer: one call per
 *  image, text extraction only — never a description. The library reads through it and never names a provider.
 *  NOT here: the model call and any test double (the consumer's), nor the rule that drops an image with nothing
 *  readable (`extractor/pdf.ts`). A consumer may re-export these three types, so it keeps ONE definition, at this address.
 *  Called by: `extractor/pdf-scanned.ts` reads through it; a consumer hands it one. */

/**
 * vision — port for AI image analysis. The port is the socket; only the
 * consumer's adapter changes if the underlying model provider ever
 * changes. One call per image, a single-task prompt (text extraction only —
 * no description: an image with nothing readable is excluded from the page
 * entirely rather than described), never a network/model detail leaking
 * into callers.
 */

import type { TableData } from "./ir";

export interface BinaryRef {
  bytes: Uint8Array;
  mimeType: string;
}

export interface VisionResult {
  /** OCR'd text, "" when the image has none (a signature, logo, stamp, or a
   *  purely graphical diagram — the "mute" case: the image is excluded from
   *  the page entirely, never described). */
  text: string;
  /** Self-reported 0..1 confidence — for a model with no native score, the
   *  adapter requires it in the model's structured output. */
  confidence: number;
  /** One-sentence summary, used as alt text when `text` is long. */
  altSummary?: string;
  /** Present when the image is itself a data table/chart-like graphic. */
  structuredTables?: TableData[];
}

/** The port has no method that takes one image, on purpose: no picture of a document goes to a third party, and a
 *  capability that does not exist cannot be reached by mistake. `analyzeDocument` stays because a scanned PDF has no
 *  other text than its pixels: without it the whole document is lost to search. */
export interface VisionPort {
  /** A batch of PDF pages (a scanned or mixed PDF is cut into batches of
   *  pages, each sent to the vision model) — `doc` is itself a small PDF
   *  (a page slice), and the result has exactly one entry per page in that
   *  slice, in page order. The model is expected to read PDFs natively; no
   *  page-to-image rasterization is done here. */
  analyzeDocument(doc: BinaryRef, opts?: { languages?: string[] }): Promise<VisionResult[]>;
}
