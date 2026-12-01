import { TableBody } from "@masseater.dev/ui/table";
import { Array, pipe } from "effect";
import type { ReactNode } from "react";

import { usePerson } from "#/pages/person/api/use-person.ts";
import { useRevealed } from "#/shared/ui/revealed.tsx";
import { TableHeadings } from "#/shared/ui/table-headings.tsx";
import { Table } from "#/shared/ui/table.tsx";

import { CreditRow } from "./credit-row.tsx";

const HEADINGS = ["メドレー", "No.", "曲", "担当"];

export const CreditsTable = ({ label }: Readonly<{ label: string }>): ReactNode => {
  const { credits } = usePerson();
  const { shown, more } = useRevealed("credits", credits);
  return (
    <Table label={label} more={more}>
      <TableHeadings labels={HEADINGS} />
      <TableBody>
        {pipe(
          shown,
          Array.map((credit) => (
            <CreditRow key={`${credit.part.id.toString()}-${credit.role}`} credit={credit} />
          )),
        )}
      </TableBody>
    </Table>
  );
};
