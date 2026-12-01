import { Table as BaseTable } from "@masseater.dev/ui/table";
import type { ReactNode } from "react";

export const Table = ({
  label,
  more,
  children,
}: Readonly<{ label: string; more?: ReactNode; children: ReactNode }>): ReactNode => (
  <>
    <BaseTable label={label} containerClassName="bg-card rounded-xl border">
      {children}
    </BaseTable>
    {more}
  </>
);
