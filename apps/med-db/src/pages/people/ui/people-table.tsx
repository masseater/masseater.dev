import { TableBody } from "@masseater.dev/ui/table";
import { useSuspenseQuery } from "@tanstack/react-query";
import { getRouteApi } from "@tanstack/react-router";
import { Array, pipe } from "effect";
import type { ReactNode } from "react";

import { filterPeople, publishedQueries } from "#/entities/catalog/index.ts";
import { useRevealed } from "#/shared/ui/revealed.tsx";
import { TableHeadings } from "#/shared/ui/table-headings.tsx";
import { Table } from "#/shared/ui/table.tsx";

import { PersonRow } from "./person-row.tsx";

const route = getRouteApi("/people/");

const HEADINGS = ["名前", "担当パート"];

export const PeopleTable = ({ label }: Readonly<{ label: string }>): ReactNode => {
  const filter = route.useSearch();
  const { data: people } = useSuspenseQuery({
    ...publishedQueries.people,
    select: filterPeople(filter),
  });
  const { shown, more } = useRevealed("people", people);
  return (
    <Table label={label} more={more}>
      <TableHeadings labels={HEADINGS} />
      <TableBody>
        {pipe(
          shown,
          Array.map((person) => <PersonRow key={person.id} person={person} />),
        )}
      </TableBody>
    </Table>
  );
};
