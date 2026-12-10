import { Array as Arr, Option, Record as Rec, pipe } from "effect";

import { LIP_ITEMS, VOWEL_KANA } from "#/control-panel/labels.ts";
import type { PanelParts, PanelView } from "#/control-panel/parts.ts";
import type { Resets } from "#/control-panel/resets.ts";
import { LIP_KNOB, LipSaved } from "#/sync-lips/index.ts";
import { VOWELS } from "#/vowels.ts";

import { Dom } from "./dom.ts";
import { KnobBoard } from "./knob-board.ts";
import { Learner } from "./learner.ts";
import { Sliders } from "./sliders.ts";
import type { SliderSpec } from "./sliders.ts";

/** @hime5 utsushimi.lip.gate-places */
const GATE_PLACES = 3;

/** @hime5 utsushimi.lip.keys */
const KEYS = pipe(
  LIP_ITEMS,
  Arr.map((item) => item.key),
);

/** @hime5 utsushimi.lip.seconds */
const SECONDS = 1000;

const nowSeconds = (): number => performance.now() / SECONDS;

const lipSpec = (item: (typeof LIP_ITEMS)[number]): SliderSpec => {
  if (item.key === LIP_KNOB.gain) {
    return { ...item, format: Sliders.percent };
  }
  if (item.key === LIP_KNOB.gate) {
    return { ...item, format: (value) => value.toFixed(GATE_PLACES) };
  }
  return item;
};

const lipSliders = (parts: PanelParts, root: HTMLElement, resets: Resets): void => {
  const board = new KnobBoard(parts.lip.knobs, () => {
    LipSaved.save(parts.lip);
  });
  board.build(
    root,
    pipe(
      LIP_ITEMS,
      Arr.map((item) => [item.key, lipSpec(item)] as const),
    ),
  );
  const defaults = pipe(
    LIP_ITEMS,
    Arr.map((item) => [item.key, item.def] as const),
    Rec.fromEntries,
  );
  resets.add(() => {
    board.resetTo(KEYS, (key) =>
      Option.getOrElse(Rec.get(defaults, key), () => parts.lip.knobs.defaults[key]),
    );
  });
};

const singleRow = (learner: Learner): HTMLElement => {
  const single = pipe(
    VOWELS,
    Arr.map((vowel) => {
      const button = Dom.el("button", {
        className: "ghost mini",
        text: VOWEL_KANA[vowel],
        title: `「${VOWEL_KANA[vowel]}」だけ、覚え直す`,
      });
      button.addEventListener("click", () => {
        learner.run([vowel], button);
      });
      return button;
    }),
  );
  return Dom.el("div", { className: "row hint", style: "gap:2px" }, [
    "1 つだけ覚え直す:",
    ...single,
  ]);
};

const learnRow = (parts: PanelParts, learner: Learner): HTMLElement => {
  const wizard = Dom.el("button", {
    id: "lipwiz",
    text: "声を覚えさせる",
    title: "「あ」から「お」まで、順に 1 秒ずつ、あなたの声を覚えます",
  });
  wizard.addEventListener("click", () => {
    learner.run(VOWELS, wizard);
  });
  const forget = Dom.el("button", { className: "ghost", text: "忘れる" });
  forget.addEventListener("click", () => {
    parts.lip.forget();
    LipSaved.save(parts.lip);
    learner.show();
  });
  return Dom.el("div", { className: "row", style: "margin-top:6px" }, [wizard, forget]);
};

const wireLip = (parts: PanelParts, view: PanelView, resets: Resets): void => {
  const holder = Dom.find(view.root, "#p_lip", HTMLElement);
  holder.append(Dom.el("h3", { text: "マイクの口パク" }));
  lipSliders(parts, holder, resets);
  holder.append(
    Dom.el("div", {
      className: "hint",
      text: "口の形が声と合わないときは、「声を覚えさせる」を押して、案内のとおりに「あー」「いー」…と 1 つずつ、のばして言ってください。",
    }),
  );
  const info = Dom.el("div", { id: "lipinfo", className: "hint", style: "min-height:1.5em" });
  const learner = new Learner(parts, { panel: view, info });
  holder.append(learnRow(parts, learner), singleRow(learner), info);
  learner.show();
};

const talkButton = (parts: PanelParts): HTMLElement => {
  const { voicing } = parts.director.inputs;
  const talk = Dom.el("button", {
    id: "talkdemo",
    text: "口パクデモ",
    title: "せりふの母音どおりに口を動かします（音は出ません）。もう一度押すと止まります",
  });
  talk.addEventListener("click", () => {
    if (voicing.talking) {
      voicing.talk(Option.none());
      if (!parts.senses.micOn) {
        parts.director.inputs.rest();
      }
    } else {
      voicing.talk(Option.some(nowSeconds()));
    }
    talk.classList.toggle("on", voicing.talking);
  });
  talk.classList.toggle("on", voicing.talking);
  return talk;
};

const reciteButton = (parts: PanelParts, talk: HTMLElement): HTMLElement => {
  const { voicing } = parts.director.inputs;
  const recite = Dom.el("button", {
    id: "aiueo",
    text: "あいうえお と言わせる",
    title: "「あ・い・う・え・お」を順に 2 回言わせます（音は出ません）",
  });
  recite.addEventListener("click", () => {
    voicing.talk(Option.none());
    talk.classList.toggle("on", voicing.talking);
    voicing.recite(nowSeconds());
  });
  return recite;
};

const wireDemos = (parts: PanelParts, root: ParentNode): void => {
  const demos = Dom.find(root, "#demos", HTMLElement);
  const talk = talkButton(parts);
  demos.append(talk);
  const recite = reciteButton(parts, talk);
  Option.match(Dom.maybe(root, "#vowelrow", HTMLElement), {
    onNone: () => {
      demos.append(recite);
    },
    onSome: (row) => {
      recite.className = "ghost";
      row.append(recite);
    },
  });
};

const wire =
  (parts: PanelParts) =>
  (at: { readonly view: PanelView; readonly resets: Resets }): void => {
    wireLip(parts, at.view, at.resets);
    wireDemos(parts, at.view.root);
  };

/** @hime5 utsushimi.lip.lip */
export const Lip = { wire };
