/** A fill-in form's blank column is its field: a table that declares `keepsBlankColumns` keeps it (13/12/2026). */
import { describe, expect, it } from "vitest";

import type { IRBlock } from "./ir";
import { withoutEmptyTableParts } from "./table-empty-parts";

type TableBlock = Extract<IRBlock, { kind: "table" }>;

const label = (text: string): IRBlock[] => [{ kind: "paragraph", inlines: [{ text }] }];
const form = (keeps: boolean): TableBlock => ({
  kind: "table",
  ...(keeps ? { keepsBlankColumns: true as const } : {}),
  rows: [
    { cells: [{ blocks: label("Name") }, { blocks: [] }] },
    { cells: [{ blocks: label("Email") }, { blocks: [] }] },
  ],
  columnWidths: [1, 1],
});

describe("withoutEmptyTableParts — a form's blank column", () => {
  it("🔴 keeps the blank column of a table that declares keepsBlankColumns", () => {
    // FAILS WITH: [1, 1] — the blank column is dropped.
    expect(withoutEmptyTableParts(form(true))!.rows.map((row) => row.cells.length)).toStrictEqual([2, 2]);
    expect(withoutEmptyTableParts(form(true))!.columnWidths).toStrictEqual([1, 1]);
  });

  it("still drops it from any other table (the rule of 08/10/2026)", () => {
    expect(withoutEmptyTableParts(form(false))!.rows.map((row) => row.cells.length)).toStrictEqual([1, 1]);
  });
});
