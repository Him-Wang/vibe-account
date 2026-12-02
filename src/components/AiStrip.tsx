import { navigate } from "../lib/router";
import { useAiTier } from "../lib/aiTier";
import { SparkIcon } from "./icons";

export function AiStrip() {
  const tier = useAiTier();
  const on = tier.level > 0;

  if (!on) {
    return (
      <button className="ai-strip" onClick={() => navigate("/mine/settings")}>
        <span className="ai-strip-icon">
          <SparkIcon size={17} />
        </span>
        <span className="ai-strip-text">
          <strong>AI 通行证未开通</strong>
          <small>配置后可升到 Lv.1–Lv.4，能力越多档位越高</small>
        </span>
        <span className="ai-strip-go">去开通 ›</span>
      </button>
    );
  }

  return (
    <button
      className={`ai-strip is-on tier-${tier.level}`}
      onClick={() => navigate("/insights")}
      aria-label={`AI 通行证 Lv.${tier.level} ${tier.name}，去看这个月的账`}
    >
      <span className="ai-strip-badge">
        <b>Lv.{tier.level}</b>
        <small>AI</small>
      </span>
      <span className="ai-strip-text">
        <strong>
          {tier.name}
          <span className="ai-strip-tag">AI 通行证</span>
        </strong>
        <small>{tier.activeLabels.join(" · ")} 已在线</small>
        <span className="ai-dots" aria-hidden="true">
          {tier.capabilities.map((cap) => (
            <i key={cap.key} className={cap.on ? "on" : ""} />
          ))}
        </span>
      </span>
      <span className="ai-strip-go">{tier.level >= 4 ? "满配 · 看账 ›" : "看这个月 ›"}</span>
    </button>
  );
}
