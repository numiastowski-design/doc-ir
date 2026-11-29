/** The intermediate document every format is turned into and everything
 *  downstream reads: blocks, inline marks, tables and image references.
 *  NOT here: how each format produces it (`extractor/**`), what a model may do
 *  to it, nor how a consumer renders it as a page.
 *  Called by: every extractor, the pipeline modules, `lib/vision-port.ts`, and
 *  the consumers that render or inspect a read document. */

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
  /**
   * Storage reference of the bytes, `kvs:<key>` or `obj:<key>`. Absent right after
   * extraction: the extractor is pure and never writes to storage — raw bytes
   * travel alongside the IRDoc, keyed by sha256, until a consumer persists them
   * and fills this in. A renderer that names images after the sha256 never needs it.
   */
  payloadRef?: string;
  mimeType: string;
  /** Original file name inside the source archive, when known. */
  sourceName?: string;
  /** Width the image is DRAWN at in its source document, in points (1/72 in),
   *  when the source states it — the PDF path, and a .docx or Google Doc's
   *  `wp:extent` (`extractor/docx-reader/objects.ts`). Not the width of the
   *  file in pixels: a 1 353-px banner is drawn 487 pt wide (fixture 24).
   *  Absent: the renderer writes no width at all, never an invented one. */
  widthPt?: number;
  /** The file's OWN width in pixels, as its header declares it (PNG, JPEG,
   *  GIF; `extractor/image-pixel-width.ts`). The page never draws an image
   *  wider than this: an upscaled screenshot is blurry (G2
   *  24/09/2026). Absent (another format, or no drawn width to limit): the
   *  drawn width alone decides, as before. */
  pixelWidth?: number;
}

/** The Confluence section types a `columns` block can be written as (`ac:type`). Absent: the type is deduced from
 *  the NUMBER of cells, and it must match it — a `three_equal` holding four cells is degraded by Confluence into a
 *  `legacy-content` extension (measured by the publishing app, 04/11/2026). */
export type ColumnsLayout =
  | "two_equal"
  | "three_equal"
  | "four_equal"
  | "five_equal"
  | "two_left_sidebar"
  | "two_right_sidebar"
  | "three_with_sidebars";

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
  /** Optional column headers (first row of the rendered table). */
  headers?: string[];
  rows: string[][];
}

/** `sup` / `sub`: superscript and subscript (24/09/2026, Google Doc lot) —
 *  a consumer writes them as HTML `<sup>` / `<sub>`.
 *  Produced by the Google Doc dialect only, so far. */
export type InlineMark = "strong" | "em" | "underline" | "strike" | "sup" | "sub";

/** OUR internal href forms — `drive:<id>` (minted by
 *  `pipeline/normalize-links.ts` from an http Drive URL) and `#<name>` (an
 *  anchor a reader minted itself). A reader must never take either from a
 *  FILE's own declared target: a file spelling one would reach the
 *  renderer's internal handling with a provenance it never had. A rule of
 *  PROVENANCE — the scheme guard is the renderer's
 *  (`lib/link-schemes.ts#PUBLISHED_SCHEME`, arbitrage of 28/09/2026). */
export const INTERNAL_HREF_FORM = /^(?:drive:|#)/i;

/** The blocks of a tab with nothing to show: one empty paragraph, as the editor writes one in an empty tab (page 50429973).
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
  /** The text of this fragment. Always required, even when it carries an image: search, the alt text and any consumer
   *  that cannot render an image read it. */
  text: string;
  marks?: InlineMark[];
  /** The colour of the TEXT, exactly as the FILE states it: a `#rrggbb`, or a colour keyword the file names
   *  (`w:highlight` writes « yellow », not a value). NEVER a colour we worked out: a theme reference is left out
   *  rather than resolved, because resolving it means a correspondence table of our own, which is refused. */
  color?: string;
  /** The colour BEHIND the text (`w:highlight`, or the shading fill the file gives), under the same rule as `color`. */
  background?: string;
  /** External href, or internal link target as `drive:<sourceFileId>` (rewritten by renderer),
   *  or `#<name>`: a link to the anchor `<name>` of this same page (see `anchor`). */
  href?: string;
  /** This inline IS an anchor target named `<name>`, with empty `text`: the
   *  renderer writes an anchor in its place, the target of
   *  `#<name>` links (docx bookmarks, checkpoint A). Only anchors some link
   *  targets are written. */
  anchor?: string;
  /** An image inside the line of text, where an `image` block would take a line of its own and break the sentence (a
   *  legend whose key is a coloured disc holding a digit). The renderer puts the image in place of `text`, which
   *  becomes its alt text: otherwise the digit would show twice. */
  image?: ImageRef;
}

/** A paragraph's alignment, when its source DECLARES one the page keeps
 *  (checkpoint A, 24/09/2026): center and right; left is a page's
 *  default and is never written. Written only by
 *  formats that declare it (docx `w:jc`) — never inferred from a PDF's
 *  geometry. Absent: the renderer writes nothing. */
export type BlockAlign = "right" | "center";

export type IRBlock =
  | { kind: "heading"; level: 1 | 2 | 3 | 4 | 5 | 6; inlines: Inline[]; align?: BlockAlign }
  /** `size: "small"`: a paragraph smaller than the body of its page (notes of a PDF column; 05/11/2026). A consumer
   *  writes its own small-text form. */
  | { kind: "paragraph"; inlines: Inline[]; align?: BlockAlign; size?: "small" }
  /** `start`: only meaningful for `ordered` — an explicit restart point (docx
   *  `<w:numPr>` renumbering, HTML `<ol start="N">`), confirmed live
   *  (04/09/2026) to render correctly as standard HTML `<ol start>`.
   *  Omitted means "start at 1", never written as `1` itself. */
  | { kind: "list"; ordered: boolean; items: IRBlock[][]; start?: number }
  | {
      kind: "table";
      /** `"image"`: the table is as wide as the image its first cell opens with (the figure of a PDF page, lifted out of
       *  its columns with its caption — 05/11/2026). */
      width?: "image";
      /** `true`: a one-cell table born from a closed rectangle DRAWN around a block of a PDF column (the boxed masthead of a
       *  bulletin; `extractor/pdf-framed-blocks.ts`, 06/11/2026). THE ONLY table a renderer is meant to keep nested
       *  inside a cell: the publishing app flattens every other nested table so the page stays searchable (decision of
       *  29/09/2026, which the .docx readers rely on). Written by the PDF reader only, under its `framed` option, which
       *  is off by default. */
      framed?: true;
      rows: {
        cells: { blocks: IRBlock[]; colspan?: number; rowspan?: number; header?: boolean }[];
      }[];
      /** Relative column widths, one per column of the grid. Only the proportions count; the renderer turns them into
       *  the page's unit. Without them the page shares the width about equally, and a wide column of prose folds to
       *  one word per line. Optional: a reader that measures no geometry writes none. */
      columnWidths?: number[];
    }
  /** `alt` is the source document's own alt text, published with the picture. (A `vision` text, read by AI from the picture and
   *  published in a collapsed block, was removed on 19/10/2026: no producer since 17/09/2026, collapsed blocks dropped everywhere.) */
  | { kind: "image"; ref: ImageRef; alt?: string }
  | {
      kind: "chart";
      image?: ImageRef;
      data: TableData;
      title?: string;
      /** Set by the chart reader when a drawing states this chart faithfully (`ChartDrawing`). */ drawing?: ChartDrawing;
      /** Axis titles NOT carried by the table's top-left cell, in document order: a consumer publishes each as a labelled line under the
       *  table; `x` the category axis (or a scatter's horizontal value axis), `y` a value axis, `z` a series (depth) axis. */ axisTitles?: {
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
   * The publishing app writes it as a layout section only for a TOP-LEVEL block, since its page format allows a layout at the top level
   * alone. Below the top level (a cell, a list item, a note, a section) a consumer flattens the cells, cell after cell.
   */
  | { kind: "columns"; cells: IRBlock[][]; layout?: ColumnsLayout }
  | { kind: "equation"; image?: ImageRef; text: string }
  /** The source's table of contents, as a place and nothing more: its entries
   *  and page numbers are the source's rendering of its own headings, and the
   *  page rebuilds them from ITS headings (written by the docx reader,
   *  `extractor/docx-reader/`). */
  | { kind: "toc" }
  /** A titled part of the page (workbook tab). */
  | { kind: "section"; title?: string; blocks: IRBlock[] }
  /** Tabs of the page, one per slide of a presentation (25/09/2026:
   *  a slide is a tab of the page). `title`
   *  is the tab's label; `blocks` its content, heading included. */
  | { kind: "tabs"; tabs: IRTab[] }
  /** The text of the slides drawn as our SVG. NOT published (19/10/2026: no collapsed block
   *  on a page any more): it feeds the conservation control, which EXCUSES these words (a diagram is published as a drawing only
   *  22/10/2026: its drawn words are not lost), and the language detection. One SECTION per diagram slide: its
   *  `label` (« Slide N », a page label: `lib/page-labels.ts`), then its
   *  text as ONE paragraph — or one per chain of relations when the slide's
   *  connectors give an order (`breaks`) — each element's text joined by « · »
   *  (decision (5 ter), 25/09/2026). ONE block for the whole deck, at page
   *  level after the tabs (29/09/2026; option A of 27/09 already
   *  put them there, one per slide). A section without a
   *  label only lives inside a tab, before the extractor gathers them. */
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
  /** The slide the section comes from: when present the renderer labels it from the number in the page language, `label`
   *  being the fallback (08/10/2026). */
  slideNumber?: number;
  inlines: Inline[];
  breaks?: number[];
  /** A SmartArt's outline: the level of each paragraph in the model's tree (`extractor/smartart.ts#readDataModelPieces`), one
   *  per paragraph `breaks` cuts, 0 for the first level. ITS PRESENCE IS WHAT PUBLISHES THE SECTION, as the nested bullet
   *  list Word stores behind the picture; a slide's section carries none and stays off the page. All zeros when the model is not a
   *  tree: a flat list invents no structure. */
  levels?: number[];
  /** The words of a SmartArt's data model that its picture does not carry (`extractor/smartart-drawing.ts#findUndrawnWords`): a shape the
   *  drawer leaves out, a drawing kept out, a model richer than the saved drawing. The control counts them `smartart-not-drawn`, whereas
   *  the other words of the section are excused. Words as `lib/words.ts#wordsOf` cuts them. A SmartArt with NO drawing lists all its model
   *  words here (they are nowhere on the page, decided 22/10/2026). */
  undrawn?: string[];
  /** The arrows of a diagram whose order we cannot give (hubs: a shape with
   *  several incoming arrows), one per target, published after the
   *  paragraphs as « target ← source, source » (by a consumer). Names only (a shape's first line, plain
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
 *  extraction-time fallback: the renderer writes the label from the rank. */
export type IRTab = {
  title: string;
  blocks: IRBlock[];
} & (
  | {
      /** A presentation's slide number (rank among the published slides). When present the renderer writes the label in the
       *  PAGE language from it (`slideTabTitle`) and `title` is only the extraction-time fallback (08/10/2026). */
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
  /** BCP-47, detected programmatically (no AI). */
  lang?: string;
  blocks: IRBlock[];
}
