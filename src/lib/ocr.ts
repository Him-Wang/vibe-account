import type { OcrResult } from "../types";
import { parseReceiptText } from "./receiptText";
import { ortWasmUrls, setupOrt } from "./ortSetup";
import { shrinkImage } from "./images";

interface TextLine {
  text: string;
  score: number;
  poly?: number[][];
}

interface OcrEngine {
  predict(
    input: Blob,
    params?: Record<string, unknown>
  ): Promise<Array<{ items: Array<{ text: string; score: number; poly?: number[][] }> }>>;
  dispose(): Promise<void>;
}

/** 官方 PaddleOCR.js 的模型清单：随站点打包，不依赖国外 CDN。 */
const DET_MODEL = "PP-OCRv6_tiny_det";
const REC_MODEL = "PP-OCRv6_tiny_rec";
const DET_TAR = "models/ocr/PP-OCRv6_tiny_det_onnx_infer.tar";
const REC_TAR = "models/ocr/PP-OCRv6_tiny_rec_onnx_infer.tar";

let enginePromise: Promise<OcrEngine> | null = null;

function assetUrl(path: string): string {
  return new URL(path, document.baseURI).href;
}

/**
 * PP-OCRv6_tiny（官方 PaddleOCR.js，Apache-2.0）在本机跑，模型随站点打包。
 * v6 tiny 比 v5 mobile 小 70%、快数倍，实测小票/路牌识别率反而更高。
 * 不开 worker：主线程版只加载一份 OpenCV，省掉 11MB 的 worker 脚本。
 */
function getEngine(onPhase?: (phase: string) => void): Promise<OcrEngine> {
  if (!enginePromise) {
    enginePromise = (async () => {
      setupOrt();
      onPhase?.("正在加载本地 OCR 模型…");
      const { PaddleOCR } = await import("@paddleocr/paddleocr-js");
      const ocr = await PaddleOCR.create({
        textDetectionModelName: DET_MODEL,
        textDetectionModelAsset: { url: assetUrl(DET_TAR) },
        textRecognitionModelName: REC_MODEL,
        textRecognitionModelAsset: { url: assetUrl(REC_TAR) },
        ortOptions: {
          backend: "wasm",
          wasmPaths: ortWasmUrls,
          numThreads: 1,
        },
      } as never);
      return ocr as unknown as OcrEngine;
    })().catch((err) => {
      enginePromise = null;
      throw err;
    });
  }
  return enginePromise;
}

/** 把 OCR 的文本框按阅读顺序拼回多行文本。同行的名称和金额已经由库合并。 */
function itemsToLines(items: TextLine[]): string[] {
  return items
    .filter((item) => item.text && item.text.trim())
    .map((item) => ({
      text: item.text.replace(/[|｜]/g, " ").replace(/\s+/g, " ").trim(),
      top: item.poly?.length ? Math.min(...item.poly.map((p) => p[1])) : 0,
      left: item.poly?.length ? Math.min(...item.poly.map((p) => p[0])) : 0,
    }))
    .filter((item) => item.text)
    .sort((a, b) => a.top - b.top || a.left - b.left)
    .map((item) => item.text);
}

function dataUrlToBlob(dataUrl: string): Promise<Blob> {
  return fetch(dataUrl).then((res) => res.blob());
}

/** OCR one receipt locally. The image never leaves the browser. */
export async function recognizeReceipt(
  image: string,
  onProgress?: (p: number) => void,
  onPhase?: (phase: string) => void
): Promise<OcrResult> {
  if (!image) throw new Error("没有待识别的小票图片");
  onProgress?.(5);
  const engine = await getEngine(onPhase);
  // 检测阶段会按图片尺寸算卷积，先缩到 1600px，手机也不会卡死。
  const prepared = await shrinkImage(image, 1600, "image/jpeg", 0.9);
  const blob = await dataUrlToBlob(prepared);
  onPhase?.("正在读小票上的字…");
  onProgress?.(30);
  const [result] = await engine.predict(blob, {
    textDetLimitSideLen: 1600,
    textDetLimitType: "max",
  });
  onProgress?.(90);
  const items = (result?.items || []).map((item) => ({
    text: String(item.text || ""),
    score: Number(item.score) || 0,
    poly: item.poly,
  }));
  const lines = itemsToLines(items);
  const text = lines.join("\n").trim();
  if (!text) throw new Error("这张图里没读到字，换一张更清楚的试试");
  const avg = items.length > 0 ? items.reduce((sum, item) => sum + item.score, 0) / items.length : 0;
  onProgress?.(100);
  return parseReceiptText(text, avg * 100, "local-paddle");
}

export { parseReceiptText } from "./receiptText";
