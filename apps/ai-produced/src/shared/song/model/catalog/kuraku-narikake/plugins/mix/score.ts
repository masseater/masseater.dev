import { scoreOf } from "@masseater.dev/fumx-studio/studio";

import automation from "#/shared/song/model/catalog/kuraku-narikake/plugins/mix/score/automation.json";
import cues from "#/shared/song/model/catalog/kuraku-narikake/plugins/mix/score/cues.json";
import sections from "#/shared/song/model/catalog/kuraku-narikake/plugins/mix/score/sections.json";
import tracks from "#/shared/song/model/catalog/kuraku-narikake/plugins/mix/score/tracks.json";

import { AutomationSchema, CuesSchema, MixSchema, SectionsSchema } from "./score-schema.ts";

/** @hime5 ai-produced.score.cues */
export const CUES = scoreOf(CuesSchema)("cues", cues);

/** @hime5 ai-produced.score.automation */
export const AUTOMATION = scoreOf(AutomationSchema)("automation", automation);

/** @hime5 ai-produced.score.sections */
export const SECTIONS = scoreOf(SectionsSchema)("sections", sections);

/** @hime5 ai-produced.score.mix */
export const MIX = scoreOf(MixSchema)("tracks", tracks);
