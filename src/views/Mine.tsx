import { billService } from "../lib/bills";
import { journalService } from "../lib/journals";
import { stickerService } from "../lib/stickers";
import { formatFen } from "../lib/format";
import { useAiTier } from "../lib/aiTier";
import { navigate } from "../lib/router";
import { GoRow, NavBar } from "../components/ui";
import { LogoMark } from "../components/Logo";
import { SparkIcon, GearIcon, ShieldIcon, StickerIcon, TagIcon } from "../components/icons";

export default function Mine() {
  const tier = useAiTier();
  const total = billService.grandTotal();
  const count = billService.all().length;
  const books = journalService.listBooks().length;
  const stickers = stickerService.list().length;
  const voiceCount = billService.all().filter((b) => b.source === "voice").length;

  return (
    <div className="page">
      <NavBar title="本机" sub="只属于这台设备" showBack={false} />

      <section className="profile card">
        <div className="avatar">
          <LogoMark size={52} />
        </div>
        <div>
          <div className="profile-name">
            <h2>随口记</h2>
            <span className={`tier-chip tier-${tier.level}`}>Lv.{tier.level} · {tier.name}</span>
          </div>
          <p className="muted small">
            {tier.level > 0
              ? `${tier.activeCount}/4 项 AI 能力在线`
              : voiceCount > 0
                ? `已经用声音记了 ${voiceCount} 笔`
                : "说一句话，账就记好了"}
          </p>
        </div>
      </section>

      <section className={`ai-passport tier-${tier.level}`}>
        <div className="passport-head">
          <span className="passport-level">Lv.{tier.level}</span>
          <div className="passport-title">
            <strong>{tier.name}</strong>
            <small>{tier.tagline}</small>
          </div>
        </div>
        <div className="passport-caps">
          {tier.capabilities.map((cap) => (
            <span key={cap.key} className={cap.on ? "cap on" : "cap"}>
              <i aria-hidden="true" />
              <span>{cap.label}</span>
              <b>{cap.on ? "在线" : "未接"}</b>
            </span>
          ))}
        </div>
        <div className="passport-bar" aria-hidden="true">
          <i style={{ width: `${(tier.level / 4) * 100}%` }} />
        </div>
        <button className="btn primary block" onClick={() => navigate("/mine/settings")}>
          {tier.level >= 4
            ? "四项全开，查看 AI 设置"
            : `把「${tier.nextLabel}」接上，升到 Lv.${tier.level + 1} ${tier.nextTier?.name}`}
        </button>
      </section>

      <section className="stat-strip">
        <div>
          <strong>{count}</strong>
          <small>笔</small>
        </div>
        <div>
          <strong>¥{formatFen(total)}</strong>
          <small>累计支出</small>
        </div>
        <div>
          <strong>{books}</strong>
          <small>本贴册</small>
        </div>
        <div>
          <strong>{stickers}</strong>
          <small>张贴纸</small>
        </div>
      </section>

      <section className="card list">
        <GoRow icon={<SparkIcon />} title="看账" desc="AI 分析流水，给省钱建议" to="/insights" />
        <GoRow icon={<TagIcon />} title="标签册" desc="记账标签和日期" to="/categories" />
        <GoRow icon={<StickerIcon />} title="图鉴" desc="拍物时自动收进来" to="/mine/stickers" />
        <GoRow icon={<GearIcon />} title="偏好" desc="解析、视觉和语音" to="/mine/settings" />
        <GoRow icon={<ShieldIcon />} title="保险箱" desc="导出、导入、清空" to="/mine/privacy" />
      </section>

      <p className="muted small center footer-note">
        纯网页版 · 东西都在本机浏览器里
        <br />
        随时可以导出，或一键清空
      </p>
    </div>
  );
}
