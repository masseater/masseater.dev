import { describe, expect, it } from "@effect/vitest";
import { Option } from "effect";

import type { TraitState } from "./trait-state.ts";
import { candidatesOf } from "./trait-vector.ts";

const traitOf = (id: number): TraitState => ({
  key: { existing: id },
  kind: "preference",
  scope: "global",
  statement: "",
  why: "",
  status: "active",
  supersededBy: Option.none(),
  evidence: [],
});

/** @hime5 watashi-mcp.trait-vector.test.east */
const EAST = 1;

/** @hime5 watashi-mcp.trait-vector.test.north */
const NORTH = 2;

/** @hime5 watashi-mcp.trait-vector.test.west */
const WEST = 3;

/** @hime5 watashi-mcp.trait-vector.test.unembedded */
const UNEMBEDDED = 4;

/** @hime5 watashi-mcp.trait-vector.test.orthogonal */
const ORTHOGONAL = 0;

/** @hime5 watashi-mcp.trait-vector.test.unit */
const UNIT = 1;

/** @hime5 watashi-mcp.trait-vector.test.long */
const LONG = 100;

/** @hime5 watashi-mcp.trait-vector.test.short */
const SHORT = 0.01;

/** @hime5 watashi-mcp.trait-vector.test.back */
const BACK = -1;

/** @hime5 watashi-mcp.trait-vector.test.steep */
const STEEP = 5;

/** @hime5 watashi-mcp.trait-vector.test.neighbourhood */
const neighbourhood = {
  traits: [traitOf(EAST), traitOf(NORTH), traitOf(WEST)],
  vectors: {
    "owner_trait:1": [LONG, ORTHOGONAL],
    "owner_trait:2": [ORTHOGONAL, SHORT],
    "owner_trait:3": [BACK, ORTHOGONAL],
  },
};

describe("candidatesOf", () => {
  it("向きの近い順に並べ、ベクトルの長さでは順を変えない", () => {
    const candidates = candidatesOf({
      ...neighbourhood,
      sources: [{ ref: "note:1", vector: [UNIT, STEEP] }],
    });

    expect(candidates).toStrictEqual({
      "note:1": ["owner_trait:2", "owner_trait:1", "owner_trait:3"],
    });
  });

  it("ベクトルの無い特性は候補にしない", () => {
    const candidates = candidatesOf({
      traits: [...neighbourhood.traits, traitOf(UNEMBEDDED)],
      vectors: neighbourhood.vectors,
      sources: [{ ref: "note:1", vector: [UNIT, ORTHOGONAL] }],
    });

    expect(candidates["note:1"]).toStrictEqual(["owner_trait:1", "owner_trait:2", "owner_trait:3"]);
  });
});
