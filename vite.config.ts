import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { Plugin } from "vite";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

const root = path.dirname(fileURLToPath(import.meta.url));

// PaddleOCR.js 自带一个 11MB 的 worker 脚本，即使用不到 worker 模式也会被
// 当成静态资源复制进 dist，白占网页和 APK 的体积。我们用的是主线程模式，
// 构建后把它删掉（运行时不会请求这个文件）。
const dropUnusedPaddleWorker: Plugin = {
  name: "drop-unused-paddle-worker",
  apply: "build",
  generateBundle(_options, bundle) {
    for (const key of Object.keys(bundle)) {
      if (/worker-entry-.*\.js(\.map)?$/.test(key)) delete bundle[key];
    }
  },
};

// Vite/sirv refuses dotfiles, but the selected reference screen lives at /.html.
const serveReference: Plugin = {
  name: "serve-reference-screen",
  configureServer(server) {
    server.middlewares.use((req: any, res: any, next: () => void) => {
      const url = (req.url || "").split("?")[0];
      if (url !== "/.html") return next();
      fs.promises
        .readFile(path.join(root, ".html"), "utf8")
        .then((html) => server.transformIndexHtml("/.html", html))
        .then((html) => {
          res.setHeader("Content-Type", "text/html; charset=utf-8");
          res.end(html);
        })
        .catch(next);
    });
  },
};

export default defineConfig({
  plugins: [react(), serveReference, dropUnusedPaddleWorker],
  base: "./",
  resolve: {
    alias: [
      // transformers.js 自带一份 dev 版 onnxruntime；OCR 又依赖另一份。
      // 统一到同一份稳定版，避免 Tensor 与 Session 来自不同版本。
      {
        find: /^onnxruntime-web$/,
        replacement: path.join(root, "node_modules/onnxruntime-web/dist/ort.bundle.min.mjs"),
      },
      {
        find: /^onnxruntime-web\/webgpu$/,
        replacement: path.join(root, "node_modules/onnxruntime-web/dist/ort.webgpu.bundle.min.mjs"),
      },
      {
        find: /^onnxruntime-common$/,
        replacement: path.join(root, "node_modules/onnxruntime-common/dist/esm/index.js"),
      },
    ],
  },
  server: {
    port: 5173,
    host: true,
  },
  build: {
    target: "chrome100",
    minify: "esbuild",
  },
});
