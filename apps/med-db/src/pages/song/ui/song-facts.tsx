import { TableBody } from "@masseater.dev/ui/table";
import { Array as Arr, pipe } from "effect";
import type { ReactNode } from "react";

import { useSong } from "#/pages/song/api/use-song.ts";
import { Table } from "#/shared/ui/table.tsx";

import { FactRow } from "./fact-row.tsx";

const LABEL = "原曲情報";

export const SongFacts = (): ReactNode => {
  const { facts } = useSong();
  return (
    Arr.isReadonlyArrayNonEmpty(facts) && (
      <Table label={LABEL}>
        <TableBody>
          {pipe(
            facts,
            Arr.map((fact) => <FactRow key={fact.name} name={fact.name} value={fact.value} />),
          )}
        </TableBody>
      </Table>
    )
  );
};
