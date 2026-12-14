import { verbatim } from "@masseater.dev/plover";
import type { LocalizedText } from "@masseater.dev/plover";
import { Array as Arr, Option, pipe } from "effect";
import type { IconNode } from "lucide";
import {
  CalendarRange,
  FileText,
  History,
  House,
  KeyRound,
  MessagesSquare,
  NotebookPen,
  Presentation,
  Timer,
  UserRound,
  Wallet,
} from "lucide";

import { messages } from "#/config/index.ts";

import { AppRoute } from "./routes.ts";
import type { AppRouteValue } from "./routes.ts";

/**
 * @hime5 portal.routes.nav.nav-item
 * @stability experimental
 */
export type NavItem = Readonly<{
  key: string;
  label: () => LocalizedText;
  route: AppRouteValue;
  icon: IconNode;
}>;

/**
 * @hime5 portal.routes.nav.nav-group
 * @stability experimental
 */
export type NavGroup = Readonly<{
  key: string;
  label: () => LocalizedText;
  items: readonly NavItem[];
}>;

/**
 * @hime5 portal.nav.home
 * @stability experimental
 */
export const HOME: NavItem = {
  key: "Home",
  label: () => messages.text("navHome"),
  route: AppRoute.Home({ search: {} }),
  icon: House,
};

/**
 * @hime5 portal.nav.top-group
 * @stability experimental
 */
export const TOP_GROUP: NavGroup = {
  key: "top",
  label: () => messages.text("navTop"),
  items: [HOME],
};

/**
 * @hime5 portal.nav.nav-groups
 * @stability experimental
 */
export const NAV_GROUPS: readonly NavGroup[] = [
  {
    key: "watashi",
    label: () => verbatim("watashi"),
    items: [
      {
        key: "Timeline",
        label: () => messages.text("navTimeline"),
        route: AppRoute.Timeline(),
        icon: History,
      },
      {
        key: "Records",
        label: () => messages.text("navRecords"),
        route: AppRoute.Records({ search: {} }),
        icon: NotebookPen,
      },
      {
        key: "Memos",
        label: () => messages.text("navMemos"),
        route: AppRoute.Memos({ search: {} }),
        icon: FileText,
      },
      {
        key: "Weeks",
        label: () => messages.text("navWeeks"),
        route: AppRoute.Weeks({ search: {} }),
        icon: CalendarRange,
      },
      {
        key: "Profile",
        label: () => messages.text("navProfile"),
        route: AppRoute.Profile({ search: {} }),
        icon: UserRound,
      },
      {
        key: "Conversations",
        label: () => messages.text("navConversations"),
        route: AppRoute.Conversations(),
        icon: MessagesSquare,
      },
    ],
  },
  {
    key: "manage",
    label: () => messages.text("navManage"),
    items: [
      {
        key: "Money",
        label: () => messages.text("navMoney"),
        route: AppRoute.Money({ search: {} }),
        icon: Wallet,
      },
      {
        key: "Slides",
        label: () => messages.text("navSlides"),
        route: AppRoute.Slides({ search: {} }),
        icon: Presentation,
      },
      {
        key: "Credentials",
        label: () => messages.text("navCredentials"),
        route: AppRoute.Credentials(),
        icon: KeyRound,
      },
      {
        key: "Schedules",
        label: () => messages.text("navSchedules"),
        route: AppRoute.Schedules(),
        icon: Timer,
      },
    ],
  },
];

type Tag = AppRouteValue["_tag"];

/** @hime5 portal.routes.nav.place */
type Place = Readonly<{ section: Tag; detail: Option.Option<LocalizedText> }>;

const own = (section: Tag): Place => ({ section, detail: Option.none() });

const child = (section: Tag, detail: string): Place => ({
  section,
  detail: Option.some(verbatim(detail)),
});

const placeOf = (route: AppRouteValue): Place =>
  AppRoute.match(route, {
    Home: () => own("Home"),
    Timeline: () => own("Timeline"),
    Records: () => own("Records"),
    Memos: () => own("Memos"),
    Memo: ({ params }) => child("Memos", `${params.project} / ${params.name}`),
    Weeks: () => own("Weeks"),
    Profile: () => own("Profile"),
    Conversations: () => own("Conversations"),
    Conversation: ({ params }) => child("Conversations", params.session),
    Money: () => own("Money"),
    Slides: () => own("Slides"),
    Credentials: () => own("Credentials"),
    Schedules: () => own("Schedules"),
    Schedule: ({ params }) => child("Schedules", params.id),
    Search: () => own("Search"),
    NotFound: () => own("NotFound"),
  });

const pairsOf = (group: NavGroup): readonly (readonly [NavGroup, NavItem])[] =>
  pipe(
    group.items,
    Arr.map((item) => [group, item] as const),
  );

/** @hime5 portal.nav.items */
const ITEMS: readonly (readonly [NavGroup, NavItem])[] = pipe(
  NAV_GROUPS,
  Arr.flatMap((group) => pairsOf(group)),
);

/** @stability experimental */
export const isActive = (route: AppRouteValue, item: NavItem): boolean =>
  AppRoute.isAnyOf([placeOf(route).section])(item.route);

/** @stability experimental */
export const sectionOf = (route: AppRouteValue): Option.Option<readonly [NavGroup, NavItem]> =>
  pipe(
    ITEMS,
    Arr.findFirst(([, item]) => isActive(route, item)),
  );

/** @stability experimental */
export const detailOf = (route: AppRouteValue): Option.Option<LocalizedText> =>
  placeOf(route).detail;
