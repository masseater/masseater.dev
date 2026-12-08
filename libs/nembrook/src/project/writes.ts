import { Struct } from "effect";

import { Write } from "#/api/index.ts";
import type { DocWrite } from "#/api/index.ts";

import type { Block, IdeaDraft, JoinNote, Project } from "./docs.ts";

/** @hime5 nembrook.writes.projects */
const PROJECTS = "projects";

/** @hime5 nembrook.writes.prefix */
const PREFIX = { project: "p", block: "b", idea: "i" } as const;

const folder = (project: string, name: string): string => `${PROJECTS}/${project}/${name}`;

/** @stability experimental */
export const addProject = (project: Omit<Project, "id">): DocWrite =>
  Write.Add({ path: PROJECTS, prefix: PREFIX.project, data: project });

/** @stability experimental */
export const patchProject = ({
  id,
  patch,
}: Readonly<{ id: string; patch: Partial<Omit<Project, "id">> }>): DocWrite =>
  Write.Update({ path: PROJECTS, id, data: patch });

/** @stability experimental */
export const addBlock = ({
  project,
  block,
}: Readonly<{ project: string; block: Omit<Block, "id"> }>): DocWrite =>
  Write.Add({ path: folder(project, "blocks"), prefix: PREFIX.block, data: block });

/** @stability experimental */
export const saveBlock = ({
  project,
  block,
}: Readonly<{ project: string; block: Block }>): DocWrite =>
  Write.Set({ path: folder(project, "blocks"), id: block.id, data: Struct.omit(block, ["id"]) });

/** @stability experimental */
export const removeBlock = ({ project, id }: Readonly<{ project: string; id: string }>): DocWrite =>
  Write.Remove({ path: folder(project, "blocks"), id });

/** @stability experimental */
export const saveJoinNote = ({
  project,
  note,
}: Readonly<{ project: string; note: JoinNote }>): DocWrite =>
  Write.Set({ path: folder(project, "joins"), id: note.id, data: Struct.omit(note, ["id"]) });

/** @stability experimental */
export const addIdea = ({
  project,
  idea,
}: Readonly<{ project: string; idea: IdeaDraft }>): DocWrite =>
  Write.Add({ path: folder(project, "ideas"), prefix: PREFIX.idea, data: idea });

/** @stability experimental */
export const removeIdea = ({ project, id }: Readonly<{ project: string; id: string }>): DocWrite =>
  Write.Remove({ path: folder(project, "ideas"), id });
