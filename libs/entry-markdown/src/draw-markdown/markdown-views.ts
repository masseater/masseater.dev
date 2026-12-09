import { Option, Schema, pipe } from "effect";
import { UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { PreviewCard } from "effect/ui/kit";

import { drawChildren } from "./jsx-runtime.ts";
import type { Child, Component } from "./jsx-runtime.ts";

/**
 * @stability experimental
 * @hime5 entry-markdown.draw-markdown.markdown-views.children
 */
export type Children = Readonly<{ children?: Child }>;

/**
 * @stability experimental
 * @hime5 entry-markdown.draw-markdown.markdown-views.footnote-props
 */
export type FootnoteProps = Children & Readonly<{ href: string; id: string; label: string }>;

/**
 * @stability experimental
 * @hime5 entry-markdown.draw-markdown.markdown-views.image-props
 */
export type ImageProps = Readonly<{ src: string; alt: string; width?: number; height?: number }>;

/**
 * @stability experimental
 * @hime5 entry-markdown.draw-markdown.markdown-views.table-props
 */
export type TableProps = Children & Readonly<{ "aria-labelledby"?: string }>;

/** @hime5 entry-markdown.markdown-views.open-delay */
const OPEN_DELAY = 150;

/** @hime5 entry-markdown.markdown-views.close-delay */
const CLOSE_DELAY = 100;

/** @hime5 entry-markdown.markdown-views.side-offset */
const SIDE_OFFSET = 6;

/** @hime5 entry-markdown.markdown-views.popup-class */
const POPUP_CLASS =
  "bg-popover text-popover-foreground z-50 w-72 rounded-xl border px-3 py-2 text-sm leading-relaxed shadow-md outline-hidden [&_a]:underline [&_a]:underline-offset-4 [&_p]:my-0";

/** @hime5 entry-markdown.draw-markdown.markdown-views.footnote-message */
const FootnoteMessage = UiSchema.TaggedEnum({
  RequestedOpen: {},
  RequestedClose: {},
  Settled: {},
});

const FootnotePreview = Html.component({
  name: "FootnotePreview",
  props: Schema.Struct({ href: Schema.String, id: Schema.String, label: Schema.String }),
  model: Schema.Struct({ open: Schema.Boolean }),
  message: FootnoteMessage,
  slots: ["content"],
}).make({
  init: () => ({ open: false }),
  update: {
    RequestedOpen: (step) => step.set({ open: true }),
    RequestedClose: (step) => step.set({ open: false }),
    Settled: (step) => step.model,
  },
  view: (html, { open }) =>
    PreviewCard(html, {
      props: { open, side: "top", align: "start", sideOffset: SIDE_OFFSET },
      onEmit: {
        RequestedOpen: () => FootnoteMessage.RequestedOpen(),
        RequestedClose: () => FootnoteMessage.RequestedClose(),
        Settled: () => FootnoteMessage.Settled(),
      },
      view: (card) => {
        const popup = card.popup(html.div.class(POPUP_CLASS)).children(html.slots.content);
        const positioned = card.positioner(html.div).children(popup);
        const portal = pipe(
          Option.fromNullishOr(card.portal(html.div)),
          Option.map((part) => part.children(positioned)),
          Option.toArray,
        );
        const trigger = card
          .trigger({
            element: html.a.attrs({
              href: html.props.href,
              id: html.props.id,
              "data-footnote-ref": "",
            }),
            delay: OPEN_DELAY,
            closeDelay: CLOSE_DELAY,
          })
          .children(html.props.label);
        return html.sup.children(trigger, ...portal);
      },
    }),
});

/** @hime5 entry-markdown.markdown-views.table-label */
const TABLE_LABEL = "表";

/** @hime5 entry-markdown.markdown-views.focusable */
const FOCUSABLE = "0";

const FootnoteRef: Component<FootnoteProps> =
  ({ href, id, label, children }) =>
  (html) => [
    FootnotePreview(html, {
      key: id,
      props: { href, id, label },
      slots: { content: drawChildren(html)(children) },
    }),
  ];

const sizeOf = ({ width, height }: ImageProps): Readonly<Record<string, string>> =>
  pipe(
    Option.all({ width: Option.fromUndefinedOr(width), height: Option.fromUndefinedOr(height) }),
    Option.map((size) => ({ width: String(size.width), height: String(size.height) })),
    Option.getOrElse(() => ({})),
  );

const LazyImage: Component<ImageProps> = (image) => (html) => [
  html.img.attrs({
    src: image.src,
    alt: image.alt,
    loading: "lazy",
    decoding: "async",
    ...sizeOf(image),
  }),
];

const ScrollTable: Component<TableProps> =
  ({ children, "aria-labelledby": labelledBy }) =>
  (html) => [
    html.div
      .attrs({
        role: "group",
        "aria-label": TABLE_LABEL,
        "aria-labelledby": labelledBy,
        tabindex: FOCUSABLE,
      })
      .class("my-8 overflow-x-auto")
      .children(html.table.class("my-0").children(...drawChildren(html)(children))),
  ];

/**
 * @hime5 entry-markdown.markdown-views.markdown-views
 * @stability experimental
 */
export const markdownViews = { FootnoteRef, img: LazyImage, table: ScrollTable } as const;
