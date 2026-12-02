import { useState } from "react";
import { saveSettings, useSettings } from "../lib/settings";
import { getAiTier } from "../lib/aiTier";
import { toast } from "../lib/ui";
import { Field, NavBar } from "../components/ui";
import { VISION_PRESETS } from "../lib/vision";
import { ASR_PRESETS } from "../lib/asr";
import { IMAGE_PRESETS } from "../lib/imagegen";
import { navigate } from "../lib/router";
import { formatBytes, usedBytes } from "../lib/storage";
import { APP_VERSION } from "../lib/version";

export default function Settings() {
  const settings = useSettings();
  const tier = getAiTier();
  const [levelUp, setLevelUp] = useState(false);
  const [baseUrl, setBaseUrl] = useState(settings.baseUrl);
  const [model, setModel] = useState(settings.model);
  const [apiKey, setApiKey] = useState(settings.apiKey);
  const [showKey, setShowKey] = useState<Record<string, boolean>>({});
  const toggleKey = (field: string) => setShowKey((prev) => ({ ...prev, [field]: !prev[field] }));
  const [visionPreset, setVisionPreset] = useState(settings.visionPreset);
  const [visionBaseUrl, setVisionBaseUrl] = useState(settings.visionBaseUrl);
  const [visionModel, setVisionModel] = useState(settings.visionModel);
  const [visionApiKey, setVisionApiKey] = useState(settings.visionApiKey);
  const [asrPreset, setAsrPreset] = useState(settings.asrPreset);
  const [asrBaseUrl, setAsrBaseUrl] = useState(settings.asrBaseUrl);
  const [asrModel, setAsrModel] = useState(settings.asrModel);
  const [asrApiKey, setAsrApiKey] = useState(settings.asrApiKey);
  const [imagePreset, setImagePreset] = useState(settings.imagePreset);
  const [imageBaseUrl, setImageBaseUrl] = useState(settings.imageBaseUrl);
  const [imageModel, setImageModel] = useState(settings.imageModel);
  const [imageApiKey, setImageApiKey] = useState(settings.imageApiKey);

  /** 保存后如果档位提升，就给一个明确的「升级」反馈。 */
  const announceSave = (before: number, message: string) => {
    const after = getAiTier();
    if (after.level > before) {
      setLevelUp(true);
      window.setTimeout(() => setLevelUp(false), 1600);
      toast(`升级到 Lv.${after.level} · ${after.name}！`);
      return;
    }
    toast(message);
  };

  const pickVisionPreset = (id: string) => {
    setVisionPreset(id);
    const preset = VISION_PRESETS.find((p) => p.id === id);
    if (preset?.baseUrl) {
      setVisionBaseUrl(preset.baseUrl);
      setVisionModel(preset.model);
    }
  };

  const pickAsrPreset = (id: string) => {
    setAsrPreset(id);
    const preset = ASR_PRESETS.find((p) => p.id === id);
    if (preset?.baseUrl) {
      setAsrBaseUrl(preset.baseUrl);
      setAsrModel(preset.model);
    }
  };

  const saveVision = () => {
    const before = getAiTier().level;
    const active =
      visionPreset !== "off" &&
      Boolean(visionBaseUrl.trim() && visionModel.trim() && visionApiKey.trim());
    saveSettings({
      visionPreset,
      visionBaseUrl: visionBaseUrl.trim(),
      visionModel: visionModel.trim(),
      visionApiKey: visionApiKey.trim(),
    });
    announceSave(before, active ? "视觉模型已接上" : "视觉模型已关闭，只用本地 OCR");
  };

  const saveAsr = () => {
    const before = getAiTier().level;
    const active =
      asrPreset !== "off" &&
      Boolean(asrBaseUrl.trim() && asrModel.trim() && asrApiKey.trim());
    saveSettings({
      asrPreset,
      asrBaseUrl: asrBaseUrl.trim(),
      asrModel: asrModel.trim(),
      asrApiKey: asrApiKey.trim(),
    });
    announceSave(before, active ? "录音转写已接上" : "已切回本机语音");
  };

  const pickImagePreset = (id: string) => {
    setImagePreset(id);
    const preset = IMAGE_PRESETS.find((p) => p.id === id);
    if (preset?.baseUrl) {
      setImageBaseUrl(preset.baseUrl);
      setImageModel(preset.model);
    }
  };

  const saveImage = () => {
    const before = getAiTier().level;
    const active =
      imagePreset !== "off" &&
      Boolean(imageBaseUrl.trim() && imageModel.trim() && imageApiKey.trim());
    saveSettings({
      imagePreset,
      imageBaseUrl: imageBaseUrl.trim(),
      imageModel: imageModel.trim(),
      imageApiKey: imageApiKey.trim(),
    });
    announceSave(before, active ? "画风生成已接上" : "画风生成已关闭，拍物先存抠图");
  };

  const saveModel = () => {
    const before = getAiTier().level;
    saveSettings({ baseUrl: baseUrl.trim(), model: model.trim(), apiKey: apiKey.trim() });
    announceSave(before, "存好了");
  };

  return (
    <div className="page">
      <NavBar title="偏好" sub="解析、视觉、语音与画风" />

      <p className="settings-note">
        下面四项都可以不填。每接上一项，AI 通行证升一级，最高 Lv.4 满配版；不填也能扫票、说话、抠图、记账。
      </p>

      <section className={`ai-status-card tier-${tier.level}${levelUp ? " is-levelup" : ""}`}>
        <div className="ai-tier-head">
          <span className="ai-tier-stamp">Lv.{tier.level}</span>
          <div className="ai-tier-title">
            <strong>{tier.name}</strong>
            <small>{tier.tagline}</small>
          </div>
          <small className="ai-tier-count">{tier.activeCount}/4</small>
        </div>
        <div className="ai-status-rows">
          {tier.capabilities.map((cap) => (
            <span key={cap.key} className={cap.on ? "on" : ""}>
              <i />
              {cap.label}
              <b>{cap.on ? "已接" : "未接"}</b>
            </span>
          ))}
        </div>
        <div className="passport-bar" aria-hidden="true">
          <i style={{ width: `${(tier.level / 4) * 100}%` }} />
        </div>
        <p className="ai-tier-next">
          {tier.level >= 4
            ? "四项能力全部接上，已经是满配版。"
            : `再接上「${tier.nextLabel}」，就能升到 Lv.${tier.level + 1} ${tier.nextTier?.name}。`}
        </p>
        {tier.level > 0 && (
          <button className="btn small" onClick={() => navigate("/insights")}>
            去看这个月的账
          </button>
        )}
      </section>

      <section className="card form">
        <h3 className="card-title">语音与文字解析（可选）</h3>
        <p className="muted small">
          填一个 OpenAI 兼容接口，就能把整句话拆成多笔；不填则用本地规则解析。Key 只存在本机浏览器。
        </p>
        <Field label="接口地址">
          <input
            className="input"
            value={baseUrl}
            placeholder="https://api.deepseek.com/v1"
            onChange={(e) => setBaseUrl(e.target.value)}
          />
        </Field>
        <Field label="模型">
          <input
            className="input"
            value={model}
            placeholder="deepseek-chat"
            onChange={(e) => setModel(e.target.value)}
          />
        </Field>
        <Field label="API Key">
          <div className="key-row">
            <input
              className="input"
              type={showKey.parse ? "text" : "password"}
              value={apiKey}
              placeholder="sk-..."
              onChange={(e) => setApiKey(e.target.value)}
            />
            <button
              type="button"
              className="btn sm ghost"
              aria-pressed={!!showKey.parse}
              onClick={() => toggleKey("parse")}
            >
              {showKey.parse ? "隐藏" : "显示"}
            </button>
          </div>
        </Field>
        <button className="btn primary block" onClick={saveModel}>
          存下解析设置
        </button>
      </section>

      <section className="card form">
        <h3 className="card-title">小票视觉核对（可选）</h3>
        <p className="muted small">
          先选预设并填 Key 才会启用；否则只用本地 OCR。启用后扫票会在本机读字，再把图和字交给视觉模型核对。
        </p>
        <Field label="预设">
          <select
            className="input"
            value={visionPreset}
            onChange={(e) => pickVisionPreset(e.target.value)}
          >
            {VISION_PRESETS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
              </option>
            ))}
          </select>
        </Field>
        <Field label="接口地址">
          <input
            className="input"
            value={visionBaseUrl}
            placeholder="https://api.openai.com/v1"
            onChange={(e) => setVisionBaseUrl(e.target.value)}
          />
        </Field>
        <Field label="视觉模型">
          <input
            className="input"
            value={visionModel}
            placeholder="gpt-4o-mini"
            onChange={(e) => setVisionModel(e.target.value)}
          />
        </Field>
        <Field label="视觉 API Key">
          <div className="key-row">
            <input
              className="input"
              type={showKey.vision ? "text" : "password"}
              value={visionApiKey}
              placeholder="sk-..."
              onChange={(e) => setVisionApiKey(e.target.value)}
            />
            <button
              type="button"
              className="btn sm ghost"
              aria-pressed={!!showKey.vision}
              onClick={() => toggleKey("vision")}
            >
              {showKey.vision ? "隐藏" : "显示"}
            </button>
          </div>
        </Field>
        <button className="btn primary block" onClick={saveVision}>
          存下视觉设置
        </button>
      </section>

      <section className="card form">
        <h3 className="card-title">语音输入（可选）</h3>
        <p className="muted small">
          不填 Key 也能用：默认在手机浏览器里录音并用本地 Whisper 识别，不上传、不花钱（首次下载模型约 60MB）。
          填了 Key 则优先走云端转写；桌面 Chrome / Edge 也可用浏览器自带语音。
        </p>
        <Field label="预设">
          <select
            className="input"
            value={asrPreset}
            onChange={(e) => pickAsrPreset(e.target.value)}
          >
            {ASR_PRESETS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
              </option>
            ))}
          </select>
        </Field>
        <Field label="转写接口">
          <input
            className="input"
            value={asrBaseUrl}
            placeholder="https://api.openai.com/v1"
            onChange={(e) => setAsrBaseUrl(e.target.value)}
          />
        </Field>
        <Field label="转写模型">
          <input
            className="input"
            value={asrModel}
            placeholder="whisper-1"
            onChange={(e) => setAsrModel(e.target.value)}
          />
        </Field>
        <Field label="转写 API Key">
          <div className="key-row">
            <input
              className="input"
              type={showKey.asr ? "text" : "password"}
              value={asrApiKey}
              placeholder="sk-..."
              onChange={(e) => setAsrApiKey(e.target.value)}
            />
            <button
              type="button"
              className="btn sm ghost"
              aria-pressed={!!showKey.asr}
              onClick={() => toggleKey("asr")}
            >
              {showKey.asr ? "隐藏" : "显示"}
            </button>
          </div>
        </Field>
        <button className="btn primary block" onClick={saveAsr}>
          存下语音设置
        </button>
      </section>

      <section className="card form">
        <h3 className="card-title">图片生成（可选）</h3>
        <p className="muted small">
          配一个支持 /images/edits 的图片接口，拍物时才能真的把商品换成可爱、漫画、油画或素描。不配就只存抠图。
        </p>
        <Field label="预设">
          <select
            className="input"
            value={imagePreset}
            onChange={(e) => pickImagePreset(e.target.value)}
          >
            {IMAGE_PRESETS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
              </option>
            ))}
          </select>
        </Field>
        <Field label="图片接口">
          <input
            className="input"
            value={imageBaseUrl}
            placeholder="https://api.openai.com/v1"
            onChange={(e) => setImageBaseUrl(e.target.value)}
          />
        </Field>
        <Field label="图片模型">
          <input
            className="input"
            value={imageModel}
            placeholder="gpt-image-1"
            onChange={(e) => setImageModel(e.target.value)}
          />
        </Field>
        <Field label="图片 API Key">
          <div className="key-row">
            <input
              className="input"
              type={showKey.image ? "text" : "password"}
              value={imageApiKey}
              placeholder="sk-..."
              onChange={(e) => setImageApiKey(e.target.value)}
            />
            <button
              type="button"
              className="btn sm ghost"
              aria-pressed={!!showKey.image}
              onClick={() => toggleKey("image")}
            >
              {showKey.image ? "隐藏" : "显示"}
            </button>
          </div>
        </Field>
        <button className="btn primary block" onClick={saveImage}>
          存下图片设置
        </button>
      </section>

      <section className="card form">
        <h3 className="card-title">本地 OCR</h3>
        <p className="muted small">
          扫票默认用本机的 PP-OCRv6（官方 PaddleOCR.js），模型和运行时随站点一起加载，图片不出这台设备。
          上面的「小票视觉核对」只是可选的二次校对。
        </p>
      </section>

      <section className="card form">
        <h3 className="card-title">本机存储</h3>
        <p className="muted small">
          账单、贴册和图片都只存在这个浏览器里。浏览器给的空间通常只有几 MB 到几十 MB，图片多了会存不下。
        </p>
        <p className="storage-usage">
          已用 <strong>{formatBytes(usedBytes())}</strong>
          <span className="muted small">（更新于打开本页时）</span>
        </p>
        <button className="btn block" onClick={() => navigate("/mine/privacy")}>
          去导出备份
        </button>
      </section>

      <p className="muted small center">随口记 · 纯网页版 {APP_VERSION}</p>
    </div>
  );
}
