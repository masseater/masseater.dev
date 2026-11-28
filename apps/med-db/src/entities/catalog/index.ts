export { catalogQueries } from "./api/queries.ts";
export type { PersonDetail, SearchResults, SongDetail, VideoDetail } from "./api/types.ts";
export {
  CorrectEntryInput,
  ENTRY,
  ENTRY_KINDS,
  DeleteEntryInput,
  FindInput,
  GetEntryInput,
  MergeEntriesInput,
  RegisterVideoInput,
} from "./model/tool-input.ts";
export type {
  EntryKind,
  PartChangesInput,
  PartInput,
  PersonMergeInput,
  SongChangesInput,
  SongMergeInput,
  VideoChangesInput,
} from "./model/tool-input.ts";
export { EntryOutput, FoundOutput, RegisteredOutput, RemovedOutput } from "./model/tool-output.ts";
