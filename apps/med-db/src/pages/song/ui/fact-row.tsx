import { TableRow } from "@masseater.dev/ui/table";
import type { ReactNode } from "react";

import { TableCell } from "#/shared/ui/table-cell.tsx";

export const FactRow = ({ name, value }: Readonly<{ name: string; value: string }>): ReactNode => (
  <TableRow>
    <TableCell variant="muted">{name}</TableCell>
    <TableCell>{value}</TableCell>
  </TableRow>
);
