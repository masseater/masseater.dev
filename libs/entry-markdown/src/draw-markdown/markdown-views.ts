import { verbatim } from "@r_masseater/plover";
import { Image, Link, PreviewCard, Table } from "@r_masseater/plover/ui";
import { Option, Schema, pipe } from "effect";
import { UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";

import { drawChildren } from "./jsx-runtime.ts";
import type { Child, Component } from "./jsx-runtime.ts";

type ImagePriority = NonNullable<Parameters<typeof Image>[1]["priority"]>;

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
export type ImageProps = Readonly<{
  src: string;
  alt: string;
  width?: number;
  height?: number;
  priority?: ImagePriority;
}>;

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
        const popup = card.popup(html.div).children(html.slots.content);
        const positioned = card.positioner(html.div).children(popup);
        const portal = pipe(
          Option.fromNullishOr(card.portal(html.div)),
          Option.map((part) => part.children(positioned)),
          Option.toArray,
        );
        const trigger = card
          .trigger({
            element: Link(html, { href: html.props.href, quiet: true }).attrs({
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

const FootnoteRef: Component<FootnoteProps> =
  ({ href, id, label, children }) =>
  (html) => [
    FootnotePreview(html, {
      key: id,
      props: { href, id, label },
      slots: { content: drawChildren(html)(children) },
    }),
  ];

const sizeOf = ({ width, height }: ImageProps): Readonly<{ width?: number; height?: number }> =>
  pipe(
    Option.all({ width: Option.fromUndefinedOr(width), height: Option.fromUndefinedOr(height) }),
    Option.getOrElse(() => ({})),
  );

const MarkdownImage: Component<ImageProps> = (image) => (html) => [
  Image(html, {
    src: image.src,
    alt: verbatim(image.alt),
    priority: image.priority ?? "lazy",
    ...sizeOf(image),
  }),
];

const ScrollTable: Component<TableProps> =
  ({ children, "aria-labelledby": labelledBy }) =>
  (html) => {
    const rows = drawChildren(html)(children);
    return [
      Option.match(Option.fromUndefinedOr(labelledBy), {
        onNone: () => Table(html, { label: verbatim(TABLE_LABEL), children: rows }),
        onSome: (id) => Table(html, { labelledBy: id, children: rows }),
      }),
    ];
  };

/** @hime5 entry-markdown.markdown-views.markdown-views */
const MARKDOWN_VIEWS = { FootnoteRef, img: MarkdownImage, table: ScrollTable } as const;

/** @stability experimental */
export const markdownViews = (): typeof MARKDOWN_VIEWS => MARKDOWN_VIEWS;
