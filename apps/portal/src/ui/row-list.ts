import type { verbatim } from "@r_masseater/plover";
import { List } from "@r_masseater/plover/ui";
import type { Html } from "effect/ui/html";

type LocalizedText = ReturnType<typeof verbatim>;

/** @stability experimental */
export const RowList = <Msg>({
  html,
  label,
}: Readonly<{ html: Html.H<Msg>; label: LocalizedText }>): ReturnType<Html.H<Msg>["ul"]["attr"]> =>
  List(html.ul, { divided: true }).attrs({ "aria-label": label, role: "list" });
