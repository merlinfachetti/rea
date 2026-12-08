import * as t from "@babel/types";
import { describe, expect, it } from "vitest";

import {
  semanticNormalizeCapturedSelections,
  semanticShiftCapturedSelections,
  type SemanticCapturedSelection,
} from "./javascriptSemanticProjectedSources.js";

const at = (name: string): t.Node => t.identifier(name);

describe("captured selection normalization", () => {
  it("reuses a list that already has one capture per increasing depth", () => {
    const selections: readonly SemanticCapturedSelection[] = [
      { at: at("a"), depth: 1 },
      { at: at("b"), depth: 3, ownEnumerable: true },
    ];

    expect(semanticNormalizeCapturedSelections(selections)).toBe(selections);
    expect(semanticNormalizeCapturedSelections(selections, 3)).toBe(selections);
  });

  it("keeps the last capture at a repeated depth and orders by depth", () => {
    const first = { at: at("first"), depth: 2 };
    const last = { at: at("last"), depth: 2 };
    const shallow = { at: at("shallow"), depth: 1 };

    expect(
      semanticNormalizeCapturedSelections([first, shallow, last]),
    ).toStrictEqual([shallow, last]);
  });

  it("drops captures deeper than the remaining path or at depth zero", () => {
    const root = { at: at("root"), depth: 0 };
    const kept = { at: at("kept"), depth: 1 };
    const deep = { at: at("deep"), depth: 2 };

    expect(
      semanticNormalizeCapturedSelections([root, kept, deep], 1),
    ).toStrictEqual([kept]);
    expect(semanticNormalizeCapturedSelections([deep], 1)).toBeUndefined();
  });

  it("returns no list when no capture applies", () => {
    expect(semanticNormalizeCapturedSelections(undefined)).toBeUndefined();
    expect(semanticNormalizeCapturedSelections([])).toBeUndefined();
  });

  it("answers a repeated shift of one list with the same result", () => {
    const selections: readonly SemanticCapturedSelection[] = [
      { at: at("a"), depth: 1 },
      { at: at("b"), depth: 2 },
    ];

    const shifted = semanticShiftCapturedSelections(selections, -1);
    expect(shifted).toStrictEqual([{ ...selections[1], depth: 1 }]);
    expect(semanticShiftCapturedSelections(selections, -1)).toBe(shifted);
    expect(semanticShiftCapturedSelections(selections, 1)).toStrictEqual([
      { ...selections[0], depth: 2 },
      { ...selections[1], depth: 3 },
    ]);
    expect(semanticShiftCapturedSelections(selections, 0)).toBe(selections);
  });

  it("shifts captures without retaining ones consumed by the prefix", () => {
    const consumed = { at: at("consumed"), depth: 1 };
    const remaining = { at: at("remaining"), depth: 2 };

    expect(
      semanticShiftCapturedSelections([consumed, remaining], -1),
    ).toStrictEqual([{ ...remaining, depth: 1 }]);
  });
});
