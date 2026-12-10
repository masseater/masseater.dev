import { Effect } from "effect";
import type { HttpClient } from "effect/http";

import type { Puppet } from "#/avatar/index.ts";
import { mount } from "#/control-panel/index.ts";
import type { PanelHandle } from "#/control-panel/index.ts";
import type { Avatar } from "#/rig/index.ts";
import { LipSaved } from "#/sync-lips/index.ts";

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

/**
 * @hime5 utsushimi.console.console
 * @internal
 */
export const Console = { open };
