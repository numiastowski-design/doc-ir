/** A file's bytes and its media type: how a document travels between a consumer and a reader.
 *  NOT here: reading it (the readers).
 *  Called by: the first-party entries and `internal.ts`, which re-export it. */

/** A file's bytes and its media type. */
export interface BinaryRef {
  bytes: Uint8Array;
  mimeType: string;
}
