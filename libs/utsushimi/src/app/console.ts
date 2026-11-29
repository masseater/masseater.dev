import { Effect } from "effect";
import type { HttpClient } from "effect/http";

import type { Avatar } from "#/entities/rig/index.ts";
import { LipSaved } from "#/features/sync-lips/index.ts";
import type { Puppet } from "#/widgets/avatar/index.ts";
import { mount } from "#/widgets/control-panel/index.ts";
import type { PanelHandle } from "#/widgets/control-panel/index.ts";

import type { ViewerQuery } from "./query.ts";
import { Senses } from "./senses.ts";
import type { Staged } from "./setup.ts";

const open = (
  staged: Staged,
  at: {
    readonly avatar: Avatar;
    readonly puppet: Puppet;
    readonly query: ViewerQuery;
    readonly canvas: HTMLCanvasElement;
  },
): Effect.Effect<
  { readonly senses: Senses; readonly panel: PanelHandle },
  never,
  HttpClient.HttpClient
> => {
  const lip = LipSaved.load();
  const senses = new Senses(staged.director, { lip, assets: at.query.assets });
  return Effect.map(
    mount({
      model: at.query.model,
      spec: at.avatar.spec,
      director: staged.director,
      tuning: staged.tuning,
      physics: at.puppet.physics,
      diffKeys: at.puppet.diffKeys,
      view: staged.view,
      showHair: staged.showHair,
      keys: staged.keys,
      lip,
      senses,
      query: at.query,
      canvas: at.canvas,
    }),
    (panel) => ({ senses, panel }),
  );
};

/** @internal */
export const Console = { open };
