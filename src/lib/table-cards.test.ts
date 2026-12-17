/** A table whose every cell is a card (a number and its sentence on a filled panel, 17/12/2026): the flag survives
 *  the removal of empty table parts, and a table without it carries none. */
import { describe, expect, it } from "vitest";

import type { IRBlock } from "./ir";
import { withoutEmptyTableParts } from "./table-empty-parts";

type TableBlock = Extract<IRBlock, { kind: "table" }>;

const card = (number: string, sentence: string): IRBlock[] => [
  { kind: "paragraph", inlines: [{ text: number, marks: ["strong"] }] },
  { kind: "paragraph", inlines: [{ text: sentence }] },
];

// FAILS WITH (17/12/2026): tsc TS2353 « Object literal may only specify known properties, and 'cards' does not exist
// in type '{ kind: "table"; … }' » — the IR had no way to say that each cell is a card.
const cards: TableBlock = {
  kind: "table",
  cards: true,
  rows: [
    { cells: [{ blocks: card("63", "large firms") }, { blocks: card("244", "look-alikes") }] },
    { cells: [{ blocks: card("16", "new ones") }, { blocks: card("241", "show no site") }] },
  ],
};

describe("table cards flag", () => {
  it("survives withoutEmptyTableParts", () => {
    expect(withoutEmptyTableParts(cards)?.cards).toBe(true);
  });

  it("is absent from a plain table", () => {
    const { cards: _flag, ...plain } = cards;
    void _flag;
    expect(withoutEmptyTableParts(plain)?.cards).toBeUndefined();
  });
});
