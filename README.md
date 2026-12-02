# 随口记 · 说一句，账就记好了

> 语音优先、本地优先的记账本。一套 React 代码，同时跑在网页、Android 和 iOS 上。

对着麦克风说「午饭 35，打车 18，买咖啡 22」，它会拆成三笔、分好类、记进今天；也可以打字、扫小票、把喜欢的东西抠成贴纸，贴进自己的贴册。

默认不接任何外部 AI：本地记账、扫票 OCR、抠图、语音都能直接用。想升级体验时，再把自己的 API Key 填进「偏好」。

- **在线体验**：<https://him-wang.github.io/vibe-account/>
- **安装包**：[Releases](https://github.com/Him-Wang/vibe-account/releases)
- **技术栈**：React 18 · TypeScript · Vite 5 · Capacitor 8

## 为什么是它

- **说一句就记完**：语音 / 文字 → 多笔支出，自动分日期、分标签，核对后入账。
- **AI 通行证**：配置 API Key 后解锁等级，Lv.1 → Lv.4，首页、本机、底栏、看账页都会显示当前档位。
- **本地优先**：数据只存浏览器 `localStorage`，没有服务端；OCR、抠图、本地语音都在设备上跑。
- **小票真能读**：PP-OCRv6_tiny 随站点打包，不依赖境外 CDN，小票图片不上传。
- **不止记账**：流水、贴册、图鉴、标签册、保险箱备份，一整套自己的小系统。

## AI 通行证

四项能力，每接上一项升一级。配置保存后档位立刻更新；升级时会提示「升级到 Lv.X · XX版」，并播放一次扫光动画。

| 能力 | 不配置时 | 配置后 |
| --- | --- | --- |
| 文字解析 | 本地规则拆句 | 整句话交给模型拆成多笔 |
| 小票核对 | 本地 PP-OCRv6 | 本机读字 + 视觉模型核对明细 |
| 语音转写 | 浏览器语音 / 本机 Whisper | 录音走你指定的转写接口 |
| 画风生成 | 只做本地抠图 | 商品图生成可爱 / 漫画 / 油画 / 素描 |

| 等级 | 名称 | 条件 |
| --- | --- | --- |
| Lv.0 | 本机版 | 一项都没接，全部本地完成 |
| Lv.1 | 轻享版 | 接上任意 1 项 |
| Lv.2 | 进阶版 | 接上任意 2 项 |
| Lv.3 | 旗舰版 | 接上任意 3 项 |
| Lv.4 | 满配版 | 四项全开 |

等级逻辑集中在 [`src/lib/aiTier.ts`](src/lib/aiTier.ts)，改名称、颜色或升级顺序都只需要动这一处。

## 四个入口

| 入口 | 做什么 |
| --- | --- |
| **说一句** | 语音或打字记账；也能扫票、拍物、手记 |
| **流水** | 按月看总额、分类占比、按天排列的每一笔 |
| **贴册** | 把小票、贴纸和碎碎念贴进纸里，导出成图片 |
| **本机** | AI 通行证、标签册、图鉴、偏好、保险箱 |

其余页面沿用同一套叫法：**核对小票**、**收下这件**、**图鉴**、**偏好**、**保险箱**、**这笔账**。

## 本地识别

- **小票 OCR**：官方 [`@paddleocr/paddleocr-js`](https://www.npmjs.com/package/@paddleocr/paddleocr-js) + PP-OCRv6_tiny，模型 tar 放在 `public/models/ocr/`，ONNX Runtime WASM 也随站点打包。
  - 首次扫票会加载约 45MB 的脚本、WASM 与模型（压缩传输后更小），之后走浏览器缓存。
  - 不访问 jsDelivr 等境外 CDN；小票图片不经过网络。
- **拍物抠图**：
  - 网页：BiRefNet-lite（`@huggingface/transformers`，优先 WebGPU，失败回退 WASM），首次下载约 94MB。
  - Android：原生 `CutoutPlugin` + ONNX Runtime，内置 `u2netp.onnx`（4.6MB）。
  - iOS：原生 `CutoutPlugin` + Core ML，内置 BiRefNet Lite。
- **语音**：优先云端转写（如果配置了），其次浏览器 Web Speech，再退到本机 Whisper-tiny（q8，首次约 60MB）。

## 隐私与数据

- 没有自己的服务器；流水、标签、贴纸、贴册、偏好都在这台设备的浏览器里。
- API Key 只存本机 `localStorage`，只在发起对应请求时使用。
- 只有你**主动使用**并且**配置了对应接口**时，数据才会发出去：
  - 看账：只发当月汇总（分类、常去商家、最大一笔的名字），不发每笔明细。
  - 小票核对：发压缩后的小票图片和本地 OCR 文字。
  - 云端转写：发录音。
  - 画风生成：发商品图。
- 「保险箱」可随时导出 JSON、合并导入或一键清空。导出的备份只含流水 / 标签 / 贴纸 / 贴册，**不含 API Key 和偏好设置**。
- 直接调第三方接口需要对方允许浏览器跨域（CORS）；遇到 CORS 可以自建 Cloudflare Worker 代理，见下文。

## 快速开始

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # tsc --noEmit && vite build
npm run preview
```

设计参照页：本地开发时访问 `http://localhost:5173/.html`（不参与构建）。

其余可用命令：

```bash
npm run typecheck   # tsc --noEmit
npm run lint        # eslint src/**/*.{ts,tsx}
npm run test        # node --test tests/*.test.ts（Node 22 直接跑 TS，零测试依赖）
```

`tests/` 覆盖了最容易出错的三块纯逻辑：金额解析（`money.ts`，含「12块5」这种口语写法）、月份与分/元换算（`format.ts`）、小票文本解析（`receiptText.ts`）。改这三处时先跑 `npm test`。

## 安装到桌面（PWA）

`public/manifest.webmanifest` + `public/sw.js` 让网页版可以「添加到主屏幕」，并在断网时打开已缓存的界面：

- 图标：`icon-192.png` / `icon-512.png` / `icon-maskable-512.png`（由 `favicon.svg` 生成，替换图标时请一并重出三张 PNG）。
- Service Worker 只在**生产构建**里注册（`src/main.tsx` 里判断 `import.meta.env.PROD`），`npm run dev` 下不会缓存，免得改代码看不到效果。
- 预缓存只放应用外壳（HTML/CSS/JS/图标）。26MB 的 ONNX wasm 和识别模型**故意不预缓存**，交给浏览器 HTTP 缓存，避免首次安装就吃掉几十 MB。
- `vite.config.ts` 的 `base: "./"` 让 `sw.js` 用相对作用域，部署在子路径也能装。


## 部署到 GitHub Pages

仓库已带 [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml)，推到 `main` 自动构建并发布。

1. 仓库 **Settings → Pages → Build and deployment → Source** 选 **GitHub Actions**。
2. 推送 `main`，或在 Actions 页手动运行 **Deploy to GitHub Pages**。
3. `vite.config.ts` 的 `base: "./"` 让资源按相对路径加载，放到任意子路径都不用改配置。

静态站不需要后端。OCR 模型与运行时随站点一起发布；拍物抠图首次仍会从 Hugging Face 镜像下载模型。

## 可选 AI 接口

在「本机 → 偏好」里填写，全部可留空。任意 OpenAI 兼容接口都可以：

- 文字解析：默认 `https://api.deepseek.com/v1` + `deepseek-chat`
- 小票视觉：如 `gpt-4o-mini`、`qwen-vl-plus`
- 语音转写：如 `whisper-1`
- 图片生成：需支持 `POST /images/edits`，如 `gpt-image-1`

CORS 不方便时，仓库里带了两个可部署的 Cloudflare Worker，步骤见 [`serverless/README.md`](serverless/README.md)：

- `worker.mjs`：转发到你自己的上游 Key，浏览器只拿 `PROXY_TOKEN`。
- `worker-ai.mjs`：绑定 Cloudflare Workers AI，自带文本和视觉模型，不需要上游 Key。

额度走部署者自己的 Cloudflare 账号，项目不内置任何公开 Key。

## 目录

```
tokens.css          设计变量（颜色、字号、圆角、投影、间距）
index.html          应用外壳（含 manifest 与 apple-touch-icon）
eslint.config.js    flat config（src 全量 lint）
tests/              node --test 单测（money / format / receiptText）
public/
  manifest.webmanifest  PWA 清单
  sw.js                 Service Worker（仅生产环境注册）
  icon-*.png            主屏幕图标（192 / 512 / maskable 512）
serverless/         可选的 Cloudflare Worker 代理（视觉 / 转写）
src/
  styles.css        基础排版与旧版布局（已裁掉死代码）
  candy.css         糖纸贴贴组件层
  App.tsx           路由与外框
  views/            17 个页面
  components/       导航、页签、通用 UI、图标、Logo
  lib/              storage / db / bills / categories / journals / stickers /
                    ai / money / receiptText / ocr / vision / asr / imagegen /
                    cutout / insights / stickerArt / speech / imageFile /
                    flow / version / mock / router / format
.html               首页设计参照（仅本地）
drafts/-b.html      另一版方向草稿（仅本地）
```

## 打包成手机 App（Android / iOS）

项目已用 [Capacitor 8](https://capacitorjs.com/) 打包成原生 App：`android/` 和 `ios/` 两个目录就是原生工程，网页内容放在各自的 `assets/public` / `App/public` 里。`capacitor.config.ts` 里 `appId` 是 `com.himwang.suikouji`，`appName` 是「随口记」。

**抠图模型已内置在安装包里，不需要联网下载**（0.3.0 起）：
- **Android**：原生 Java 插件 `CutoutPlugin` + ONNX Runtime，`assets/models/u2netp.onnx`（4.6MB，Apache-2.0），arm64-v8a。APK 约 32MB。
- **iOS**：原生 Swift 插件 `CutoutPlugin` + Core ML，MIT 协议的 BiRefNet Lite fp16（约 78MB），由 CI 在构建时下载并编译成 `.mlmodelc` 打进包里。IPA 约 86MB，**要求 iOS 17+**。
- App 里走原生引擎；网页版行为不变，仍走浏览器内 WASM/transformers.js。

现成安装包在 [Releases](https://github.com/Him-Wang/vibe-account/releases) 下载（v0.3.0）。想自己编译才需要对应工具链：Android 需要 Windows/macOS/Linux + Java 21 + Android SDK；iOS 必须在 **macOS + Xcode** 上编译（Windows 上无法产出 IPA）。也可直接触发 Actions 的 **Build Mobile Apps** 工作流，云端会自动构建并产出 APK / 未签名 IPA。下面按平台说明。

### 通用：先把网页同步进原生工程

每次改完前端都要先构建，再把 `dist/` 拷进原生工程：

```bash
npm install
npm run cap:sync        # npm run build && cap sync
```

也可以在 Actions 里手动运行 **Build Mobile Apps**，云端会产出 APK 和未签名 IPA。

### Android

需要 **JDK 21** 和 **Android SDK 36**。

```bash
cd android
gradlew.bat assembleDebug      # Windows
./gradlew assembleDebug        # macOS / Linux
```

产物：`android/app/build/outputs/apk/debug/app-debug.apk`，当前约 51MB（含 OCR 运行时、OCR 模型和原生抠图模型）。

也可以 `npx cap open android` 用 Android Studio 打开，菜单 **Build → Build APK(s)**。正式包需自己建 keystore 签名。

已配置权限：`INTERNET`、`RECORD_AUDIO` / `MODIFY_AUDIO_SETTINGS`、旧设备读图。首次录音会弹麦克风授权。

### iOS

必须在 **macOS + Xcode** 上编译，要求 **iOS 17+**。CI 会产出未签名 IPA，可用 AltStore / Sideloadly 等工具配合免费 Apple ID 自签名安装（有效期 7 天，到期重签）。

<details>
<summary>展开：用 Xcode 编译并安装到真机</summary>

1. 在 Mac 上 clone 并同步：

   ```bash
   git clone https://github.com/Him-Wang/vibe-account.git
   cd vibe-account
   npm install
   npm run cap:sync
   npx cap open ios
   ```

   Capacitor 8 使用 Swift Package Manager，打开 `ios/App/App.xcodeproj`（不是 workspace）。

2. 在 Xcode 选中 **App** target → **Signing & Capabilities**：
   - 勾选 **Automatically manage signing**，Team 用免费 Apple ID 登录即可。
   - Bundle Identifier 保持 `com.himwang.suikouji`；被占用就换自己的唯一值，并同步修改 `capacitor.config.ts` 的 `appId`。
   - 确认 `Info.plist` 里有 `NSMicrophoneUsageDescription`（仓库已配好）。

3. 连接真机，选中设备，点 **▶ Run**。

4. 首次打开若提示「不受信任的开发者」，到 iPhone **设置 → 通用 → VPN 与设备管理** 信任你的 Apple ID。免费签名 7 天有效。

</details>

### 手机端注意点

- 抠图模型内置在安装包里，离线可用。
- 首次**语音**仍会下载本机 Whisper 模型（约 60MB），需要联网一次。
- OCR 使用随 App 打包的模型和 WASM，不联网。
- `capacitor.config.ts` 的 `iosScheme: "capacitor"` 不要改成 `file://`，否则 `fetch` / WASM 会受限。

## 数据备份

- 键前缀：`vibe-account:v1:`
- 集合：`bills` / `categories` / `stickers` / `journalBooks` / `journals`
- 另有 `settings` 保存接口地址、模型与 Key（不参与导出）
- 浏览器配额满时写入会失败；图片多时建议先导出备份再清理贴册。

## 说明

- **小票**：PP-OCRv6_tiny 本地识别，本机解析商家、日期、明细与合计；只有配置视觉模型后才会把图片发出去核对。
- **拍物**：默认只做本地抠图；配置图片生成后才会把商品图发出去换画风。
- **语音**：不配置也能用本地 Whisper；配置后优先走云端转写。
- **存储**：浏览器配额满时写入会失败并弹提示（不再假装存好了），图片多时建议先导出备份再清理贴册。
- **模型许可**：PP-OCR 模型为 Apache-2.0；BiRefNet-lite 为 MIT；u2netp 为 Apache-2.0。
