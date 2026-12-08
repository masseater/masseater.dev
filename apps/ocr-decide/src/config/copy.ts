/** @hime5 ocr-decide.config.copy.copy */
export const COPY = {
  title: "ocr-decide",
  description: "請求書を OCR で読んだ断片を、decision モデルでどの項目かに割り当てる",
  image: "画像を開く",
  receipt: "レシートの例",
  invoice: "請求書の例",
  apiKey: "OpenRouter の API キー",
  way: "読み方",
  run: "読み取る",
  result: "読み取り結果",
  running: "読み取り中",
  missing: "見つからない",
  seconds: "時間",
  cost: "費用",
  measurements: "20 枚で比べた結果",
  ocrEngines: "OCR エンジンの日本語の読み取りを比べた結果",
  unreadable: "画像を開けなかった",
} as const;
