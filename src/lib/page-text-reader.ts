/** The contract a reader asks for the text of pages it holds only as pixels (a scanned PDF), DECLARED by the reading
 *  library and implemented by a consumer: pages in, one text per page out. The library names no service behind it.
 *  NOT here: any implementation or test double (the consumer's), nor what a reader does with a page that has no text.
 *  A consumer may re-export these types, so it keeps ONE definition, at this address.
 *  Called by: the PDF reader's scanned-page path reads through it; a consumer hands it one. */

/** A file's bytes and its media type. */
export interface BinaryRef {
  bytes: Uint8Array;
  mimeType: string;
}

/** The text of one page. */
export interface PageText {
  /** The page's text, "" when it holds none (a signature, a logo, a picture with no words). */
  text: string;
  /** How sure the implementation is of `text`, from 0 to 1. */
  confidence: number;
}

/** Reads the text of pages. There is no method for a single image, on purpose: a scanned page has no other text than
 *  its pixels, a picture inside a document does not need one. */
export interface PageTextReader {
  /** `pdf` is a PDF holding the pages to read (a slice of a larger document). The result holds exactly one entry per
   *  page of `pdf`, in page order. `languages`: BCP 47 tags (RFC 5646) of the languages the pages are likely in, a
   *  hint the implementation may ignore. */
  readPages(pdf: BinaryRef, opts?: { languages?: string[] }): Promise<PageText[]>;
}
