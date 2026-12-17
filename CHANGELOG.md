# Changelog

All notable changes to `doc-ir` are written here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the package follows
[Semantic Versioning](https://semver.org/spec/v2.0.0.html): while the version is `0.x`, a minor
version may break the published surface, and a patch never does. Dates are the publication dates on
the npm registry (UTC).

## [0.9.0] - 2026-12-17

### Added

- `cards` on a `table` block: each cell is a card (a short text with a large number first, on a filled panel, the
  panels in a regular grid), the cells in reading order. Written by a PDF reader that measures the panels; absent on
  every other table.

## [0.8.0] - 2026-12-17

### Added

- `align` on an `image` block (`"right"` or `"center"`, the `BlockAlign` of paragraphs): where a picture standing
  alone on its line sits on the page, as a PDF reader measures it. Absent means left or abstained.

## [0.7.1] - 2026-12-15

### Fixed

- `textConservation`: a source word that a reading glued to its list marker (« 1.Confirmer ») is the number the page
  draws in front of the item and the item's first word, when both are still unmatched; a drawn number serves once.
  Before, the check said those letters were lost.

## [0.7.0] - 2026-12-13

### Added

- `keepsBlankColumns` on a `table` block: its empty columns are its point (the blank answers of a fill-in form) and
  `withoutEmptyTableParts` keeps them; every other table still loses its empty columns.

## [0.6.0] - 2026-12-12

### Added

- `isWingdingsFont` and `wingdingsFontText` (`doc-ir/internal`): a glyph written in the Wingdings font becomes the
  character it draws, by the mapping of ISO/IEC JTC1/SC2/WG2 N4384 (221 codes). Word writes its ■ and ● bullets in
  Wingdings as the codes of « n » and « l »; a reader that trusts the code published those letters.

## [0.5.0] - 2026-12-03

### Removed

- `PageTextReader` and `PageText` (the scanned-page port) and the code `OCR_LOW_CONFIDENCE`: no reading library
  of this family reads with an AI any more; the port lives with the library that does (`pdf-vizyr`). `BinaryRef` stays.

### Changed

- `SCANNED_PDF_NEEDS_AI_OCR` is renamed `SCANNED_PDF`: a reader says what it sees, a scan, never what should read it.

## [0.4.1] - 2026-12-02

Documentation only: no change to the code or the published surface.

### Fixed

- README: the install section is written (the package is on npm since 0.1.0, ES modules, Node.js 20 or later), and
  three sentences that still said « to be completed » are replaced by what is true.

### Added

- A repository test that type-checks the README's code example against the public entries and runs it.

## [0.4.0] - 2026-11-29

The published types state facts of the document, in the words of the norms the formats follow, and name no
consumer. Every change below breaks the published surface; no deprecated alias is kept.

### Changed (breaking)

- Chart drawing, in the words of ECMA-376 Part 1 §21.2 (`c:plotArea`): `ChartDrawing.type: ChartDrawingType` →
  `ChartDrawing = ChartDrawingKind & { values, categoriesReversed? }`, with `plot` (`ChartPlot`:
  `"bar" | "line" | "pie" | "doughnut"`), `barDirection` (`ChartBarDirection`: `"bar" | "col"`, `c:barDir`
  §21.2.2.17) and `grouping` (§21.2.2.76). Each former value maps to one shape:
  `"bar"` → `{ plot: "bar", barDirection: "col", grouping: "clustered" }`,
  `"stackBar"` → `{ plot: "bar", barDirection: "col", grouping: "stacked" }`,
  `"hBar"` → `{ plot: "bar", barDirection: "bar", grouping: "clustered" }`,
  `"hStackBar"` → `{ plot: "bar", barDirection: "bar", grouping: "stacked" }`,
  `"line"` → `{ plot: "line", grouping: "standard" }`, `"pie"` → `{ plot: "pie" }`,
  `"donut"` → `{ plot: "doughnut" }`. `ChartDrawingType` (`doc-ir/internal`) → `ChartDrawingKind`, `ChartPlot`,
  `ChartBarDirection` (`doc-ir/internal`). `ChartDrawing` is now an intersection type, no longer an interface: code
  that wrote `interface X extends ChartDrawing` writes `type X = ChartDrawing & { … }`.
- `PageLanguage`: `"fr" | "en"` → `string`, a BCP 47 language tag (RFC 5646). A reader folds it by its primary
  language subtag, case ignored, to the tables it carries: French for `fr`, English for any other language. The fold
  is `labelLanguageOf(tag): LabelLanguage` (`LabelLanguage = "en" | "fr"`), new in `doc-ir/internal`. `"fr"` and
  `"en"` are valid tags: a caller that passes them sees the same labels.
- `VisionPort` → `PageTextReader`, `VisionResult` → `PageText`, `analyzeDocument(doc, opts)` →
  `readPages(pdf, opts)`, same arguments, one `{ text, confidence }` per page. The module `lib/vision-port` →
  `lib/page-text-reader` (`BinaryRef` unchanged, same entries).
- `INTERNAL_HREF_FORM = /^(?:drive:|#)/i` → `RESERVED_HREF_FORM = /^#/` (`doc-ir/internal`): the library reserves
  only the anchor form it mints. A consumer that rewrites hrefs into its own forms guards them itself.
  `Inline.href`: an external href as the file declares it, or `#<name>`.

### Removed (breaking)

- `ColumnsLayout` (`doc-ir/first-party`) and the `layout` field of a `columns` block: the cells hold the facts a layout
  needs (their number, a cell holding only a picture); a consumer deduces its layout from them.
- `VisionResult.altSummary` and `VisionResult.structuredTables`: no reader read them.
- `ImageRef.payloadRef`: a storage spelling of one host, written by no reader.

### Documentation

- The doc comments of the IR state the document's facts, no longer what a renderer or a publishing app does.

## [0.3.0] - 2026-11-29

### Added

- Two `DocumentNotice` kinds for spreadsheets: `number-format-unsupported` (number cells whose display format code a
  reader does not write, left empty rather than showing the raw stored value) and `conditional-format-unread`
  (conditional formatting rules that would change a number's display format but are not evaluated). A consumer that
  switches exhaustively over the kinds must handle them.

## [0.2.0] - 2026-11-24

### Added

- `DocumentNotice` kind `pdf-part-unread`: parts of PDF pages drawn by an object the reader could not
  read, published without it. It may break an exhaustive `switch` over the notice kinds, hence a minor version.

## [0.1.0] - 2026-11-20

### Added

- First version of the base that `pdf-skryba` and `docs-scribe` share: the representation a read
  document comes back in, and the measure that says no word was lost.

### Changed

- Licence: MIT. This code was under AGPL-3.0-or-later while it shipped inside `pdf-skryba` up to
  0.8.0 and `docs-scribe` up to 0.5.0.
