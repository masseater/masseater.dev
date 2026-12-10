import { Schema } from "effect";

/** @hime5 utsushimi.spec.numbers */
const Numbers = Schema.Array(Schema.Finite);
/** @hime5 utsushimi.spec.point */
const Point = Schema.Tuple([Schema.Finite, Schema.Finite]);
/** @hime5 utsushimi.spec.number-table */
const NumberTable = Schema.Record(Schema.String, Schema.Finite);

/** @hime5 utsushimi.spec.layer-schema */
export const LayerSchema = Schema.Struct({
  name: Schema.String,
  path: Schema.String,
  src: Schema.String,
  left: Schema.Finite,
  top: Schema.Finite,
  width: Schema.Finite,
  height: Schema.Finite,
  opacity: Schema.Finite,
  blend: Schema.optional(Schema.String),
  hidden: Schema.optional(Schema.Boolean),
}).pipe(Schema.encodeKeys({ left: "x", top: "y", width: "w", height: "h" }));

export type Layer = typeof LayerSchema.Type;

/** @hime5 utsushimi.spec.lash */
const Lash = Schema.Struct({ xa: Schema.Finite, xb: Schema.Finite, rows: Numbers }).pipe(
  Schema.encodeKeys({ rows: "Y" }),
);

/** @hime5 utsushimi.spec.eye-curve-schema */
const EyeCurveSchema = Schema.Struct({
  xa: Schema.Finite,
  xb: Schema.Finite,
  upper: Numbers,
  lower: Numbers,
  iris: Point,
  lash: Lash,
}).pipe(Schema.encodeKeys({ upper: "U", lower: "L" }));

export type EyeCurve = typeof EyeCurveSchema.Type;

/** @hime5 utsushimi.spec.mouth-curve */
const MouthCurve = Schema.Struct({ xa: Schema.Finite, xb: Schema.Finite, rows: Numbers }).pipe(
  Schema.encodeKeys({ rows: "Y" }),
);

/** @hime5 utsushimi.spec.face-curve */
const FaceCurve = Schema.Struct({ y0: Schema.Finite, radius: Numbers, cx: Schema.Finite }).pipe(
  Schema.encodeKeys({ radius: "R" }),
);

/** @hime5 utsushimi.spec.curves */
const Curves = Schema.Struct({
  eyeR: EyeCurveSchema,
  eyeL: EyeCurveSchema,
  mouth: MouthCurve,
  face: FaceCurve,
  browR: Point,
  browL: Point,
});

/** @hime5 utsushimi.spec.key-eye-shape-schema */
const KeyEyeShapeSchema = Schema.Struct({
  top: Numbers,
  bottom: Numbers,
  lid: Numbers,
  closed: Schema.optional(Schema.Boolean),
}).pipe(Schema.encodeKeys({ top: "T", bottom: "B", lid: "L" }));

export type KeyEyeShape = typeof KeyEyeShapeSchema.Type;

/** @hime5 utsushimi.spec.key-eye-set */
const KeyEyeSet = Schema.Record(Schema.String, KeyEyeShapeSchema);

/** @hime5 utsushimi.spec.key-eyes */
const KeyEyes = Schema.Struct({ right: KeyEyeSet, left: KeyEyeSet }).pipe(
  Schema.encodeKeys({ right: "R", left: "L" }),
);

/** @hime5 utsushimi.spec.key-mouth-shape-schema */
const KeyMouthShapeSchema = Schema.Struct({
  xa: Schema.Finite,
  xb: Schema.Finite,
  upper: Numbers,
  lower: Numbers,
  open: Schema.optional(Schema.Boolean),
}).pipe(Schema.encodeKeys({ upper: "U", lower: "Lo" }));

export type KeyMouthShape = typeof KeyMouthShapeSchema.Type;

/** @hime5 utsushimi.spec.frame */
const Frame = Schema.Struct({
  anchor: Schema.optional(Point),
  follow: Schema.optional(Schema.String),
  pin: Schema.optional(Schema.String),
  surf: Schema.optional(Schema.String),
  stand: Schema.optional(Schema.Boolean),
});

export type FrameSpec = typeof Frame.Type;

/** @hime5 utsushimi.spec.physics */
const Physics = Schema.Struct({
  id: Schema.String,
  label: Schema.optional(Schema.String),
  type: Schema.String,
  attach: Schema.optional(Schema.String),
  layers: Schema.Array(Schema.String),
  pivot: Schema.optional(Point),
  len: Schema.optional(Schema.Finite),
  parent: Schema.optional(Schema.String),
  gain: Schema.optional(Schema.Finite),
  stiffness: Schema.optional(Schema.Finite),
  damping: Schema.optional(Schema.Finite),
  grav: Schema.optional(Schema.Finite),
  tip: Schema.optional(Schema.Finite),
  squash: Schema.optional(Schema.Finite),
  pulse: Schema.optional(Schema.Finite),
  max: Schema.optional(Schema.Finite),
  expr: Schema.optional(NumberTable),
  frame: Schema.optional(Frame),
  hang: Schema.optional(Schema.Boolean),
  stiff: Schema.optional(Schema.Boolean),
  cell: Schema.optional(Schema.Finite),
}).pipe(Schema.encodeKeys({ stiffness: "k", damping: "c" }));

export type PhysicsSpec = typeof Physics.Type;

/** @hime5 utsushimi.spec.clump */
const Clump = Schema.Struct({
  group: Schema.String,
  root: Point,
  tip: Point,
  shared: Schema.optional(Schema.Boolean),
}).pipe(Schema.encodeKeys({ group: "g" }));

export type ClumpSpec = typeof Clump.Type;

/** @hime5 utsushimi.spec.optional-finite-value */
const OptionalFiniteValue = Schema.optional(Schema.Finite);
/** @hime5 utsushimi.spec.diff-names */
const DiffNames = Schema.Array(Schema.String);

/** @hime5 utsushimi.spec.vowel-shape-schema */
const VowelShapeSchema = Schema.Struct({
  open: Schema.optional(Schema.Finite),
  width: Schema.optional(Schema.Finite),
  offset: Schema.optional(Schema.Finite),
  lift: Schema.optional(Schema.Finite),
  round: Schema.optional(Schema.Finite),
  top: Schema.optional(Schema.Finite),
  point: Schema.optional(Schema.Finite),
  teeth: Schema.optional(Schema.Finite),
}).pipe(Schema.encodeKeys({ offset: "y" }));

export type VowelShape = typeof VowelShapeSchema.Type;

/** @hime5 utsushimi.spec.expression-schema */
const ExpressionSchema = Schema.Struct({
  diffs: Schema.optional(DiffNames),
  mouth: Schema.optional(NumberTable),
  eyeMul: OptionalFiniteValue,
  eyeMulR: OptionalFiniteValue,
  eyeMulL: OptionalFiniteValue,
  mouthWidth: OptionalFiniteValue,
  eyeSmile: OptionalFiniteValue,
  eyeNarrow: OptionalFiniteValue,
  browY: OptionalFiniteValue,
  browAngle: OptionalFiniteValue,
  browShow: OptionalFiniteValue,
  mouthOpen: OptionalFiniteValue,
  mouthForm: OptionalFiniteValue,
  mouthWave: OptionalFiniteValue,
  mouthTongue: OptionalFiniteValue,
  eyeTilt: OptionalFiniteValue,
  eyeJito: OptionalFiniteValue,
  eyeShut: OptionalFiniteValue,
  irisSize: OptionalFiniteValue,
  cheek: OptionalFiniteValue,
  browForm: OptionalFiniteValue,
});

export type ExpressionSpec = typeof ExpressionSchema.Type;

/** @hime5 utsushimi.spec.optional-finite */
const OptionalFinite = Schema.optional(Schema.Finite);
/** @hime5 utsushimi.spec.strings */
const Strings = Schema.Array(Schema.String);
/** @hime5 utsushimi.spec.view-spec */
const ViewSpec = Schema.Struct({ cx: OptionalFinite, cy: OptionalFinite, zoom: OptionalFinite });
/** @hime5 utsushimi.spec.neck-spec */
const NeckSpec = Schema.Struct({ complete: Schema.optional(Schema.Boolean) });
/** @hime5 utsushimi.spec.physics-list */
const PhysicsList = Schema.Array(Physics);
/** @hime5 utsushimi.spec.pin-table */
const PinTable = Schema.Record(Schema.String, Frame);
/** @hime5 utsushimi.spec.vowel-table */
const VowelTable = Schema.Record(Schema.String, VowelShapeSchema);
/** @hime5 utsushimi.spec.clump-table */
const ClumpTable = Schema.Record(Schema.String, Clump);
/** @hime5 utsushimi.spec.key-mouth-spec */
const KeyMouthSpec = Schema.Struct({ keys: Schema.Record(Schema.String, KeyMouthShapeSchema) });
/** @hime5 utsushimi.spec.tint */
const Tint = Schema.Tuple([Schema.Finite, Schema.Finite, Schema.Finite]);
/** @hime5 utsushimi.spec.axis */
const Axis = Schema.Union([Schema.Finite, Point]);
/** @hime5 utsushimi.spec.string-table */
const StringTable = Schema.Record(Schema.String, Schema.String);
/** @hime5 utsushimi.spec.dome */
const Dome = Schema.Union([Schema.Boolean, NumberTable]);
/** @hime5 utsushimi.spec.expression-table */
const ExpressionTable = Schema.Record(Schema.String, ExpressionSchema);

/** @hime5 utsushimi.spec.avatar-spec-schema */
export const AvatarSpecSchema = Schema.Struct({
  view: Schema.optional(ViewSpec),
  yMax: Schema.Finite,
  tune: Schema.optional(NumberTable),
  params: Schema.optional(NumberTable),
  eyeTune: Schema.optional(NumberTable),
  neck: Schema.optional(NeckSpec),
  layers: Schema.Array(LayerSchema),
  curves: Curves,
  physics: Schema.optional(PhysicsList),
  rigidPins: Schema.optional(PinTable),
  talkDemo: Schema.optional(Schema.String),
  mouthShapes: Schema.optional(VowelTable),
  keyMouthShapes: Schema.optional(VowelTable),
  mouthVector: Schema.optional(Schema.Record(Schema.String, Schema.Unknown)),
  hairClumps: Schema.optional(ClumpTable),
  hairRigid: Schema.optional(Strings),
  keyEye: Schema.optional(KeyEyes),
  keyEyeCrease: Schema.optional(Schema.String),
  keyEyeRest: Schema.optional(Schema.Finite),
  keyMouth: Schema.optional(KeyMouthSpec),
  mouthKeySharp: Schema.optional(Schema.Finite),
  browAmp: Schema.optional(Schema.Finite),
  browTint: Schema.optional(Tint),
  lashOver: Schema.optional(Schema.Finite),
  lidShadow: Schema.optional(Point),
  noseAxis: Schema.optional(Axis),
  hairWrap: Schema.optional(Schema.Finite),
  diffAttach: Schema.optional(StringTable),
  eyeLineClip: Schema.optional(Schema.Boolean),
  eyeAttach: Schema.optional(Strings),
  hatDome: Schema.optional(Dome),
  expr: Schema.optional(ExpressionTable),
});

export type AvatarSpec = typeof AvatarSpecSchema.Type;
