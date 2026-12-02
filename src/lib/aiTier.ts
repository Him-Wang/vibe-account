import { hasApiKey, hasImageGen, useSettings } from "./settings";
import { hasVision } from "./vision";
import { hasAsr } from "./asr";

export type AiCapabilityKey = "text" | "vision" | "asr" | "image";

export interface AiCapability {
  key: AiCapabilityKey;
  label: string;
  on: boolean;
}

export interface AiTier {
  level: number;
  name: string;
  tagline: string;
  capabilities: AiCapability[];
  activeCount: number;
  activeLabels: string[];
  /** 下一项还没接上的能力，全部接上时为 null。 */
  nextLabel: string | null;
  nextTier: { level: number; name: string } | null;
}

/** Lv.0–Lv.4，每接上一项 AI 能力升一级。 */
export const AI_TIERS = [
  { name: "本机版", tagline: "不接 Key，全部在本机完成。" },
  { name: "轻享版", tagline: "AI 已上线，一句话拆成多笔。" },
  { name: "进阶版", tagline: "两项能力在线，记账开始省心。" },
  { name: "旗舰版", tagline: "三项能力在线，像个贴身助理。" },
  { name: "满配版", tagline: "四项全开，体验拉满。" },
] as const;

const CAPABILITIES: { key: AiCapabilityKey; label: string; check: () => boolean }[] = [
  { key: "text", label: "文字解析", check: hasApiKey },
  { key: "vision", label: "小票核对", check: hasVision },
  { key: "asr", label: "语音转写", check: hasAsr },
  { key: "image", label: "画风生成", check: hasImageGen },
];

export function getAiTier(): AiTier {
  const capabilities = CAPABILITIES.map((item) => ({
    key: item.key,
    label: item.label,
    on: item.check(),
  }));
  const active = capabilities.filter((item) => item.on);
  const level = active.length;
  const next = capabilities.find((item) => !item.on);
  return {
    level,
    name: AI_TIERS[level].name,
    tagline: AI_TIERS[level].tagline,
    capabilities,
    activeCount: level,
    activeLabels: active.map((item) => item.label),
    nextLabel: next?.label ?? null,
    nextTier: level >= 4 ? null : { level: level + 1, name: AI_TIERS[level + 1].name },
  };
}

/** 订阅设置变化，配置保存后档位会立刻刷新。 */
export function useAiTier(): AiTier {
  useSettings();
  return getAiTier();
}
