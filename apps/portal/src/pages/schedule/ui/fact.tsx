import type { ReactNode } from "react";

export const Fact = ({
  children,
  label,
}: Readonly<{ children: ReactNode; label: string }>): ReactNode => (
  <div className="flex gap-4">
    <dt className="text-muted-foreground w-24 shrink-0">{label}</dt>
    <dd className="min-w-0 break-words">{children}</dd>
  </div>
);
