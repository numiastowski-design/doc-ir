/**
 * The shapes of the IR that come from a norm, held at the type level: a field renamed, widened or narrowed fails the
 * typecheck here (`npm run typecheck` compiles the tests). The runtime assertions only keep vitest from reporting an
 * empty file.
 * Run: npx vitest run src/lib/ir.types.test.ts && npm run typecheck
 */
import { describe, expect, expectTypeOf, it } from "vitest";

import type { ChartBarDirection, ChartDrawing, ChartPlot, IRBlock, ImageRef } from "./ir";

/** The part of a drawing that names how it is drawn, union member by union member. */
type DrawingKind<D> = D extends unknown ? Omit<D, "values" | "categoriesReversed"> : never;

describe("ChartDrawing speaks ECMA-376 Part 1 §21.2", () => {
  it("names the plot group and the bar direction in the norm's own words", () => {
    expectTypeOf<ChartPlot>().toEqualTypeOf<"bar" | "line" | "pie" | "doughnut">();
    expectTypeOf<ChartBarDirection>().toEqualTypeOf<"bar" | "col">();
    expect(true).toBe(true);
  });

  it("holds exactly seven drawings (four bar ones), one per component a reader emits", () => {
    expectTypeOf<DrawingKind<ChartDrawing>>().toEqualTypeOf<
      | { plot: "bar"; barDirection: "bar" | "col"; grouping: "clustered" | "stacked" }
      | { plot: "line"; grouping: "standard" }
      | { plot: "pie" }
      | { plot: "doughnut" }
    >();
    expect(true).toBe(true);
  });

  it("refuses a combination the norm does not have", () => {
    // @ts-expect-error a pie has no bar direction
    const pie: ChartDrawing = { plot: "pie", barDirection: "col", values: [] };
    // @ts-expect-error a bar chart names its direction
    const bar: ChartDrawing = { plot: "bar", grouping: "clustered", values: [] };
    expect([pie, bar]).toHaveLength(2);
  });
});

describe("blocks hold document facts only", () => {
  it("a columns block holds its cells and nothing that names a rendering", () => {
    expectTypeOf<Extract<IRBlock, { kind: "columns" }>>().toEqualTypeOf<{ kind: "columns"; cells: IRBlock[][] }>();
    expect(true).toBe(true);
  });

  it("an image reference names no storage", () => {
    expectTypeOf<ImageRef>().not.toHaveProperty("payloadRef");
    expect(true).toBe(true);
  });
});
