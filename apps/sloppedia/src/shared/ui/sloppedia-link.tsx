import type { LinkProps } from "@masseater.dev/sloppedia";
import { Link } from "@tanstack/react-router";
import { Match, pipe } from "effect";
import type { ReactNode } from "react";

export const SloppediaLink = ({ target, href, className, children }: LinkProps): ReactNode =>
  pipe(
    Match.value(target),
    Match.discriminatorsExhaustive("page")({
      main: () => (
        <Link className={className} to="/">
          {children}
        </Link>
      ),
      categories: () => (
        <Link className={className} to="/categories">
          {children}
        </Link>
      ),
      category: ({ name }) => (
        <Link className={className} hash={name} to="/categories">
          {children}
        </Link>
      ),
      article: (article) => (
        <Link className={className} params={article} to="/$slug">
          {children}
        </Link>
      ),
      home: () => (
        <a className={className} href={href}>
          {children}
        </a>
      ),
    }),
  );
