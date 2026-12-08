/** @hime5 portal.yen.yen */
export const YEN = new Intl.NumberFormat("ja-JP", { style: "currency", currency: "JPY" });

/** @hime5 portal.yen.signed-yen */
export const SIGNED_YEN = new Intl.NumberFormat("ja-JP", {
  style: "currency",
  currency: "JPY",
  signDisplay: "exceptZero",
});
