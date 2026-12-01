/**
 * Point ONNX Runtime Web at the WASM files shipped with the site.
 *
 * By default transformers.js loads the runtime from jsDelivr, which is often
 * unreachable in mainland China; that was the main reason the web cutout and
 * OCR models "never finished loading". Vite hashes and copies these two files
 * into the build, so the first use works offline after the page assets load.
 */
import { env } from "onnxruntime-web";
import ortWasmUrl from "onnxruntime-web/ort-wasm-simd-threaded.jsep.wasm?url";
import ortMjsUrl from "onnxruntime-web/ort-wasm-simd-threaded.jsep.mjs?url";

let configured = false;

/** transformers.js 用的是另一份 ORT（webgpu 入口），需要同样指过来。 */
export const ortWasmUrls = { wasm: ortWasmUrl, mjs: ortMjsUrl };

export function setupOrt(): void {
  if (configured) return;
  configured = true;
  env.wasm.wasmPaths = ortWasmUrls;
  // GitHub Pages 没有 COOP/COEP，多线程不可用；让 ORT 自己探测。
  env.wasm.numThreads = undefined;
}

export { env as ortEnv };
