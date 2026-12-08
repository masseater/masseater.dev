import type { EyeKey, TuneKey, UserKey } from "#/keep-settings/index.ts";
import type { ParamKey, ShapeKnob } from "#/rig/index.ts";
import { LIP_KNOB } from "#/sync-lips/index.ts";
import type { LipKnob } from "#/sync-lips/index.ts";
import { vowelRecord } from "#/vowels.ts";
import type { Vowel } from "#/vowels.ts";

/** @hime5 utsushimi.labels.param-labels */
export const PARAM_LABELS: Readonly<Record<ParamKey, string>> = {
  yaw: "顔の左右",
  pitch: "顔の上下",
  roll: "顔のかしげ",
  bodyX: "体の左右",
  eyeR: "右目（画面左）",
  eyeL: "左目（画面右）",
  eyeSmile: "笑い目",
  gazeX: "視線 左右",
  gazeY: "視線 上下",
  browY: "眉の上下",
  browAngle: "眉の角度",
  browShow: "眉を髪の上に",
  eyeTilt: "目の傾き（困り − / にらみ +）",
  eyeJito: "ジト目",
  eyeShut: "ぎゅっと閉じる",
  irisSize: "瞳の大きさ",
  cheek: "ほほの赤み",
  browForm: "眉の形（山なり +）",
  mouthOpen: "口の開き",
  mouthForm: "口の形",
  mouthWidth: "口の幅",
  mouthRound: "口のすぼめ",
  mouthTeeth: "歯を見せる",
  mouthWave: "口の線の波",
  mouthFang: "八重歯",
  mouthTongue: "舌を出す",
  mouthY: "口の上下の位置",
  mouthTop: "口の上の線の反り",
  mouthPoint: "口の下のとがり",
  mouthLift: "口の開く向き（上へ）",
};

/** @hime5 utsushimi.labels.tune-labels */
export const TUNE_LABELS: Readonly<Record<TuneKey, string>> = {
  yawMax: "左右の上限(°)",
  upMax: "上向きの上限(°)",
  downMax: "下向きの上限(°)",
  rollMax: "かしげの上限(°)",
  depth: "顔の奥行き",
  sway: "髪の揺れやすさ",
  solid: "鼻と口の立体感",
  faceFit: "上下の向きで、鼻と口を目と一緒に動かす",
  mouthFit: "横向きで、口の形を左右に崩さない",
  mouthDownSize: "下向きで、口を小さくする",
  mouthPitchBend: "上下の向きで、口を顔の丸みに沿って曲げる",
  eyeFit: "横向きで、目と眉を、あご先に合わせて動かす",
  headTilt: "斜めで、顔の中心線を傾ける",
  faceDown: "下向きで、ほほの輪郭を、目と一緒に下げる",
  turn: "振り向きの髪の流れ",
  strand: "髪の房ごとのばらつき",
  fluff: "毛束のふわふわ",
  exprLive: "表情の切り替わりのはずみ",
  link: "まゆ・下まぶたの連動",
  browBounce: "まゆのはずみ（目の開きについて）",
  bodyMove: "体の動き（呼吸・遅れ・ひねり）",
  lash: "まつげの張り出し（横向きで、奥の目尻のまつげが輪郭の外へ出る）",
};

/** @hime5 utsushimi.labels.limit-keys */
export const LIMIT_KEYS = ["yawMax", "upMax", "downMax", "rollMax"] as const;

/** @hime5 utsushimi.labels.limit-step */
export const LIMIT_STEP = 0.5;

/** @hime5 utsushimi.labels.eye-labels */
export const EYE_LABELS: Readonly<Record<EyeKey, string>> = {
  puru: "瞳のぷるん",
  lens: "瞳の中のふくらみ",
  shimmer: "瞳のうるみ",
  gazeBounce: "視線のはずみ",
};

/** @hime5 utsushimi.labels.user-labels */
export const USER_LABELS: Readonly<Record<UserKey, string>> = {
  sway: "髪と飾りの揺れ",
  body: "体の動き（呼吸・ゆれ）",
  puru: "瞳のぷるん",
};

/** @hime5 utsushimi.labels.taste-step */
export const TASTE_STEP = 0.05;

/** @hime5 utsushimi.labels.phys-labels */
export const PHYS_LABELS = {
  gain: "大きさ",
  stiffness: "速さ",
  damping: "止まりやすさ",
} as const;

/** @hime5 utsushimi.labels.shape-labels */
export const SHAPE_LABELS: Readonly<Record<ShapeKnob, string>> = {
  open: "開き（倍率）",
  width: "幅（倍率）",
  offset: "上下の位置",
};

/** @hime5 utsushimi.labels.lip-items */
export const LIP_ITEMS: readonly {
  readonly key: LipKnob;
  readonly label: string;
  readonly min: number;
  readonly max: number;
  readonly def: number;
}[] = [
  { key: LIP_KNOB.gain, label: "口パクの大きさ", min: 0.3, max: 3, def: 1 },
  { key: LIP_KNOB.gate, label: "小さい音を無視", min: 0.002, max: 0.06, def: 0.012 },
  { key: LIP_KNOB.scale, label: "声の高さ", min: 0.85, max: 1.5, def: 1.15 },
];

/** @hime5 utsushimi.labels.kana */
const KANA = ["あ", "い", "う", "え", "お"] as const;

/** @hime5 utsushimi.labels.vowel-kana */
export const VOWEL_KANA: Readonly<Record<Vowel, string>> = vowelRecord(
  (_vowel, index) => KANA[index] ?? "",
);
