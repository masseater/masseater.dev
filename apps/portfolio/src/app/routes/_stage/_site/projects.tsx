import { createFileRoute } from "@tanstack/react-router";

import { validateTagSearch } from "#/features/filter-by-tag/index.ts";
import { loadProjects, projectsHead, ProjectsPage } from "#/pages/projects/index.ts";

export const Route = createFileRoute("/_stage/_site/projects")({
  validateSearch: validateTagSearch,
  loader: loadProjects,
  head: projectsHead,
  component: ProjectsPage,
});
