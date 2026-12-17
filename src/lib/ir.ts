/** The intermediate document every format is turned into and everything
 *  downstream reads: blocks, inline marks, tables and image references. Each
 *  field states a fact of the source document, never how a consumer shows it.
 *  NOT here: how each format produces it (the readers), nor how a consumer
 *  renders it.
 *  Called by: every reader, the pipeline modules, and the consumers that
 *  render or inspect a read document. */

/**
 * IRDoc — the common intermediate document, the contract between the readers and their consumers.
 * A field changes only with a version of this package that says so in its changelog.
 */

/** Reference to an image binary held in a payload (never inline bytes). */
export interface ImageRef {
  /** sha256 (hex) of the image's IDENTITY — the bytes themselves for every
   *  image but Google's slide picture, keyed by a revision-scoped string
   *  instead because Google may render the same revision into different
   *  bytes (extractor/pptx.ts#GoogleImage; review of 25/09/2026, finding 7).
   *  A consumer that names a stored image after it uses this whole string. */
  sha256: string;
  mimeType: string;
  /** Original file name inside the source archive, when known. */
  sourceName?: string;
  /** Width the image is DRAWN at in its source document, in points (1/72 in),
   *  when the source states it — the PDF path, and a .docx or Google Doc's
   *  `wp:extent` (`extractor/docx-reader/objects.ts`). Not the width of the
   *  file in pixels: a 1 353-px banner is drawn 487 pt wide (fixture 24).
   *  Absent: the source states no drawn width. */
  widthPt?: number;
  /** The file's OWN width in pixels, as its header declares it (PNG, JPEG,
   *  GIF; `extractor/image-pixel-width.ts`): drawn wider than this, the
   *  picture is upscaled. Absent: another format, or no drawn width beside it. */
  pixelWidth?: number;
}

/** The role of a chart axis, not a screen direction: `x` the category axis (horizontal bars lay it vertically), `y` a value axis, `z` a series (depth) axis. */
export type ChartAxis = "x" | "y" | "z";

/** A chart's plot group, named after its element in ECMA-376 Part 1 §21.2.2 (`c:barChart`, `c:lineChart`, `c:pieChart`,
 *  `c:doughnutChart`; their 3D groups give the same plot). */
export type ChartPlot = "bar" | "line" | "pie" | "doughnut";

/** The direction of a bar chart's bars, `c:barDir` (ECMA-376 Part 1 §21.2.2.17, ST_BarDir): `col` vertical, `bar` horizontal. */
export type ChartBarDirection = "bar" | "col";

/** How a chart is drawn, in the words of its `c:plotArea` (ECMA-376 Part 1 §21.2.2) — only the drawings whose numbers a
 *  reader can state as the chart shows them:
 *  - `bar`: `c:barDir` and `c:grouping` (§21.2.2.76, ST_BarGrouping), `clustered` or `stacked`. `clustered` also stands
 *    for an absent grouping (the norm's default) and for `standard`, which only places the series one behind the other
 *    in depth. `percentStacked` has no drawing: its numbers are not the ones shown.
 *  - `line`: `c:grouping` `standard` (or absent); a stacked line has no drawing.
 *  - `pie`, `doughnut`: no grouping. A pie of pie (`c:ofPieChart`) is not a pie.
 *  Any other plot group, or several in one chart: no drawing. */
export type ChartDrawingKind =
  | { plot: "bar"; barDirection: ChartBarDirection; grouping: "clustered" | "stacked" }
  | { plot: "line"; grouping: "standard" }
  | { plot: "pie" }
  | { plot: "doughnut" };

/** What a native chart holds, besides its table, to be DRAWN: how it is drawn and, per series (the table's columns after the category
 *  column), the numbers as the chart shows them (`null`: a blank point), one per table row. Names and categories are the table's own words, so a
 *  translated table gives a translated drawing. Absent: no drawing states the chart faithfully, the table stands alone. */
export type ChartDrawing = ChartDrawingKind & {
  values: (number | null)[][];
  /** The category axis runs from its last category to its first (`c:orientation val="maxMin"`, ECMA-376 Part 1 §21.2.2.130): the DRAWING lists
   *  the table's rows last first. `values` and the table keep the document's order. Absent: first to last. */
  categoriesReversed?: true;
};

/** Tabular data extracted from a native chart or a sheet. */
export interface TableData {
  /** Optional column headers (the table's first row). */
  headers?: string[];
  rows: string[][];
}

/** `sup` / `sub`: superscript and subscript (24/09/2026, Google Doc lot).
 *  Produced by the Google Doc dialect only, so far. */
export type InlineMark = "strong" | "em" | "underline" | "strike" | "sup" | "sub";

/** The one href form the library mints itself: `#<name>`, a link to the anchor `<name>` a reader wrote into the same
 *  document (`Inline.anchor`). A reader never takes it from a FILE's own declared target: a file spelling one would pass
 *  for a link the reader minted, a provenance it never had. A consumer that rewrites hrefs into forms of its own does so
 *  after reading, and guards those forms itself. */
export const RESERVED_HREF_FORM = /^#/;

/** The blocks of a tab with nothing to show: one empty paragraph, so that no tab is without a block.
 *  A fresh array per call, so no two tabs share a list a later step could edit. */
export const emptyTabBlocks = (): IRBlock[] => [{ kind: "paragraph", inlines: [] }];

/** A diagram-text section as its paragraphs: cut where `breaks` says (only the indices strictly inside the inlines count,
 *  each once, in order, whatever the order written); no break, one paragraph. Nothing is dropped. */
export const diagramParagraphs = (section: DiagramTextSection): Inline[][] => {
  const cuts = [...new Set((section.breaks ?? []).filter((b) => b > 0 && b < section.inlines.length))].sort(
    (a, b) => a - b,
  );
  const edges = [0, ...cuts, section.inlines.length];
  return edges.slice(1).map((end, k) => section.inlines.slice(edges[k] ?? 0, end));
};

/** Between two elements of a diagram's text (decision (5 ter), 25/09/2026): pptx, and the SmartArt of a docx. */
export const DIAGRAM_TEXT_SEPARATOR = " · ";

/** Inline pieces joined by `separator`; empty pieces left out. */
export const joinedInlines = (pieces: readonly Inline[][], separator: string): Inline[] =>
  pieces.filter((p) => p.length > 0).flatMap((p, i) => (i === 0 ? p : [{ text: separator }, ...p]));

export interface Inline {
  /** The text of this fragment. Always required, even when it carries an image: it is then that image's alt text. */
  text: string;
  marks?: InlineMark[];
  /** The colour of the TEXT, exactly as the FILE states it: a `#rrggbb`, or a colour keyword the file names
   *  (`w:highlight` writes « yellow », not a value). NEVER a colour we worked out: a theme reference is left out
   *  rather than resolved, because resolving it means a correspondence table of our own, which is refused. */
  color?: string;
  /** The colour BEHIND the text (`w:highlight`, or the shading fill the file gives), under the same rule as `color`. */
  background?: string;
  /** An external href as the file declares it, or `#<name>` (`RESERVED_HREF_FORM`): a link to the anchor `<name>` of this
   *  same document (see `anchor`). */
  href?: string;
  /** This inline IS an anchor target named `<name>`, with empty `text`: the target of
   *  `#<name>` links (docx bookmarks, checkpoint A). Only anchors some link
   *  targets are written. */
  anchor?: string;
  /** An image inside the line of text, where an `image` block would take a line of its own and break the sentence (a
   *  legend whose key is a coloured disc holding a digit). `text` is the image's alt text: it stands for the image,
   *  it is not a second copy of what the image shows. */
  image?: ImageRef;
}

/** A paragraph's alignment: center and right; left is the default and is never written. Written by formats that
 *  declare it (docx `w:jc`), and by a PDF reader that MEASURES it on the page (15/12/2026; before, never inferred
 *  from geometry). Absent: the source shows none, left, or the reader abstained. */
export type BlockAlign = "right" | "center";

export type IRBlock =
  | { kind: "heading"; level: 1 | 2 | 3 | 4 | 5 | 6; inlines: Inline[]; align?: BlockAlign }
  /** `size: "small"`: a paragraph smaller than the body of its page (notes of a PDF column; 05/11/2026). */
  | { kind: "paragraph"; inlines: Inline[]; align?: BlockAlign; size?: "small" }
  /** `start`: only meaningful for `ordered` — an explicit restart point (docx
   *  `<w:numPr>` renumbering, HTML `<ol start="N">`).
   *  Omitted means "start at 1", never written as `1` itself. */
  | { kind: "list"; ordered: boolean; items: IRBlock[][]; start?: number }
  | {
      kind: "table";
      /** `"image"`: the table is as wide as the image its first cell opens with (the figure of a PDF page, lifted out of
       *  its columns with its caption — 05/11/2026). */
      width?: "image";
      /** `true`: a one-cell table born from a closed rectangle DRAWN around a block of a PDF column (the boxed masthead of a
       *  bulletin; `extractor/pdf-framed-blocks.ts`, 06/11/2026): a frame the document draws, where any other table nested
       *  in a cell is a grid of data. Written by the PDF reader only, under its `framed` option, which is off by
       *  default. */
      framed?: true;
      /** `true`: the empty columns are the table's point (the blank answers of a fill-in form, 13/12/2026), and stay
       *  published; every other table loses its empty columns (`withoutEmptyTableParts`). */
      keepsBlankColumns?: true;
      /** `true`: each cell is a card (17/12/2026): a short text with a large number first, drawn on a filled panel, the
       *  panels laid out in a regular grid (the stat cards of a report's front page). Cells are the cards in reading
       *  order; the table is the grid, never data with a header. Written by a PDF reader that measures the panels;
       *  absent on every other table. */
      cards?: true;
      rows: {
        cells: { blocks: IRBlock[]; colspan?: number; rowspan?: number; header?: boolean }[];
      }[];
      /** Relative column widths, one per column of the grid. Only the proportions count. Optional: a reader that
       *  measures no geometry writes none. */
      columnWidths?: number[];
    }
  /** `alt` is the source document's own alt text for the picture. `align`: where a picture standing alone on its line
   *  sits on the page, measured by a PDF reader (17/12/2026: a header logo at the right margin); absent, left or
   *  abstained, as for a paragraph. */
  | { kind: "image"; ref: ImageRef; alt?: string; align?: BlockAlign }
  | {
      kind: "chart";
      image?: ImageRef;
      data: TableData;
      title?: string;
      /** Set by the chart reader when a drawing states this chart faithfully (`ChartDrawing`). */ drawing?: ChartDrawing;
      /** Axis titles NOT carried by the table's top-left cell, in document order:
       *  `x` the category axis (or a scatter's horizontal value axis), `y` a value axis, `z` a series (depth) axis. */ axisTitles?: {
        axis: ChartAxis;
        text: string;
      }[];
    }
  | { kind: "footnote"; id: string; blocks: IRBlock[] }
  /**
   * TWO OR THREE BLOCKS SIDE BY SIDE, and nothing more.
   *
   * WHY IT IS NOT A TABLE. It is condition 15-004 of the Matterhorn protocol, "Content is tagged as a table for information that is not
   * organized in rows and columns", a human-judgement checkpoint that no downstream machine can recover. A screen reader announces a table
   * and reads each cell with a row and column context that does not exist here. A bordered table would not be wrong on the CONTENT, it
   * would be wrong on the NATURE, and silently so.
   *
   * The cells hold every fact a layout needs: how many there are, and which one holds only a picture (a sidebar). A consumer that
   * lays them out deduces its layout from them; one that cannot (below the top level of its page, say) reads them cell after cell.
   */
  | { kind: "columns"; cells: IRBlock[][] }
  | { kind: "equation"; image?: ImageRef; text: string }
  /** The source's table of contents, as a place and nothing more: its entries
   *  and page numbers are the source's rendering of its own headings, which
   *  the IR already holds (written by the docx reader, `extractor/docx-reader/`). */
  | { kind: "toc" }
  /** A titled part of the document (workbook sheet). */
  | { kind: "section"; title?: string; blocks: IRBlock[] }
  /** The document's slides or pages, one tab each (25/09/2026). `title`
   *  is the tab's label; `blocks` its content, heading included. */
  | { kind: "tabs"; tabs: IRTab[] }
  /** The text of the slides a reader draws as a picture. Not body text: it feeds the conservation control, which EXCUSES these
   *  words (they are drawn, not lost), and the language detection. One SECTION per diagram slide: its
   *  `label` (« Slide N », a page label: `lib/page-labels.ts`), then its
   *  text as ONE paragraph — or one per chain of relations when the slide's
   *  connectors give an order (`breaks`) — each element's text joined by « · »
   *  (decision (5 ter), 25/09/2026). ONE block for the whole deck, at document
   *  level after the tabs (29/09/2026; option A of 27/09 already
   *  put them there, one per slide). A section without a
   *  label only lives inside a tab, before the reader gathers them. */
  | { kind: "diagramText"; sections: DiagramTextSection[] };

/** A table block of the IR (06/11/2026: named for the column-table test and the readers of one-row column bands). */
export type IRTable = Extract<IRBlock, { kind: "table" }>;

/** One section of a `diagramText` block. `breaks`: the indices in `inlines`
 *  where a new paragraph starts (strictly increasing, each above 0) — one
 *  paragraph per chain of relations of a diagram
 *  (`layout/diagram-graph.ts`); a paragraph break is not a character, so the
 *  diagram text never gains one. Absent: the whole section is one paragraph. It stays
 *  beside `inlines` rather than splitting them so that every walk over the
 *  inlines (links, language, translation) is unchanged. */
export interface DiagramTextSection {
  label?: string;
  /** The slide the section comes from: when present, the label can be written from the number in any language, `label`
   *  being the fallback (08/10/2026). */
  slideNumber?: number;
  inlines: Inline[];
  breaks?: number[];
  /** A SmartArt's outline: the level of each paragraph in the model's tree (`extractor/smartart.ts#readDataModelPieces`), one
   *  per paragraph `breaks` cuts, 0 for the first level. ITS PRESENCE MAKES THE SECTION BODY TEXT, the nested bullet
   *  list Word stores behind the picture; a slide's section carries none. All zeros when the model is not a
   *  tree: a flat list invents no structure. */
  levels?: number[];
  /** The words of a SmartArt's data model that its picture does not carry (`extractor/smartart-drawing.ts#findUndrawnWords`): a shape the
   *  drawer leaves out, a drawing kept out, a model richer than the saved drawing. The control counts them `smartart-not-drawn`, whereas
   *  the other words of the section are excused. Words as `lib/words.ts#wordsOf` cuts them. A SmartArt with NO drawing lists all its model
   *  words here (they are nowhere in the picture, decided 22/10/2026). */
  undrawn?: string[];
  /** The arrows of a diagram whose order we cannot give (hubs: a shape with
   *  several incoming arrows), one per target. Names only (a shape's first line, plain
   *  text): every word of the diagram is already in `inlines`, so a walk over
   *  the inlines (links, language) misses nothing. Decision,
   *  02/10/2026. */
  relations?: DiagramRelation[];
}

/** One target of a diagram and the shapes whose arrows point at it. */
export interface DiagramRelation {
  target: string;
  sources: string[];
}

/** One tab. A presentation's tab carries `slideNumber`, a PDF's tab `pageNumber`; never both. With either, `title` is only the
 *  extraction-time fallback: the label can be written from the rank. */
export type IRTab = {
  title: string;
  blocks: IRBlock[];
} & (
  | {
      /** A presentation's slide number (rank among the published slides). When present the label can be written in any
       *  language from it (`slideTabTitle`) and `title` is only the extraction-time fallback (08/10/2026). */
      slideNumber?: number;
      pageNumber?: never;
    }
  | {
      /** A PDF's page tab: its rank among the published tabs (1, 2, 3…), written `pdfPageTabTitle` in the page language. */
      pageNumber?: number;
      slideNumber?: never;
    }
);

export interface IRDoc {
  /** The document's main language as a BCP 47 tag (RFC 5646), detected from its words. */
  lang?: string;
  blocks: IRBlock[];
}
