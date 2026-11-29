import { Array as Arr, pipe } from "effect";
import type { ReactNode } from "react";

export type Destination = Readonly<{ name: string; description: string; href: string }>;

export const LinkList = ({
  label,
  destinations,
}: Readonly<{ label: string; destinations: readonly Destination[] }>): ReactNode => (
  <ul aria-label={label} className="flex flex-col gap-2" role="list">
    {pipe(
      destinations,
      Arr.map(({ name, description, href }) => (
        <li key={`${name}:${href}`}>
          <a className="underline underline-offset-4" href={href}>
            {name}
          </a>
          <span className="text-muted-foreground ml-2">{description}</span>
        </li>
      )),
    )}
  </ul>
);
