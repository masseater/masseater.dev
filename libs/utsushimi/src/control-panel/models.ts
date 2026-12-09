import { Array as Arr, Effect, Option, Record as Rec, Schema, pipe } from "effect";
import { HttpClient, HttpClientResponse } from "effect/http";

import { KEPT_QUERY } from "#/config/index.ts";
import type { PanelParts } from "#/control-panel/parts.ts";

import { Dom } from "./dom.ts";

/** @hime5 utsushimi.models.model-name */
const MODEL_NAME = /^[\w-]+$/u;

/** @hime5 utsushimi.models.enough */
const ENOUGH = 2;

/** @hime5 utsushimi.models.entry */
const Entry = Schema.Struct({ name: Schema.String, label: Schema.optional(Schema.String) });

type ModelEntry = typeof Entry.Type;

/** @hime5 utsushimi.models.index-schema */
const IndexSchema = Schema.Struct({ models: Schema.Array(Schema.Unknown) });

const entriesOf = (models: readonly unknown[]): readonly ModelEntry[] =>
  pipe(
    models,
    Arr.map((model) => Schema.decodeUnknownOption(Entry)(model)),
    Arr.getSomes,
    Arr.filter((entry) => MODEL_NAME.test(entry.name)),
  );

const listOf = (
  assets: string,
): Effect.Effect<readonly ModelEntry[], never, HttpClient.HttpClient> =>
  pipe(
    HttpClient.get(`${assets}models/index.json`),
    Effect.flatMap(HttpClientResponse.filterStatusOk),
    Effect.flatMap((response) => response.json),
    Effect.flatMap(Schema.decodeUnknownEffect(IndexSchema)),
    Effect.map((index) => entriesOf(index.models)),
    Effect.orElseSucceed((): readonly ModelEntry[] => []),
  );

const reopen = (parts: PanelParts, model: string): void => {
  const query = new URLSearchParams();
  query.set("model", model);
  for (const key of KEPT_QUERY) {
    for (const value of Option.toArray(Rec.get(parts.query.kept, key))) {
      query.set(key, value);
    }
  }
  location.search = query.toString();
};

const fill = (parts: PanelParts, root: ParentNode, list: readonly ModelEntry[]): void => {
  const select = Dom.find(root, "#modelsel", HTMLSelectElement);
  for (const entry of list) {
    const option = Dom.el("option", { text: entry.label ?? entry.name, title: entry.name });
    option.value = entry.name;
    select.append(option);
  }
  select.value = parts.model;
  select.hidden = false;
  Dom.find(root, "#modelname", HTMLElement).hidden = true;
  select.addEventListener("change", () => {
    reopen(parts, select.value);
  });
};

const withOwn = (found: readonly ModelEntry[], model: string): readonly ModelEntry[] => {
  const listed = pipe(
    found,
    Arr.some((entry) => entry.name === model),
  );
  if (listed) {
    return found;
  }
  return [...found, { name: model }];
};

const load =
  (parts: PanelParts) =>
  (root: ParentNode): Effect.Effect<void, never, HttpClient.HttpClient> =>
    pipe(
      listOf(parts.query.assets),
      Effect.map((found) => {
        const list = withOwn(found, parts.model);
        if (Arr.isReadonlyArrayNonEmpty(found) && list.length >= ENOUGH) {
          fill(parts, root, list);
        }
        return list;
      }),
      Effect.asVoid,
    );

/**
 * @hime5 utsushimi.models.models
 * @internal
 */
export const Models = { load };
