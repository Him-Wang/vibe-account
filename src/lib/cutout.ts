/**
 * 本地抠图：BiRefNet-lite（MIT）在浏览器里跑，图片不上传。
 * 首次使用会下载 ONNX 模型（约 94MB，之后走浏览器缓存）。
 *
 * 进度来自 transformers.js v4 的 `progress_total`（所有文件的聚合进度）；
 * 只听 per-file 的 `progress` 会一直显示 0%。下载卡住时有超时兜底，
 * 并依次尝试镜像与官方源，不会再无限停在 0%。
 *
 * 网页版的 ONNX Runtime WASM 默认从 jsDelivr 拉取，国内经常直接失败，
 * 所以这里改用随站点一起构建的本地 WASM 文件；模型仍按镜像顺序下载。
 */
import { createDeadline, makeModelProgress } from "./modelProgress";
import { nativeCutout } from "./nativeCutout";
import { ortWasmUrls, setupOrt } from "./ortSetup";

type Segmenter = (input: unknown) => Promise<unknown>;

type EnvLike = {
  remoteHost?: string;
  backends?: {
    onnx?: {
      wasm?: {
        wasmPaths?: { wasm: string; mjs: string };
        numThreads?: number;
      };
    };
  };
};

let segmenterPromise: Promise<Segmenter> | null = null;
let loadedDevice: "webgpu" | "wasm" | null = null;
let wasmOnly = false;

/** iOS / iPadOS 的 WebGPU 会挂起而不是报错，移动端一律走 WASM。 */
async function gpuAvailable(): Promise<boolean> {
  if (typeof navigator === "undefined" || !("gpu" in navigator)) return false;
  const ua = navigator.userAgent;
  const iPad =
    /iPad/i.test(ua) || (/Macintosh|Mac OS X/i.test(ua) && navigator.maxTouchPoints > 1);
  const mobile = /Android|iPhone|iPod|Mobile/i.test(ua) || iPad;
  if (mobile) return false;
  try {
    const adapter = await (navigator as unknown as {
      gpu?: { requestAdapter(): Promise<unknown> };
    }).gpu?.requestAdapter();
    return Boolean(adapter);
  } catch {
    return false;
  }
}

/** 大图先缩到 1024px 再推理：显存/内存占用小很多，贴纸清晰度也够。 */
async function shrinkForModel(dataUrl: string, max = 1024): Promise<string> {
  if (!dataUrl.startsWith("data:image/")) return dataUrl;
  const image = new Image();
  image.src = dataUrl;
  await image.decode().catch(() => undefined);
  if (!image.naturalWidth) return dataUrl;
  const scale = Math.min(1, max / Math.max(image.naturalWidth, image.naturalHeight));
  if (scale >= 1) return dataUrl;
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(image.naturalWidth * scale);
  canvas.height = Math.round(image.naturalHeight * scale);
  const ctx = canvas.getContext("2d");
  if (!ctx) return dataUrl;
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", 0.9);
}

async function loadSegmenter(
  onProgress?: (ratio: number) => void,
  onPhase?: (phase: string) => void
): Promise<Segmenter> {
  const mod = await import("@huggingface/transformers");
  const env = mod.env as EnvLike;

  // 把 ORT 的 WASM 运行时指到本地资源，避免 jsDelivr 在国内加载失败。
  setupOrt();
  const wasmBackend = env.backends?.onnx?.wasm;
  if (wasmBackend) {
    wasmBackend.wasmPaths = ortWasmUrls;
    wasmBackend.numThreads = undefined;
  }

  const devices: ("webgpu" | "wasm")[] =
    !wasmOnly && (await gpuAvailable()) ? ["webgpu", "wasm"] : ["wasm"];
  let lastError: unknown;

  for (const device of devices) {
    for (const host of ["https://hf-mirror.com", "https://huggingface.co"]) {
      // GPU 只给 60 秒：有些显卡会「能创建 adapter 但推理卡住」，早点回退 WASM。
      const deadline = createDeadline(
        device === "webgpu" ? 60_000 : 180_000,
        "抠图模型下载超时，检查网络后再试一次"
      );
      const progress = makeModelProgress({ onProgress, onPhase });
      try {
        env.remoteHost = host;
        onPhase?.(device === "webgpu" ? "正在用 GPU 加载抠图模型…" : "正在加载抠图模型…");
        const pipelinePromise = mod.pipeline("background-removal", "studioludens/birefnet-lite-512", {
          dtype: "fp16",
          device,
          progress_callback: (info) => {
            progress(info);
            deadline.kick();
          },
        });
        // Avoid an unhandled rejection when the deadline wins the race.
        pipelinePromise.catch(() => undefined);
        const loaded = (await Promise.race([pipelinePromise, deadline.promise])) as Segmenter;
        deadline.cancel();
        loadedDevice = device;
        onProgress?.(1);
        return loaded;
      } catch (err) {
        deadline.cancel();
        lastError = err;
        // GPU 不可用 / 初始化失败时，换 WASM 再试；同设备换镜像继续。
      }
    }
  }
  throw lastError instanceof Error ? lastError : new Error("抠图模型没加载下来");
}

function getSegmenter(
  onProgress?: (ratio: number) => void,
  onPhase?: (phase: string) => void
): Promise<Segmenter> {
  if (!segmenterPromise) {
    segmenterPromise = loadSegmenter(onProgress, onPhase).catch((err) => {
      segmenterPromise = null;
      throw err;
    });
  }
  return segmenterPromise;
}

function readBlobAsDataUrl(blob: Blob): Promise<string> {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

export async function cutoutProduct(
  image: string,
  onProgress?: (ratio: number) => void,
  onPhase?: (phase: string) => void
): Promise<string> {
  // In the packaged apps, use the native engine with a bundled model: no
  // download, faster, and lower memory. Web keeps the WASM pipeline below.
  const native = await nativeCutout(image, onPhase);
  if (native) {
    onProgress?.(1);
    return native;
  }

  const prepared = await shrinkForModel(image);
  let segmenter = await getSegmenter(onProgress, onPhase);
  onPhase?.("正在把背景去掉…");
  onProgress?.(1);
  let output: unknown;
  try {
    output = await segmenter(prepared);
  } catch (err) {
    if (loadedDevice !== "webgpu") throw err;
    // 有些桌面显卡能加载模型，但一推理就报错或卡死；固定回退到 CPU。
    wasmOnly = true;
    segmenterPromise = null;
    loadedDevice = null;
    onPhase?.("GPU 抠图失败，改用 CPU 再试一次…");
    segmenter = await getSegmenter(onProgress, onPhase);
    output = await segmenter(prepared);
  }
  const list = Array.isArray(output) ? output : [output];
  const first = list[0] as
    | { toBlob?: () => Promise<Blob>; blob?: Blob; toDataURL?: (type?: string) => string }
    | undefined;
  if (first) {
    if (typeof first.toBlob === "function") {
      return readBlobAsDataUrl(await first.toBlob());
    }
    if (first.blob instanceof Blob) {
      return readBlobAsDataUrl(first.blob);
    }
    if (typeof first.toDataURL === "function") {
      return first.toDataURL("image/png");
    }
  }
  throw new Error("抠图结果格式不支持");
}
