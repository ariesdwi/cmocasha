'use client';

import { useState, useEffect, useCallback } from 'react';

// ─── Types ────────────────────────────────────────────────────────────────────
interface HashtagGroups {
  branded?: string[];
  niche?: string[];
  volume_tinggi?: string[];
  trending?: string[];
}
interface ContentSection {
  hook?: string;
  hook_visual?: string;
  caption_reels?: string;
  cta_primary?: string;
  cta_secondary?: string;
  hashtags?: HashtagGroups | string[];
}
interface SubScene {
  tip: number;
  duration_sec: number;
  visual?: string;
  text_overlay?: string;
  vo?: string;
}
interface Scene {
  scene: number;
  label?: string;
  duration_sec: number;
  timestamp?: string;
  visual?: string;
  text_overlay?: string;
  text_animation?: string;
  vo?: string;
  music_or_sfx?: string;
  color_palette?: string[];
  typography?: string;
  retention_hook?: boolean;
  note?: string;
  sub_scenes?: SubScene[];
}
interface VideoProduction {
  duration_seconds?: number;
  fps?: number;
  aspect_ratio?: string;
  dimensions?: string;
  safe_zone_note?: string;
  scene_breakdown?: Scene[];
  talent?: { type?: string; on_screen?: boolean; tone?: string; note?: string };
  audio?: { bgm_mood?: string; bgm_note?: string; voiceover?: boolean; vo_tone?: string; sfx?: string[] };
  post_production?: { transition_style?: string; subtitle_style?: Record<string, string>; color_grading?: string };
  export_specs?: { format?: string; codec?: string; resolution?: string; fps?: number; bitrate?: string; file_size_max?: string };
}
interface ContentScore {
  engagement_potential?: number;
  brand_alignment?: number;
  relatability?: number;
  shareability?: number;
  educational_value?: number;
  cmo_recommendation?: string;
}
interface TargetPersona {
  segment?: string;
  age_range?: string;
  geo?: string;
  income_range?: string;
  pain_point?: string;
}
interface CMOContent {
  id: string;
  platform: string;
  pillar?: string;
  topic?: string;
  format?: string;
  status: string;
  created_at?: string;
  _filename?: string;
  _filepath?: string;
  // flat fields
  niche?: string;
  hook?: string;
  caption?: string;
  script?: string[];
  slides?: string[];
  cta?: string;
  posting_time?: string;
  hashtags?: HashtagGroups | string[];
  best_post_time?: string | { primary: string; secondary: string };
  hook_visual?: string;
  caption_reels?: string;
  cta_primary?: string;
  cta_secondary?: string;
  content_score?: ContentScore;
  target_persona?: TargetPersona;
  video_production?: VideoProduction;
  visual_brief?: any;
  brand_safety_notes?: string;
  reference_content?: string[];
  approval_workflow?: Record<string, string>;
  carousel_slides?: string[];
  _strategy_ref?: { period?: string; generated_at?: string; main_objective?: string; key_themes?: string[] };
  // nested fields
  content?: ContentSection;
  distribution?: { best_post_time?: { primary: string; secondary: string }; posting_account?: string; utm_link?: string };
  post_result?: { method?: string; status?: string; post_id?: string; note?: string };
}

// Strategy types
interface ContentIdea {
  title: string;
  pillar?: string;
  platform: string;
  format: string;
  hook?: string;
  description?: string;
}
interface ActionItem {
  priority: string;
  task: string;
  deadline: string;
  owner?: string;
}
interface Strategy {
  period?: string;
  generated_at?: string;
  executive_summary?: string;
  main_objective?: string;
  key_themes?: string[];
  weekly_content_plan?: Array<{
    week_label?: string;
    focus?: string;
    instagram_posts?: number;
    tiktok_videos?: number;
    campaign_idea?: string;
    key_message?: string;
  }>;
  content_ideas?: ContentIdea[];
  hashtag_strategy?: { primary?: string[]; secondary?: string[]; trending_suggestions?: string[] };
  kpi_targets?: Record<string, string>;
  action_items?: ActionItem[];
  competitor_insights?: string;
  cmo_notes?: string;
  growth_roadmap?: {
    current_state?: string;
    bottleneck?: string;
    primary_lever?: string;
    milestone_week_1?: string;
    milestone_week_2?: string;
    milestone_week_4?: string;
  };
}
interface Analytics {
  period?: string;
  generated_at?: string;
  metrics?: {
    instagram?: Record<string, number>;
    tiktok?: Record<string, number>;
  };
  kpis?: Record<string, Record<string, number>>;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────
function norm(item: CMOContent) {
  const c = item.content;
  return {
    hook:         c?.hook         || item.hook        || '',
    hookVisual:   c?.hook_visual  || item.hook_visual || '',
    caption:      c?.caption_reels || item.caption_reels || item.caption || '',
    ctaPrimary:   item.cta || c?.cta_primary  || item.cta_primary  || '',
    ctaSecondary: c?.cta_secondary || item.cta_secondary || '',
    hashtags:     (c?.hashtags    || item.hashtags) as HashtagGroups | string[] | undefined,
    bestPostTime: item.posting_time || item.distribution?.best_post_time || item.best_post_time,
    score:        item.content_score,
    persona:      item.target_persona,
    videoProd:    item.video_production,
    visualBrief:  item.visual_brief,
    brandSafety:  item.brand_safety_notes,
    approval:     item.approval_workflow,
    refs:         item.reference_content,
    carouselSlides: item.slides || item.carousel_slides,
    script:       item.script,
    strategyRef:  item._strategy_ref,
  };
}
const PLAT_COLOR: Record<string, string> = { instagram: '#E1306C', tiktok: '#EE1D52' };
const PLAT_ICON:  Record<string, string> = { instagram: '📸', tiktok: '🎵' };
const FMT_COLOR:  Record<string, string> = { reels: '#9C27B0', video: '#9C27B0', carousel: '#FF6F00', 'single image': '#1565C0' };
const STATUS_STYLE: Record<string, { bg: string; color: string; border: string }> = {
  pending: { bg: '#fff8e1', color: '#E65100', border: '#FFE082' },
  posted:  { bg: '#e8f5e9', color: '#2E7D32', border: '#A5D6A7' },
  failed:  { bg: '#ffebee', color: '#C62828', border: '#EF9A9A' },
};
function scoreColor(v: number) { return v >= 85 ? '#2E7D32' : v >= 70 ? '#F57C00' : '#C62828'; }
function fmtDate(s?: string) {
  if (!s) return '–';
  try { return new Date(s).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' }); } catch { return s; }
}
function avgScore(score?: ContentScore) {
  if (!score) return 0;
  const vals = [score.engagement_potential, score.brand_alignment, score.relatability, score.shareability, score.educational_value].filter(Boolean) as number[];
  return vals.length ? Math.round(vals.reduce((a, b) => a + b, 0) / vals.length) : 0;
}

// ─── Micro-components ─────────────────────────────────────────────────────────
function Badge({ label, color, bg, border }: { label: string; color: string; bg: string; border?: string }) {
  return (
    <span style={{ background: bg, color, border: `1px solid ${border || bg}`, padding: '0.2rem 0.65rem', borderRadius: 999, fontSize: '0.72rem', fontWeight: 700, letterSpacing: '0.03em', whiteSpace: 'nowrap', fontFamily: 'var(--font-sans)' }}>
      {label}
    </span>
  );
}
function SectionTitle({ icon, title }: { icon: string; title: string }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', margin: '1.5rem 0 0.75rem' }}>
      <span style={{ fontSize: '1rem' }}>{icon}</span>
      <span style={{ fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: '#2E7D32', fontFamily: 'var(--font-sans)' }}>{title}</span>
      <div style={{ flex: 1, height: 1, background: '#e8eaed' }} />
    </div>
  );
}
function ScoreBar({ label, value }: { label: string; value?: number }) {
  if (!value) return null;
  const color = scoreColor(value);
  return (
    <div style={{ marginBottom: '0.65rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', marginBottom: '0.3rem' }}>
        <span style={{ color: '#555' }}>{label}</span>
        <span style={{ fontWeight: 700, color, fontFamily: 'var(--font-sans)' }}>{value}%</span>
      </div>
      <div style={{ background: '#f0f0f0', borderRadius: 999, height: 7, overflow: 'hidden' }}>
        <div style={{ background: color, borderRadius: 999, height: 7, width: `${value}%`, transition: 'width 0.6s ease' }} />
      </div>
    </div>
  );
}
function HashtagPills({ hashtags }: { hashtags?: HashtagGroups | string[] }) {
  if (!hashtags) return null;
  if (Array.isArray(hashtags)) {
    return (
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.3rem' }}>
        {hashtags.map((t, i) => <span key={i} style={{ background: '#e8f5e9', color: '#2E7D32', padding: '0.2rem 0.6rem', borderRadius: 999, fontSize: '0.74rem' }}>{t}</span>)}
      </div>
    );
  }
  const groups = [
    { k: 'branded'       as const, label: 'Brand',         color: '#2E7D32', bg: '#e8f5e9' },
    { k: 'niche'         as const, label: 'Niche',          color: '#0277BD', bg: '#e1f5fe' },
    { k: 'volume_tinggi' as const, label: 'Volume Tinggi',  color: '#6A1B9A', bg: '#f3e5f5' },
    { k: 'trending'      as const, label: 'Trending',       color: '#E65100', bg: '#fff3e0' },
  ];
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
      {groups.filter(g => (hashtags as HashtagGroups)[g.k]?.length).map(g => (
        <div key={g.k}>
          <div style={{ fontSize: '0.67rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: g.color, marginBottom: '0.3rem' }}>{g.label}</div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.3rem' }}>
            {(hashtags as HashtagGroups)[g.k]!.map((t, i) => <span key={i} style={{ background: g.bg, color: g.color, padding: '0.2rem 0.6rem', borderRadius: 999, fontSize: '0.74rem', fontWeight: 500 }}>{t}</span>)}
          </div>
        </div>
      ))}
    </div>
  );
}
function BestTime({ bpt }: { bpt?: string | { primary: string; secondary: string } }) {
  if (!bpt) return <span style={{ color: '#bbb' }}>–</span>;
  if (typeof bpt === 'string') return <span>⏰ {bpt}</span>;
  return <span>⏰ <strong>{bpt.primary}</strong> <span style={{ color: '#999', fontSize: '0.75rem' }}>/ {bpt.secondary}</span></span>;
}
function InfoRow({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) {
  return (
    <div style={{ display: 'flex', gap: '0.75rem', padding: '0.4rem 0', borderBottom: '1px solid #f5f5f5' }}>
      <span style={{ color: '#999', minWidth: 100, flexShrink: 0, fontSize: '0.8rem' }}>{label}</span>
      <span style={{ color: highlight ? '#C62828' : '#333', fontWeight: highlight ? 600 : 400, fontSize: '0.82rem', lineHeight: 1.4 }}>{value}</span>
    </div>
  );
}
function MetaChip({ label, value }: { label: string; value: string }) {
  return (
    <div style={{ background: '#f0f4ff', borderRadius: 6, padding: '0.3rem 0.7rem', fontSize: '0.78rem', display: 'flex', gap: '0.3rem' }}>
      <span style={{ color: '#aaa' }}>{label}</span>
      <span style={{ fontWeight: 700, color: '#3949AB' }}>{value}</span>
    </div>
  );
}

// ─── Script Timeline ──────────────────────────────────────────────────────────
type ScriptLineType = 'visual' | 'narasi' | 'overlay' | 'default';
function parseScriptLine(line: string): { type: ScriptLineType; prefix: string; body: string } {
  if (typeof line !== 'string') line = String(line ?? '');
  const upper = line.toUpperCase();
  if (upper.startsWith('VISUAL:'))        return { type: 'visual',  prefix: 'VISUAL',        body: line.replace(/^VISUAL:\s*/i, '') };
  if (upper.startsWith('NARASI:'))        return { type: 'narasi',  prefix: 'NARASI',         body: line.replace(/^NARASI:\s*/i, '') };
  if (upper.startsWith('OVERLAY TEXT:')) return { type: 'overlay', prefix: 'OVERLAY TEXT',   body: line.replace(/^OVERLAY TEXT:\s*/i, '') };
  if (upper.startsWith('OVERLAY:'))      return { type: 'overlay', prefix: 'OVERLAY',        body: line.replace(/^OVERLAY:\s*/i, '') };
  return { type: 'default', prefix: '', body: line };
}
const SCRIPT_LINE_STYLE: Record<ScriptLineType, { icon: string; labelColor: string; labelBg: string; bodyColor: string; borderColor: string; bg: string }> = {
  visual:  { icon: '🎥', labelColor: '#1565C0', labelBg: '#e3f2fd', bodyColor: '#1a237e', borderColor: '#90CAF9', bg: '#f3f8ff' },
  narasi:  { icon: '🎙', labelColor: '#6A1B9A', labelBg: '#f3e5f5', bodyColor: '#311B92', borderColor: '#CE93D8', bg: '#fdf5ff' },
  overlay: { icon: '📌', labelColor: '#E65100', labelBg: '#fff3e0', bodyColor: '#BF360C', borderColor: '#FFCC80', bg: '#fffbf5' },
  default: { icon: '▶️', labelColor: '#2E7D32', labelBg: '#e8f5e9', bodyColor: '#212121', borderColor: '#A5D6A7', bg: '#fafff9' },
};

// Render one script item — handles both plain strings and scene objects
function ScriptItem({ item, index }: { item: any; index: number }) {
  // ── Object scene (dari AI baru) ──────────────────────────
  if (item && typeof item === 'object') {
    const scene        = item.scene || item.timestamp || `Scene ${index + 1}`;
    const visual       = item.visual || '';
    const overlay      = Array.isArray(item.text_overlay)
      ? item.text_overlay.join(' / ')
      : (item.text_overlay || '');
    const vo           = item.vo || item.narasi || '';
    const music        = item.music_or_sfx || '';
    const bg_color     = item.background_color || '';
    return (
      <div style={{ display: 'flex', gap: '0.7rem', alignItems: 'flex-start' }}>
        <div style={{ flexShrink: 0, width: 28, borderRadius: 6, background: '#e8f5e9', border: '1.5px solid #A5D6A7', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.6rem', fontWeight: 800, color: '#2E7D32', fontFamily: 'var(--font-sans)', padding: '0.25rem 0.15rem', textAlign: 'center', lineHeight: 1.2, minHeight: 24 }}>
          {scene}
        </div>
        <div style={{ flex: 1, background: '#fafafa', border: '1px solid #e8eaed', borderRadius: 10, padding: '0.6rem 0.85rem', display: 'flex', flexDirection: 'column', gap: '0.3rem' }}>
          {overlay && (
            <div style={{ display: 'flex', gap: '0.4rem', alignItems: 'flex-start' }}>
              <span style={{ fontSize: '0.72rem', background: '#fff3e0', color: '#E65100', borderRadius: 4, padding: '0.1rem 0.4rem', fontWeight: 800, flexShrink: 0 }}>TEXT</span>
              <span style={{ fontSize: '0.83rem', fontWeight: 700, color: '#212121', lineHeight: 1.4 }}>"{overlay}"</span>
            </div>
          )}
          {visual && (
            <div style={{ display: 'flex', gap: '0.4rem', alignItems: 'flex-start' }}>
              <span style={{ fontSize: '0.72rem', background: '#e3f2fd', color: '#1565C0', borderRadius: 4, padding: '0.1rem 0.4rem', fontWeight: 800, flexShrink: 0 }}>🎥</span>
              <span style={{ fontSize: '0.78rem', color: '#555', lineHeight: 1.45 }}>{visual}</span>
            </div>
          )}
          {vo && (
            <div style={{ display: 'flex', gap: '0.4rem', alignItems: 'flex-start' }}>
              <span style={{ fontSize: '0.72rem', background: '#f3e5f5', color: '#6A1B9A', borderRadius: 4, padding: '0.1rem 0.4rem', fontWeight: 800, flexShrink: 0 }}>🎙</span>
              <span style={{ fontSize: '0.78rem', color: '#555', lineHeight: 1.45 }}>{vo}</span>
            </div>
          )}
          {music && (
            <div style={{ display: 'flex', gap: '0.4rem', alignItems: 'flex-start' }}>
              <span style={{ fontSize: '0.72rem', background: '#e8f5e9', color: '#2E7D32', borderRadius: 4, padding: '0.1rem 0.4rem', fontWeight: 800, flexShrink: 0 }}>🎵</span>
              <span style={{ fontSize: '0.78rem', color: '#555' }}>{music}</span>
            </div>
          )}
          {bg_color && (
            <div style={{ display: 'flex', gap: '0.4rem', alignItems: 'center' }}>
              <span style={{ fontSize: '0.72rem', background: '#f5f5f5', color: '#888', borderRadius: 4, padding: '0.1rem 0.4rem', fontWeight: 800, flexShrink: 0 }}>BG</span>
              <span style={{ display: 'inline-block', width: 14, height: 14, borderRadius: 3, background: bg_color, border: '1px solid #e0e0e0', verticalAlign: 'middle' }} />
              <span style={{ fontSize: '0.72rem', color: '#888', fontFamily: 'monospace' }}>{bg_color}</span>
            </div>
          )}
        </div>
      </div>
    );
  }
  // ── Plain string (format lama) ──────────────────────────
  const { type, prefix, body } = parseScriptLine(String(item ?? ''));
  const s = SCRIPT_LINE_STYLE[type];
  return (
    <div style={{ display: 'flex', gap: '0.7rem', alignItems: 'flex-start' }}>
      <div style={{ flexShrink: 0, width: 24, height: 24, borderRadius: '50%', background: s.labelBg, border: `1.5px solid ${s.borderColor}`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.65rem', fontWeight: 800, color: s.labelColor, fontFamily: 'var(--font-sans)', marginTop: 2 }}>
        {index + 1}
      </div>
      <div style={{ flex: 1, background: s.bg, border: `1px solid ${s.borderColor}`, borderRadius: 10, padding: '0.55rem 0.8rem' }}>
        {prefix && (
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem', background: s.labelBg, color: s.labelColor, borderRadius: 999, padding: '0.1rem 0.5rem', fontSize: '0.62rem', fontWeight: 800, letterSpacing: '0.07em', textTransform: 'uppercase', marginBottom: '0.3rem' }}>
            {s.icon} {prefix}
          </div>
        )}
        {!prefix && <span style={{ marginRight: '0.35rem' }}>{s.icon}</span>}
        <div style={{ fontSize: '0.83rem', color: s.bodyColor, lineHeight: 1.55 }}>{body}</div>
      </div>
    </div>
  );
}

function ScriptTimeline({ lines }: { lines: any[] }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
      {lines.map((line, i) => <ScriptItem key={i} item={line} index={i} />)}
    </div>
  );
}

// ─── Scene Timeline ───────────────────────────────────────────────────────────
function SceneTimeline({ scenes }: { scenes: Scene[] }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
      {scenes.map((s, i) => (
        <div key={i} style={{ borderLeft: `3px solid ${s.retention_hook ? '#E65100' : '#4CAF50'}`, paddingLeft: '0.85rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '0.4rem', marginBottom: '0.3rem' }}>
            <div style={{ background: '#2E7D32', color: 'white', borderRadius: 999, width: 22, height: 22, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.68rem', fontWeight: 800, flexShrink: 0 }}>{s.scene}</div>
            {s.label    && <span style={{ fontWeight: 700, fontSize: '0.83rem', color: '#212121' }}>{s.label}</span>}
            {s.timestamp && <span style={{ fontSize: '0.72rem', color: '#aaa', fontFamily: 'monospace' }}>{s.timestamp}</span>}
            <span style={{ background: '#f0f4ff', color: '#3949AB', padding: '0.1rem 0.45rem', borderRadius: 4, fontSize: '0.72rem', fontWeight: 600 }}>{s.duration_sec}s</span>
            {s.retention_hook && <span style={{ background: '#fff3e0', color: '#E65100', padding: '0.1rem 0.45rem', borderRadius: 4, fontSize: '0.68rem', fontWeight: 700 }}>🔥 Pattern Interrupt</span>}
          </div>
          {s.text_overlay && <div style={{ fontSize: '0.8rem', color: '#333', fontWeight: 600, marginBottom: '0.2rem' }}>📌 "{s.text_overlay}"</div>}
          {s.vo          && <div style={{ fontSize: '0.78rem', color: '#555', marginBottom: '0.2rem' }}>🎙 {s.vo}</div>}
          {s.music_or_sfx && <div style={{ fontSize: '0.78rem', color: '#1565C0', marginBottom: '0.2rem' }}>🎵 {s.music_or_sfx}</div>}
          {s.visual      && <div style={{ fontSize: '0.75rem', color: '#777' }}>🎥 {s.visual}</div>}
          {s.note        && <div style={{ fontSize: '0.72rem', color: '#E65100', marginTop: '0.25rem', fontStyle: 'italic' }}>💡 {s.note}</div>}
          {!!s.sub_scenes?.length && (
            <div style={{ marginTop: '0.6rem', display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
              {s.sub_scenes.map((ss, j) => (
                <div key={j} style={{ background: '#f9fafb', borderRadius: 8, padding: '0.5rem 0.75rem', fontSize: '0.78rem', border: '1px solid #f0f0f0' }}>
                  <div style={{ fontWeight: 700, marginBottom: '0.2rem' }}>Tip {ss.tip} <span style={{ color: '#aaa', fontWeight: 400 }}>({ss.duration_sec}s)</span></div>
                  {ss.text_overlay && <div style={{ color: '#555' }}>📌 {ss.text_overlay}</div>}
                  {ss.vo           && <div style={{ color: '#777', marginTop: '0.15rem' }}>🎙 {ss.vo}</div>}
                  {ss.visual       && <div style={{ color: '#999', marginTop: '0.15rem' }}>🎥 {ss.visual}</div>}
                </div>
              ))}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

// ─── Detail Side Panel ────────────────────────────────────────────────────────
function DetailPanel({ item, onClose, onPost, onDelete, posting, onCaptionSaved, onBlast, onRequeue, onItemUpdated }: {
  item: CMOContent; onClose: () => void;
  onPost: (id: string) => void; onDelete: (id: string) => void; posting: boolean;
  onCaptionSaved?: (id: string, newCaption: string) => void;
  onBlast?: (id: string, platforms: string) => void;
  onRequeue?: (id: string) => void;
  onItemUpdated?: (id: string, patch: Partial<CMOContent>) => void;
}) {
  const n = norm(item);
  const scenes = n.videoProd?.scene_breakdown || (n.visualBrief?.scene_breakdown as Scene[] | undefined) || [];
  const ss = STATUS_STYLE[item.status] || { bg: '#f5f5f5', color: '#555', border: '#ddd' };
  const platColor = PLAT_COLOR[item.platform?.toLowerCase()] || '#555';

  const [editCaption, setEditCaption] = useState(false);
  const [captionDraft, setCaptionDraft] = useState(n.caption);
  const [savingCaption, setSavingCaption] = useState(false);
  const [captionSaveMsg, setCaptionSaveMsg] = useState<string | null>(null);
  const [captionCopied, setCaptionCopied] = useState(false);
  const [jsonCopied,    setJsonCopied]    = useState(false);
  const [blasting,      setBlasting]      = useState(false);
  const [blastMsg,      setBlastMsg]      = useState<string | null>(null);

  // Edit mode states
  const [editMode,         setEditMode]         = useState(false);
  const [editSaving,       setEditSaving]       = useState(false);
  const [editSaveMsg,      setEditSaveMsg]      = useState<string | null>(null);
  const [draftFormat,      setDraftFormat]      = useState(item.format || '');
  const [draftNiche,       setDraftNiche]       = useState(item.niche || '');
  const [draftHook,        setDraftHook]        = useState(n.hook);
  const [draftCta,         setDraftCta]         = useState(n.ctaPrimary);
  const [draftPostingTime, setDraftPostingTime] = useState(item.posting_time || '');
  const [draftHashtags,    setDraftHashtags]    = useState(() => {
    if (!n.hashtags) return '';
    if (Array.isArray(n.hashtags)) return (n.hashtags as string[]).join(' ');
    return Object.values(n.hashtags as Record<string, string[]>).flat().join(' ');
  });
  const [draftSlides, setDraftSlides] = useState(() => (n.carouselSlides || []).join('\n'));

  // Default blast ke platform LAIN dari platform item ini
  const itemPlat = item.platform?.toLowerCase() || '';
  const fmt         = item.format?.toLowerCase() || '';
  const isCarousel   = fmt === 'carousel';
  const isSingleImg  = fmt === 'single image';
  const isReelsVid   = fmt === 'reels' || fmt === 'video';

  const defaultBlast = itemPlat === 'instagram' ? 'tiktok'
                     : itemPlat === 'tiktok'    ? 'instagram'
                     : 'instagram,tiktok';
  const [blastPlatforms, setBlastPlatforms] = useState(defaultBlast);

  const handleBlastClick = async () => {
    if (!onBlast) return;
    setBlasting(true);
    setBlastMsg(null);
    try {
      await onBlast(item.id, blastPlatforms);
      setBlastMsg('✅ Blast selesai!');
    } catch {
      setBlastMsg('❌ Blast gagal');
    }
    setBlasting(false);
  };

  const isInboxUploaded = item.platform?.toLowerCase() === 'tiktok' &&
    (item.post_result?.method === 'content_posting_api_inbox_file_upload' ||
     item.post_result?.status === 'inbox_uploaded');

  const handleCopyTikTokCaption = () => {
    const allTags = !n.hashtags ? [] : Array.isArray(n.hashtags)
      ? n.hashtags
      : Object.values(n.hashtags as HashtagGroups).flat();
    const text = [n.caption, allTags.join(' ')].filter(Boolean).join('\n\n');
    navigator.clipboard.writeText(text);
    setCaptionCopied(true);
    setTimeout(() => setCaptionCopied(false), 2500);
  };

  const handleSaveCaption = async () => {
    if (!item._filepath) return;
    setSavingCaption(true);
    setCaptionSaveMsg(null);
    try {
      const res = await fetch('/api/cmo/queue', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ filepath: item._filepath, caption: captionDraft }),
      });
      if (res.ok) {
        setCaptionSaveMsg('✅ Tersimpan');
        setEditCaption(false);
        onCaptionSaved?.(item.id, captionDraft);
      } else {
        const d = await res.json();
        setCaptionSaveMsg(`❌ ${d.error || 'Gagal menyimpan'}`);
      }
    } catch {
      setCaptionSaveMsg('❌ Gagal menyimpan');
    }
    setSavingCaption(false);
  };

  const handleSaveEdits = async () => {
    if (!item._filepath) return;
    setEditSaving(true);
    setEditSaveMsg(null);
    try {
      const res = await fetch('/api/cmo/queue', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          filepath: item._filepath,
          format: draftFormat,
          niche: draftNiche,
          hook: draftHook,
          cta: draftCta,
          posting_time: draftPostingTime,
          hashtags: draftHashtags,
          slides: draftSlides,
        }),
      });
      if (res.ok) {
        setEditSaveMsg('✅ Tersimpan');
        setEditMode(false);
        onItemUpdated?.(item.id, {
          format: draftFormat || item.format,
          niche: draftNiche || item.niche,
          hook: draftHook,
          cta: draftCta,
          posting_time: draftPostingTime || item.posting_time,
        });
      } else {
        const d = await res.json();
        setEditSaveMsg(`❌ ${d.error || 'Gagal menyimpan'}`);
      }
    } catch {
      setEditSaveMsg('❌ Gagal menyimpan');
    }
    setEditSaving(false);
  };

  return (
    <>
      <div onClick={onClose} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.4)', zIndex: 100, animation: 'fadeIn 0.2s ease', backdropFilter: 'blur(3px)' }} />
      <div style={{ position: 'fixed', top: 0, right: 0, bottom: 0, width: 560, background: 'white', zIndex: 101, overflowY: 'auto', boxShadow: '-12px 0 48px rgba(0,0,0,0.18)', animation: 'slideIn 0.28s cubic-bezier(0.4,0,0.2,1)', display: 'flex', flexDirection: 'column' }}>

        {/* ── Panel header ── */}
        <div style={{ padding: '1.5rem 1.5rem 1rem', borderBottom: '1px solid #f0f0f0', position: 'sticky', top: 0, background: 'white', zIndex: 2 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.85rem' }}>
            <div>
              <div style={{ fontSize: '0.7rem', color: '#bbb', letterSpacing: '0.06em', textTransform: 'uppercase', marginBottom: '0.2rem' }}>Content ID</div>
              <div style={{ fontFamily: 'monospace', fontWeight: 800, fontSize: '1.5rem', color: '#212121', letterSpacing: '0.08em' }}>{item.id}</div>
            </div>
            <button onClick={onClose} style={{ background: '#f5f5f5', border: 'none', cursor: 'pointer', width: 32, height: 32, borderRadius: 8, fontSize: '1.1rem', color: '#888', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>✕</button>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', marginBottom: '0.6rem' }}>
            <Badge label={`${PLAT_ICON[item.platform?.toLowerCase()] || '📱'} ${item.platform}`} color={platColor} bg={platColor + '18'} border={platColor + '40'} />
            {item.format && <Badge label={item.format} color={FMT_COLOR[item.format.toLowerCase()] || '#555'} bg={(FMT_COLOR[item.format.toLowerCase()] || '#555') + '18'} />}
            <Badge label={item.status} color={ss.color} bg={ss.bg} border={ss.border} />
            {item.pillar && <Badge label={item.pillar} color="#555" bg="#f5f5f5" />}
          </div>
          {item.niche && (
            <div style={{ background: '#f0f7ff', border: '1px solid #c5d9f5', borderRadius: 8, padding: '0.35rem 0.75rem', fontSize: '0.8rem', color: '#1565C0', fontWeight: 600, marginBottom: '0.4rem' }}>
              🎯 {item.niche}
            </div>
          )}
          {item.topic    && <div style={{ fontSize: '0.88rem', color: '#333', fontWeight: 600, marginBottom: '0.35rem' }}>📌 {item.topic}</div>}
          <div style={{ fontSize: '0.75rem', color: '#bbb' }}>📅 {fmtDate(item.created_at)}</div>
          <div style={{ marginTop: '1rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            {/* Primary action — full width */}
            {item.status !== 'posted' && (
              <button onClick={() => onPost(item.id)} disabled={posting} style={{ width: '100%', background: posting ? '#a5d6a7' : item.status === 'failed' ? 'linear-gradient(135deg, #1565C0, #1976D2)' : 'linear-gradient(135deg, #2E7D32, #4CAF50)', color: 'white', border: 'none', borderRadius: 10, padding: '0.8rem 1rem', fontWeight: 700, fontSize: '0.9rem', cursor: posting ? 'not-allowed' : 'pointer', opacity: posting ? 0.8 : 1, fontFamily: 'var(--font-sans)', boxShadow: posting ? 'none' : '0 4px 12px rgba(46,125,50,0.28)', letterSpacing: '-0.01em' }}>
                {posting ? '⏳ Posting...' : item.status === 'failed' ? `🔄 Retry ke ${PLAT_ICON[item.platform?.toLowerCase()] || ''} ${item.platform}` : `🚀 Post ke ${PLAT_ICON[item.platform?.toLowerCase()] || ''} ${item.platform}`}
              </button>
            )}
            {/* Secondary actions row */}
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button
                onClick={() => {
                  navigator.clipboard.writeText(JSON.stringify(item, null, 2));
                  setJsonCopied(true);
                  setTimeout(() => setJsonCopied(false), 2500);
                }}
                style={{ flex: 1, background: jsonCopied ? '#e8f5e9' : '#f8f9fa', color: jsonCopied ? '#2E7D32' : '#555', border: `1px solid ${jsonCopied ? '#a5d6a7' : '#e8eaed'}`, borderRadius: 8, padding: '0.55rem', fontWeight: 600, fontSize: '0.8rem', cursor: 'pointer', fontFamily: 'var(--font-sans)', transition: 'background 0.2s, color 0.2s' }}
              >
                {jsonCopied ? '✅ Disalin!' : '📋 Copy JSON'}
              </button>
              {item.status === 'pending' && (
                <button onClick={() => onDelete(item.id)} style={{ flex: 1, background: '#fff5f5', color: '#C62828', border: '1px solid #ffcdd2', borderRadius: 8, padding: '0.55rem', fontWeight: 600, fontSize: '0.8rem', cursor: 'pointer', fontFamily: 'var(--font-sans)' }}>🗑 Hapus</button>
              )}
              {(item.status === 'posted' || item.status === 'failed') && onRequeue && (
                <button onClick={() => onRequeue(item.id)} style={{ flex: 1, background: '#f0f7ff', color: '#1565C0', border: '1px solid #bbdefb', borderRadius: 8, padding: '0.55rem', fontWeight: 600, fontSize: '0.8rem', cursor: 'pointer', fontFamily: 'var(--font-sans)' }}>↩️ Antrian</button>
              )}
              {item._filepath && item.status !== 'posted' && (
                <button onClick={() => { setEditMode(m => !m); setEditSaveMsg(null); }} style={{ flex: 1, background: editMode ? '#f3e5f5' : '#f8f9fa', color: editMode ? '#6A1B9A' : '#555', border: `1px solid ${editMode ? '#ce93d8' : '#e8eaed'}`, borderRadius: 8, padding: '0.55rem', fontWeight: 600, fontSize: '0.8rem', cursor: 'pointer', fontFamily: 'var(--font-sans)', transition: 'background 0.2s, color 0.2s' }}>
                  {editMode ? '✕ Tutup Edit' : '✏️ Edit'}
                </button>
              )}
            </div>
            {/* Blast — compact single-line */}
            {onBlast && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', background: '#fff8f3', border: '1px solid #ffd5b4', borderRadius: 10, padding: '0.5rem 0.75rem' }}>
                <span style={{ fontSize: '0.72rem', color: '#E65100', fontWeight: 700, whiteSpace: 'nowrap', flexShrink: 0 }}>💥 Blast ke</span>
                <select
                  value={blastPlatforms}
                  onChange={e => setBlastPlatforms(e.target.value)}
                  disabled={blasting}
                  style={{ flex: 1, fontSize: '0.78rem', padding: '0.22rem 0.5rem', borderRadius: 6, border: '1px solid #ffd5b4', background: 'white', cursor: 'pointer', width: 'auto', minWidth: 0 }}
                >
                  {itemPlat !== 'tiktok'    && <option value="tiktok">🎵 TikTok</option>}
                  {itemPlat !== 'instagram' && <option value="instagram">📸 Instagram</option>}
                  {itemPlat !== 'instagram' && itemPlat !== 'tiktok' && <option value="instagram,tiktok">📸 IG + 🎵 TikTok</option>}
                </select>
                <button onClick={handleBlastClick} disabled={blasting} style={{ background: blasting ? '#ccc' : '#E65100', color: 'white', border: 'none', borderRadius: 7, padding: '0.32rem 0.85rem', fontWeight: 700, fontSize: '0.78rem', cursor: blasting ? 'not-allowed' : 'pointer', fontFamily: 'var(--font-sans)', whiteSpace: 'nowrap', flexShrink: 0 }}>
                  {blasting ? '⏳' : 'Blast'}
                </button>
                {blastMsg && <span style={{ fontSize: '0.7rem', color: blastMsg.startsWith('✅') ? '#2E7D32' : '#C62828', whiteSpace: 'nowrap', flexShrink: 0 }}>{blastMsg}</span>}
              </div>
            )}
          </div>
        </div>

        {/* ── Panel body ── */}
        <div style={{ padding: '0 1.5rem 2.5rem', flex: 1 }}>

          {/* ── Edit mode panel ── */}
          {editMode && (
            <div style={{ background: '#faf5ff', border: '1.5px solid #ce93d8', borderRadius: 12, padding: '1rem 1.25rem', margin: '1rem 0' }}>
              <div style={{ fontWeight: 700, fontSize: '0.82rem', color: '#6A1B9A', marginBottom: '0.85rem', letterSpacing: '-0.01em' }}>✏️ Edit Content</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                <div>
                  <label style={{ fontSize: '0.7rem', fontWeight: 700, color: '#888', textTransform: 'uppercase', letterSpacing: '0.06em', display: 'block', marginBottom: '0.25rem' }}>Format</label>
                  <select value={draftFormat} onChange={e => setDraftFormat(e.target.value)} style={{ width: '100%', padding: '0.45rem 0.75rem', borderRadius: 8, border: '1.5px solid #ce93d8', fontSize: '0.84rem', background: 'white', fontFamily: 'inherit' }}>
                    <option value="">— Pilih —</option>
                    <option value="reels">Reels</option>
                    <option value="carousel">Carousel</option>
                    <option value="single image">Single Image</option>
                    <option value="video">Video</option>
                  </select>
                </div>
                <div>
                  <label style={{ fontSize: '0.7rem', fontWeight: 700, color: '#888', textTransform: 'uppercase', letterSpacing: '0.06em', display: 'block', marginBottom: '0.25rem' }}>Niche</label>
                  <input value={draftNiche} onChange={e => setDraftNiche(e.target.value)} placeholder="Tips Keuangan" style={{ width: '100%', padding: '0.45rem 0.75rem', borderRadius: 8, border: '1.5px solid #ce93d8', fontSize: '0.84rem', background: 'white', fontFamily: 'inherit', boxSizing: 'border-box' }} />
                </div>
                <div>
                  <label style={{ fontSize: '0.7rem', fontWeight: 700, color: '#888', textTransform: 'uppercase', letterSpacing: '0.06em', display: 'block', marginBottom: '0.25rem' }}>Hook</label>
                  <textarea value={draftHook} onChange={e => setDraftHook(e.target.value)} rows={3} style={{ width: '100%', padding: '0.45rem 0.75rem', borderRadius: 8, border: '1.5px solid #ce93d8', fontSize: '0.84rem', background: 'white', fontFamily: 'inherit', resize: 'vertical', boxSizing: 'border-box' }} />
                </div>
                <div>
                  <label style={{ fontSize: '0.7rem', fontWeight: 700, color: '#888', textTransform: 'uppercase', letterSpacing: '0.06em', display: 'block', marginBottom: '0.25rem' }}>CTA</label>
                  <input value={draftCta} onChange={e => setDraftCta(e.target.value)} placeholder="Download Casha sekarang!" style={{ width: '100%', padding: '0.45rem 0.75rem', borderRadius: 8, border: '1.5px solid #ce93d8', fontSize: '0.84rem', background: 'white', fontFamily: 'inherit', boxSizing: 'border-box' }} />
                </div>
                <div>
                  <label style={{ fontSize: '0.7rem', fontWeight: 700, color: '#888', textTransform: 'uppercase', letterSpacing: '0.06em', display: 'block', marginBottom: '0.25rem' }}>Waktu Posting</label>
                  <input value={draftPostingTime} onChange={e => setDraftPostingTime(e.target.value)} placeholder="08:00" style={{ width: '100%', padding: '0.45rem 0.75rem', borderRadius: 8, border: '1.5px solid #ce93d8', fontSize: '0.84rem', background: 'white', fontFamily: 'inherit', boxSizing: 'border-box' }} />
                </div>
                <div>
                  <label style={{ fontSize: '0.7rem', fontWeight: 700, color: '#888', textTransform: 'uppercase', letterSpacing: '0.06em', display: 'block', marginBottom: '0.25rem' }}>Hashtags (spasi / baris)</label>
                  <textarea value={draftHashtags} onChange={e => setDraftHashtags(e.target.value)} rows={3} placeholder="#casha #tips #keuangan" style={{ width: '100%', padding: '0.45rem 0.75rem', borderRadius: 8, border: '1.5px solid #ce93d8', fontSize: '0.82rem', background: 'white', fontFamily: 'inherit', resize: 'vertical', boxSizing: 'border-box' }} />
                </div>
                {(draftFormat === 'carousel' || fmt === 'carousel') && (
                  <div>
                    <label style={{ fontSize: '0.7rem', fontWeight: 700, color: '#888', textTransform: 'uppercase', letterSpacing: '0.06em', display: 'block', marginBottom: '0.25rem' }}>Slides (1 baris = 1 slide)</label>
                    <textarea value={draftSlides} onChange={e => setDraftSlides(e.target.value)} rows={5} placeholder={'Slide 1 teks\nSlide 2 teks\nSlide 3 teks'} style={{ width: '100%', padding: '0.45rem 0.75rem', borderRadius: 8, border: '1.5px solid #ce93d8', fontSize: '0.82rem', background: 'white', fontFamily: 'inherit', resize: 'vertical', boxSizing: 'border-box' }} />
                  </div>
                )}
                <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', marginTop: '0.25rem' }}>
                  <button onClick={handleSaveEdits} disabled={editSaving} style={{ background: editSaving ? '#a5d6a7' : '#6A1B9A', color: 'white', border: 'none', borderRadius: 8, padding: '0.5rem 1.25rem', fontWeight: 700, fontSize: '0.82rem', cursor: editSaving ? 'not-allowed' : 'pointer', fontFamily: 'var(--font-sans)' }}>
                    {editSaving ? '⏳ Menyimpan...' : '💾 Simpan Perubahan'}
                  </button>
                  <button onClick={() => { setEditMode(false); setEditSaveMsg(null); }} style={{ background: '#f5f5f5', color: '#555', border: '1px solid #e0e0e0', borderRadius: 8, padding: '0.5rem 0.85rem', fontWeight: 600, fontSize: '0.82rem', cursor: 'pointer' }}>
                    Batal
                  </button>
                  {editSaveMsg && <span style={{ fontSize: '0.8rem', color: editSaveMsg.startsWith('✅') ? '#2E7D32' : '#C62828' }}>{editSaveMsg}</span>}
                </div>
              </div>
            </div>
          )}

          {/* Target Persona */}
          {n.persona && (
            <>
              <SectionTitle icon="👤" title="Target Persona" />
              <div style={{ background: '#fafafa', borderRadius: 10, padding: '0.75rem 1rem', border: '1px solid #f0f0f0' }}>
                {n.persona.segment      && <InfoRow label="Segmen"     value={n.persona.segment} />}
                {n.persona.age_range    && <InfoRow label="Usia"       value={n.persona.age_range} />}
                {n.persona.geo          && <InfoRow label="Lokasi"     value={n.persona.geo} />}
                {n.persona.income_range && <InfoRow label="Income"     value={n.persona.income_range} />}
                {n.persona.pain_point   && <InfoRow label="Pain Point" value={n.persona.pain_point} highlight />}
              </div>
            </>
          )}

          {/* Content */}
          <SectionTitle icon="✍️" title="Content" />

          {/* Format banner */}
          {isCarousel && (
            <div style={{ background: '#fff8f0', border: '1.5px solid #FF6F00', borderRadius: 10, padding: '0.55rem 1rem', marginBottom: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
              <span style={{ fontSize: '1rem' }}>🎠</span>
              <span style={{ fontWeight: 700, fontSize: '0.82rem', color: '#E65100' }}>Carousel Format</span>
              {n.carouselSlides && n.carouselSlides.length > 0 && (
                <span style={{ background: '#FF6F00', color: 'white', borderRadius: 999, padding: '0.1rem 0.55rem', fontSize: '0.72rem', fontWeight: 800 }}>{n.carouselSlides.length} slides</span>
              )}
            </div>
          )}
          {isSingleImg && (
            <div style={{ background: '#f0f4ff', border: '1.5px solid #1565C0', borderRadius: 10, padding: '0.55rem 1rem', marginBottom: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
              <span style={{ fontSize: '1rem' }}>🖼</span>
              <span style={{ fontWeight: 700, fontSize: '0.82rem', color: '#1565C0' }}>Single Image Format</span>
            </div>
          )}

          {n.hook && (
            <div style={{ marginBottom: '1rem' }}>
              <div style={{ fontSize: '0.7rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', color: '#aaa', marginBottom: '0.35rem' }}>
                {isCarousel ? '🎣 Cover Hook (Slide 1)' : '🎣 Hook'}
              </div>
              <div style={{ background: '#fffbf0', borderLeft: '3px solid #FFA726', padding: '0.7rem 0.9rem', borderRadius: '0 8px 8px 0', fontSize: '0.88rem', lineHeight: 1.6, color: '#333', fontStyle: 'italic' }}>{n.hook}</div>
            </div>
          )}
          {n.hookVisual && (
            <div style={{ marginBottom: '1rem' }}>
              <div style={{ fontSize: '0.7rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', color: '#aaa', marginBottom: '0.35rem' }}>👁 Hook Visual (0–3 detik)</div>
              <div style={{ background: '#f8f9fa', borderLeft: '3px solid #90A4AE', padding: '0.7rem 0.9rem', borderRadius: '0 8px 8px 0', fontSize: '0.84rem', lineHeight: 1.6, color: '#555' }}>{n.hookVisual}</div>
            </div>
          )}

          {/* Script for Reels / Video only */}
          {n.script && n.script.length > 0 && (isReelsVid || (!isCarousel && !isSingleImg)) && (
            <>
              <SectionTitle icon="🎬" title={`Script Reels (${n.script.length} baris)`} />
              <ScriptTimeline lines={n.script} />
            </>
          )}
          {/* TikTok Inbox Banner */}
          {isInboxUploaded && (
            <div style={{ background: '#fff3e0', border: '1.5px solid #FFB300', borderRadius: 12, padding: '0.85rem 1rem', marginBottom: '1.25rem' }}>
              <div style={{ fontWeight: 700, fontSize: '0.82rem', color: '#E65100', marginBottom: '0.4rem' }}>🎵 Video ada di TikTok Inbox</div>
              <div style={{ fontSize: '0.78rem', color: '#6D4C41', lineHeight: 1.6, marginBottom: '0.65rem' }}>
                TikTok tidak otomatis mengisi caption. Sebelum tap <strong>Post</strong> di inbox, copy caption + hashtag di bawah dan paste ke kolom deskripsi.
              </div>
              <button
                onClick={handleCopyTikTokCaption}
                style={{ background: captionCopied ? '#2E7D32' : '#E65100', color: 'white', border: 'none', borderRadius: 8, padding: '0.5rem 1rem', fontWeight: 700, fontSize: '0.82rem', cursor: 'pointer', fontFamily: 'var(--font-sans)', transition: 'background 0.2s' }}
              >
                {captionCopied ? '✅ Tersalin!' : '📋 Copy Caption + Hashtag'}
              </button>
            </div>
          )}

          {n.caption && (
            <div style={{ marginBottom: '1rem' }}>
              <div style={{ fontSize: '0.7rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', color: '#aaa', marginBottom: '0.35rem' }}>
                {isCarousel ? '📝 Caption Carousel' : isSingleImg ? '📝 Caption' : '📝 Caption Reels'}
              </div>
              {editCaption ? (
                <div>
                  <textarea
                    value={captionDraft}
                    onChange={e => setCaptionDraft(e.target.value)}
                    rows={10}
                    style={{ width: '100%', background: '#fafffe', border: '1.5px solid #4CAF50', borderRadius: 10, padding: '0.85rem 1rem', fontSize: '0.84rem', lineHeight: 1.7, color: '#333', resize: 'vertical', fontFamily: 'inherit', outline: 'none', boxSizing: 'border-box' }}
                  />
                  <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem', alignItems: 'center' }}>
                    <button onClick={handleSaveCaption} disabled={savingCaption} style={{ background: savingCaption ? '#a5d6a7' : '#2E7D32', color: 'white', border: 'none', borderRadius: 8, padding: '0.5rem 1rem', fontWeight: 700, fontSize: '0.82rem', cursor: savingCaption ? 'not-allowed' : 'pointer', fontFamily: 'var(--font-sans)' }}>
                      {savingCaption ? '⏳ Menyimpan...' : '💾 Simpan'}
                    </button>
                    <button onClick={() => { setEditCaption(false); setCaptionDraft(n.caption); setCaptionSaveMsg(null); }} style={{ background: '#f5f5f5', color: '#555', border: '1px solid #e0e0e0', borderRadius: 8, padding: '0.5rem 0.85rem', fontWeight: 600, fontSize: '0.82rem', cursor: 'pointer' }}>
                      Batal
                    </button>
                    {captionSaveMsg && <span style={{ fontSize: '0.8rem', color: captionSaveMsg.startsWith('✅') ? '#2E7D32' : '#C62828' }}>{captionSaveMsg}</span>}
                  </div>
                </div>
              ) : (
                <div style={{ position: 'relative' }}>
                  <div style={{ background: '#fafafa', border: '1px solid #e8eaed', padding: '0.85rem 1rem', borderRadius: 10, fontSize: '0.84rem', lineHeight: 1.7, color: '#333', whiteSpace: 'pre-wrap', maxHeight: 200, overflowY: 'auto' }}>{captionDraft}</div>
                  {item.status !== 'posted' && item._filepath && (
                    <button onClick={() => { setCaptionDraft(captionDraft); setEditCaption(true); setCaptionSaveMsg(null); }} style={{ position: 'absolute', top: 8, right: 8, background: 'white', border: '1px solid #e0e0e0', borderRadius: 6, padding: '0.2rem 0.55rem', fontSize: '0.74rem', fontWeight: 600, color: '#555', cursor: 'pointer', fontFamily: 'var(--font-sans)' }}>
                      ✏️ Edit
                    </button>
                  )}
                  {captionSaveMsg && <div style={{ marginTop: '0.35rem', fontSize: '0.8rem', color: '#2E7D32' }}>{captionSaveMsg}</div>}
                </div>
              )}
            </div>
          )}
          {(n.ctaPrimary || n.ctaSecondary) && (
            <div style={{ marginBottom: '1rem' }}>
              <div style={{ fontSize: '0.7rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', color: '#aaa', marginBottom: '0.4rem' }}>📣 CTA</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                {n.ctaPrimary && (
                  <div style={{ background: 'linear-gradient(135deg, #2E7D32, #388E3C)', color: 'white', borderRadius: 10, padding: '0.65rem 1rem', fontSize: '0.85rem', fontWeight: 700, letterSpacing: '-0.01em', boxShadow: '0 2px 8px rgba(46,125,50,0.2)' }}>
                    🚀 {n.ctaPrimary}
                  </div>
                )}
                {n.ctaSecondary && <div style={{ background: '#e8f5e9', color: '#2E7D32', borderRadius: 8, padding: '0.5rem 0.85rem', fontSize: '0.83rem', fontWeight: 600, border: '1px solid #c8e6c9' }}>🔖 {n.ctaSecondary}</div>}
              </div>
            </div>
          )}
          {n.hashtags && (
            <div style={{ marginBottom: '1rem' }}>
              <div style={{ fontSize: '0.7rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', color: '#aaa', marginBottom: '0.4rem' }}>🏷 Hashtags</div>
              <HashtagPills hashtags={n.hashtags} />
            </div>
          )}
          {n.bestPostTime && (
            <div style={{ marginBottom: '1rem' }}>
              <div style={{ fontSize: '0.7rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', color: '#aaa', marginBottom: '0.3rem' }}>📅 Waktu Posting</div>
              <div style={{ fontSize: '0.9rem', color: '#333' }}><BestTime bpt={n.bestPostTime} /></div>
            </div>
          )}

          {/* Score - Hiden by User Request
          {n.score && (
            ...
          )}
          */}

          {/* Video Production */}
          {n.videoProd && (
            <>
              <SectionTitle icon="🎬" title="Video Production" />
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', marginBottom: '0.85rem' }}>
                {n.videoProd.duration_seconds && <MetaChip label="Durasi" value={`${n.videoProd.duration_seconds}s`} />}
                {n.videoProd.fps              && <MetaChip label="FPS"    value={`${n.videoProd.fps}`} />}
                {n.videoProd.aspect_ratio     && <MetaChip label="Rasio"  value={n.videoProd.aspect_ratio} />}
                {n.videoProd.dimensions       && <MetaChip label="Size"   value={n.videoProd.dimensions} />}
              </div>
              {n.videoProd.audio && (
                <div style={{ background: '#fafafa', borderRadius: 10, padding: '0.75rem 1rem', marginBottom: '0.85rem', fontSize: '0.82rem', border: '1px solid #f0f0f0' }}>
                  🎵 BGM: <strong>{n.videoProd.audio.bgm_mood}</strong>
                  {n.videoProd.audio.bgm_note && <span style={{ color: '#777' }}> — {n.videoProd.audio.bgm_note}</span>}
                  {n.videoProd.audio.vo_tone  && <div style={{ color: '#555', marginTop: '0.35rem' }}>🎙 VO Tone: {n.videoProd.audio.vo_tone}</div>}
                  {!!n.videoProd.audio.sfx?.length && <div style={{ color: '#555', marginTop: '0.25rem' }}>🔊 SFX: {n.videoProd.audio.sfx.join(', ')}</div>}
                </div>
              )}
              {!!scenes.length && (
                <div>
                  <div style={{ fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', color: '#aaa', marginBottom: '0.65rem' }}>Scene Breakdown</div>
                  <SceneTimeline scenes={scenes} />
                </div>
              )}
              {n.videoProd.post_production && (
                <div style={{ marginTop: '0.85rem', background: '#fafafa', borderRadius: 10, padding: '0.75rem 1rem', fontSize: '0.82rem', border: '1px solid #f0f0f0' }}>
                  ✂️ <strong>Transisi:</strong> {n.videoProd.post_production.transition_style}
                  {n.videoProd.post_production.color_grading && <div style={{ marginTop: '0.25rem', color: '#555' }}>🎨 Color: {n.videoProd.post_production.color_grading}</div>}
                </div>
              )}
              {n.videoProd.export_specs && (
                <div style={{ marginTop: '0.6rem', background: '#fafafa', borderRadius: 10, padding: '0.6rem 0.9rem', fontSize: '0.8rem', color: '#555', border: '1px solid #f0f0f0' }}>
                  💾 {n.videoProd.export_specs.format} · {n.videoProd.export_specs.codec} · {n.videoProd.export_specs.resolution} · {n.videoProd.export_specs.fps}fps · {n.videoProd.export_specs.bitrate}
                  {n.videoProd.export_specs.file_size_max && ` · max ${n.videoProd.export_specs.file_size_max}`}
                </div>
              )}
            </>
          )}

          {/* Carousel Slides — only for carousel format */}
          {n.carouselSlides && n.carouselSlides.length > 0 && isCarousel && (
            <>
              <SectionTitle icon="🎠" title={`Carousel Slides (${n.carouselSlides.length})`} />
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginBottom: '1rem' }}>
                {n.carouselSlides.map((slide: string, i: number) => (
                  <div key={i} style={{ background: '#fafafa', padding: '0.85rem 1rem', borderRadius: 10, fontSize: '0.85rem', color: '#333', border: '1px solid #f0f0f0', lineHeight: 1.5 }}>
                    <span style={{ fontWeight: 800, marginRight: '0.5rem', color: '#2E7D32', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Slide {i + 1}</span>
                    <span style={{ fontWeight: 500 }}>
                      {typeof slide === 'string'
                        ? slide.replace(/^slide \d+:\s*/i, '')
                        : (slide == null ? '–' : JSON.stringify(slide))}
                    </span>
                  </div>
                ))}
              </div>
            </>
          )}

          {/* Visual Brief */}
          {n.visualBrief && (
            <>
              <SectionTitle icon="🎨" title="Visual Brief" />
              <div style={{ background: '#fafafa', borderRadius: 10, padding: '0.75rem 1rem', border: '1px solid #f0f0f0', marginBottom: '0.85rem' }}>
                {n.visualBrief.image_dimensions && <InfoRow label="Dimensi" value={n.visualBrief.image_dimensions} />}
                {n.visualBrief.layout_guidelines && <InfoRow label="Layout" value={n.visualBrief.layout_guidelines} />}
              </div>

              {n.visualBrief.brand_colors && (
                <div style={{ marginBottom: '0.85rem' }}>
                  <div style={{ fontSize: '0.7rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', color: '#aaa', marginBottom: '0.5rem' }}>Brand Colors</div>
                  {Object.entries(n.visualBrief.brand_colors as Record<string, string>).map(([k, v]) => (
                    <div key={k} style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.35rem' }}>
                      <div style={{ width: 22, height: 22, borderRadius: 5, background: v, border: '1px solid rgba(0,0,0,0.08)', flexShrink: 0 }} />
                      <span style={{ fontSize: '0.78rem', color: '#555', textTransform: 'capitalize' }}>{k.replace(/_/g, ' ')}</span>
                      <span style={{ fontSize: '0.72rem', color: '#aaa', fontFamily: 'monospace' }}>{v}</span>
                    </div>
                  ))}
                </div>
              )}
              {(n.visualBrief.fonts || n.visualBrief.typography) && (
                <div style={{ marginBottom: '0.85rem' }}>
                  <div style={{ fontSize: '0.7rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', color: '#aaa', marginBottom: '0.4rem' }}>Typography</div>
                  {Object.entries((n.visualBrief.fonts || n.visualBrief.typography) as Record<string, string>).map(([k, v]) => (
                    <div key={k} style={{ fontSize: '0.8rem', color: '#444', marginBottom: '0.25rem' }}>
                      <span style={{ color: '#bbb', textTransform: 'capitalize' }}>{k.replace(/_/g, ' ')}: </span>{String(v)}
                    </div>
                  ))}
                </div>
              )}
              {n.visualBrief.visual_elements && (
                typeof n.visualBrief.visual_elements === 'string' ? (
                  <div style={{ background: '#fafafa', borderRadius: 10, padding: '0.75rem 1rem', fontSize: '0.82rem', border: '1px solid #f0f0f0' }}>
                    {n.visualBrief.visual_elements}
                  </div>
                ) : (
                  <div style={{ background: '#fafafa', borderRadius: 10, padding: '0.75rem 1rem', fontSize: '0.82rem', border: '1px solid #f0f0f0' }}>
                    {n.visualBrief.visual_elements.use   && <div style={{ marginBottom: '0.3rem' }}>✅ {n.visualBrief.visual_elements.use}</div>}
                    {n.visualBrief.visual_elements.avoid && <div style={{ color: '#C62828' }}>🚫 {n.visualBrief.visual_elements.avoid}</div>}
                  </div>
                )
              )}
            </>
          )}

          {/* References */}
          {!!n.refs?.length && (
            <>
              <SectionTitle icon="🔗" title="Reference Content" />
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                {n.refs.map((r, i) => (
                  <a key={i} href={r} target="_blank" rel="noopener noreferrer"
                    style={{ fontSize: '0.81rem', color: '#1565C0', wordBreak: 'break-all', textDecoration: 'none' }}
                    onMouseEnter={e => (e.currentTarget.style.textDecoration = 'underline')}
                    onMouseLeave={e => (e.currentTarget.style.textDecoration = 'none')}
                  >🔗 {r}</a>
                ))}
              </div>
            </>
          )}

          {/* Strategy Ref */}
          {n.strategyRef && (
            <>
              <SectionTitle icon="🧭" title="Strategy Context" />
              <div style={{ background: '#f8fff9', border: '1px solid #c8e6c9', borderRadius: 12, padding: '0.85rem 1rem' }}>
                {n.strategyRef.main_objective && (
                  <div style={{ fontSize: '0.83rem', color: '#1B5E20', fontWeight: 600, marginBottom: '0.5rem', lineHeight: 1.4 }}>
                    🎯 {n.strategyRef.main_objective}
                  </div>
                )}
                {!!n.strategyRef.key_themes?.length && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.3rem', marginBottom: '0.5rem' }}>
                    {n.strategyRef.key_themes.map((t, i) => (
                      <span key={i} style={{ background: '#e8f5e9', color: '#2E7D32', border: '1px solid #a5d6a7', borderRadius: 999, padding: '0.15rem 0.6rem', fontSize: '0.72rem', fontWeight: 600 }}>{t}</span>
                    ))}
                  </div>
                )}
                <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                  {n.strategyRef.period    && <MetaChip label="Period"  value={n.strategyRef.period} />}
                  {n.strategyRef.generated_at && <MetaChip label="Dibuat" value={n.strategyRef.generated_at} />}
                </div>
              </div>
            </>
          )}

          {/* Brand Safety & Approval - Hiden by User Request */}
        </div>
      </div>
    </>
  );
}

// ─── Content Card ─────────────────────────────────────────────────────────────
function ContentCard({ item, onSelect }: { item: CMOContent; onSelect: () => void }) {
  const n     = norm(item);
  const avg   = avgScore(n.score);
  const platC = PLAT_COLOR[item.platform?.toLowerCase()] || '#555';
  const ss    = STATUS_STYLE[item.status] || { bg: '#f5f5f5', color: '#555', border: '#ddd' };
  const fmtC  = FMT_COLOR[item.format?.toLowerCase() || ''] || '#555';
  return (
    <div onClick={onSelect} style={{ background: 'white', borderRadius: 14, cursor: 'pointer', boxShadow: '0 1px 4px rgba(0,0,0,0.07)', border: '1px solid #f0f2f5', transition: 'transform 0.15s, box-shadow 0.15s', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}
      onMouseEnter={e => { const el = e.currentTarget as HTMLDivElement; el.style.transform = 'translateY(-2px)'; el.style.boxShadow = '0 6px 24px rgba(0,0,0,0.11)'; el.style.borderColor = '#e0e0e0'; }}
      onMouseLeave={e => { const el = e.currentTarget as HTMLDivElement; el.style.transform = 'translateY(0)';    el.style.boxShadow = '0 1px 4px rgba(0,0,0,0.07)'; el.style.borderColor = '#f0f2f5'; }}
    >
      <div style={{ height: 4, background: `linear-gradient(90deg, ${platC}, ${platC}88)` }} />
      <div style={{ padding: '1.1rem 1.25rem', flex: 1, display: 'flex', flexDirection: 'column' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.65rem' }}>
          <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
            <Badge label={`${PLAT_ICON[item.platform?.toLowerCase()] || '📱'} ${item.platform}`} color={platC} bg={platC + '18'} border={platC + '30'} />
            {item.format && <Badge label={item.format} color={fmtC} bg={fmtC + '18'} />}
          </div>
          <Badge label={item.status} color={ss.color} bg={ss.bg} border={ss.border} />
        </div>
        {item.pillar && <div style={{ fontSize: '0.68rem', color: '#aaa', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '0.3rem' }}>{item.pillar}</div>}
        {item.topic  && <div style={{ fontWeight: 700, fontSize: '0.9rem', color: '#1a1a2e', marginBottom: '0.5rem', lineHeight: 1.4, fontFamily: 'var(--font-sans)' }}>{item.topic.length > 70 ? item.topic.slice(0, 70) + '…' : item.topic}</div>}
        {n.hook      && <div style={{ fontSize: '0.81rem', color: '#666', lineHeight: 1.55, marginBottom: '0.75rem', flex: 1, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{n.hook}</div>}
        <div style={{ borderTop: '1px solid #f5f5f5', paddingTop: '0.7rem', marginTop: 'auto' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.45rem' }}>
            {avg > 0 ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <div style={{ background: '#f0f0f0', borderRadius: 999, height: 5, width: 72, overflow: 'hidden' }}>
                  <div style={{ background: scoreColor(avg), height: 5, width: `${avg}%`, borderRadius: 999 }} />
                </div>
                <span style={{ fontSize: '0.72rem', fontWeight: 700, color: scoreColor(avg), fontFamily: 'var(--font-sans)' }}>{avg}%</span>
              </div>
            ) : <span />}
            <span style={{ fontSize: '0.72rem', color: '#999' }}><BestTime bpt={n.bestPostTime} /></span>
          </div>
          {n.persona?.segment && (
            <div style={{ fontSize: '0.73rem', color: '#888', background: '#fafafa', padding: '0.3rem 0.55rem', borderRadius: 6, marginBottom: '0.4rem', border: '1px solid #f0f0f0' }}>👤 {n.persona.segment}</div>
          )}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontFamily: 'monospace', fontSize: '0.68rem', color: '#ccc', letterSpacing: '0.06em' }}>{item.id}</span>
            <span style={{ fontSize: '0.68rem', color: '#ccc' }}>{fmtDate(item.created_at)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Confirm Post Modal ──────────────────────────────────────────────────────
function ConfirmPostModal({ item, onConfirm, onCancel, posting }: {
  item: CMOContent; onConfirm: () => void; onCancel: () => void; posting: boolean;
}) {
  const n = norm(item);
  const platColor = PLAT_COLOR[item.platform?.toLowerCase()] || '#555';
  const allTags = !n.hashtags ? [] : Array.isArray(n.hashtags)
    ? n.hashtags
    : Object.values(n.hashtags as HashtagGroups).flat();
  const [assetFiles, setAssetFiles] = useState<Array<{ name: string; url: string; type: 'image' | 'video' }>>([]);
  const [assetLoading, setAssetLoading] = useState(true);
  const [assetError, setAssetError] = useState<string | null>(null);
  const [activeAssetIndex, setActiveAssetIndex] = useState(0);

  useEffect(() => {
    let mounted = true;
    const run = async () => {
      setAssetLoading(true);
      setAssetError(null);
      try {
        const res = await fetch(`/api/cmo/assets?platform=${encodeURIComponent(item.platform)}&id=${encodeURIComponent(item.id)}`);
        const data = await res.json();
        if (!mounted) return;
        if (!res.ok || data.error) {
          setAssetError(data.error || 'Gagal memuat asset');
          setAssetFiles([]);
        } else {
          setAssetFiles(data.files || []);
          setActiveAssetIndex(0);
        }
      } catch {
        if (!mounted) return;
        setAssetError('Gagal memuat asset');
        setAssetFiles([]);
      }
      if (mounted) setAssetLoading(false);
    };
    run();
    return () => { mounted = false; };
  }, [item.id, item.platform]);

  const activeAsset = assetFiles[activeAssetIndex];
  return (
    <>
      <div onClick={onCancel} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.55)', zIndex: 300, animation: 'fadeIn 0.2s ease', backdropFilter: 'blur(4px)' }} />
      <div style={{ position: 'fixed', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', background: 'white', borderRadius: 18, width: 520, maxHeight: '85vh', overflowY: 'auto', zIndex: 301, boxShadow: '0 30px 100px rgba(0,0,0,0.3)', animation: 'scaleIn 0.22s cubic-bezier(0.4,0,0.2,1)' }}>
        {/* Header */}
        <div style={{ padding: '1.5rem 1.5rem 1rem', borderBottom: '1px solid #f0f0f0', position: 'sticky', top: 0, background: 'white', zIndex: 2, borderRadius: '18px 18px 0 0' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <div style={{ fontSize: '0.7rem', color: '#aaa', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '0.2rem' }}>Preview sebelum upload</div>
              <h2 style={{ fontFamily: 'var(--font-sans)', fontSize: '1.1rem', color: '#1a1a2e', margin: 0 }}>
                {item.status === 'failed' ? '🔄 Konfirmasi Retry' : '🚀 Posting'} ke{' '}
                <span style={{ color: platColor }}>{PLAT_ICON[item.platform?.toLowerCase()] || '📱'} {item.platform}</span>
              </h2>
            </div>
            <button onClick={onCancel} style={{ background: '#f5f5f5', border: 'none', cursor: 'pointer', width: 32, height: 32, borderRadius: 8, fontSize: '1rem', color: '#888' }}>✕</button>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', marginTop: '0.85rem' }}>
            <span style={{ background: platColor + '18', color: platColor, border: `1px solid ${platColor}40`, padding: '0.2rem 0.65rem', borderRadius: 999, fontSize: '0.75rem', fontWeight: 700 }}>
              {PLAT_ICON[item.platform?.toLowerCase()] || '📱'} {item.platform}
            </span>
            {item.format && (() => { const fc = FMT_COLOR[item.format.toLowerCase()] || '#6A1B9A'; return <span style={{ background: fc + '22', color: fc, border: `1px solid ${fc}55`, padding: '0.2rem 0.65rem', borderRadius: 999, fontSize: '0.75rem', fontWeight: 700 }}>{item.format}</span>; })()}
            <span style={{ background: '#fff8e1', color: '#E65100', padding: '0.2rem 0.65rem', borderRadius: 999, fontSize: '0.75rem', fontWeight: 700 }}>ID: {item.id}</span>
          </div>
        </div>

        {/* Content preview */}
        <div style={{ padding: '1.25rem 1.5rem' }}>
          {/* Asset preview */}
          <div style={{ marginBottom: '1.1rem' }}>
            <div style={{ fontSize: '0.68rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', color: '#aaa', marginBottom: '0.35rem' }}>🖼 Asset Preview</div>
            {assetLoading ? (
              <div style={{ background: '#fafafa', border: '1.5px solid #e8eaed', borderRadius: 10, padding: '1rem', fontSize: '0.83rem', color: '#888' }}>⏳ Memuat asset...</div>
            ) : assetError ? (
              <div style={{ background: '#ffebee', border: '1px solid #ef9a9a', borderRadius: 10, padding: '0.85rem 1rem', fontSize: '0.82rem', color: '#c62828' }}>❌ {assetError}</div>
            ) : assetFiles.length === 0 ? (
              <div style={{ background: '#fff8e1', border: '1px solid #ffe082', borderRadius: 10, padding: '0.85rem 1rem', fontSize: '0.82rem', color: '#5d4037' }}>
                ⚠️ Asset belum ditemukan di folder data/assets/{item.platform}/{item.id}/
              </div>
            ) : (
              <div style={{ background: '#fafafa', border: '1.5px solid #e8eaed', borderRadius: 10, padding: '0.85rem' }}>
                <div style={{ borderRadius: 8, overflow: 'hidden', border: '1px solid #e0e0e0', background: 'white', marginBottom: '0.6rem' }}>
                  {activeAsset?.type === 'video' ? (
                    <video src={activeAsset.url} controls style={{ width: '100%', maxHeight: 300, display: 'block', background: '#000' }} />
                  ) : (
                    <img src={activeAsset?.url} alt={activeAsset?.name || 'asset-preview'} style={{ width: '100%', maxHeight: 300, objectFit: 'contain', display: 'block' }} />
                  )}
                </div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.45rem' }}>
                  <span style={{ fontSize: '0.75rem', color: '#666' }}>{activeAsset?.name}</span>
                  <span style={{ fontSize: '0.72rem', color: '#999' }}>{activeAssetIndex + 1}/{assetFiles.length}</span>
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
                  {assetFiles.map((f, idx) => (
                    <button
                      key={f.name}
                      onClick={() => setActiveAssetIndex(idx)}
                      style={{
                        background: idx === activeAssetIndex ? '#e8f5e9' : 'white',
                        color: idx === activeAssetIndex ? '#2e7d32' : '#555',
                        border: `1px solid ${idx === activeAssetIndex ? '#a5d6a7' : '#e0e0e0'}`,
                        borderRadius: 999,
                        padding: '0.2rem 0.55rem',
                        fontSize: '0.72rem',
                        cursor: 'pointer',
                        fontFamily: 'var(--font-sans)',
                        fontWeight: idx === activeAssetIndex ? 700 : 500,
                      }}
                    >
                      {idx + 1}. {f.type === 'video' ? '🎬' : '🖼'} {f.name}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Hook */}
          {n.hook && (
            <div style={{ marginBottom: '1.1rem' }}>
              <div style={{ fontSize: '0.68rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', color: '#aaa', marginBottom: '0.35rem' }}>🎣 Hook</div>
              <div style={{ background: '#fffbf0', borderLeft: '3px solid #FFA726', padding: '0.75rem 1rem', borderRadius: '0 8px 8px 0', fontSize: '0.9rem', lineHeight: 1.65, color: '#333', fontStyle: 'italic', fontWeight: 500 }}>{n.hook}</div>
            </div>
          )}
          {/* Caption */}
          {n.caption && (
            <div style={{ marginBottom: '1.1rem' }}>
              <div style={{ fontSize: '0.68rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', color: '#aaa', marginBottom: '0.35rem' }}>📝 Caption yang akan diposting</div>
              <div style={{ background: '#fafafa', border: '1.5px solid #e8eaed', padding: '0.9rem 1rem', borderRadius: 10, fontSize: '0.85rem', lineHeight: 1.75, color: '#333', whiteSpace: 'pre-wrap', maxHeight: 180, overflowY: 'auto' }}>{n.caption}</div>
            </div>
          )}
          {/* CTA */}
          {n.ctaPrimary && (
            <div style={{ marginBottom: '1.1rem' }}>
              <div style={{ fontSize: '0.68rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', color: '#aaa', marginBottom: '0.35rem' }}>📣 CTA</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                <div style={{ background: '#2E7D32', color: 'white', borderRadius: 8, padding: '0.5rem 0.85rem', fontSize: '0.84rem', fontWeight: 600 }}>🚀 {n.ctaPrimary}</div>
                {n.ctaSecondary && <div style={{ background: '#e8f5e9', color: '#2E7D32', borderRadius: 8, padding: '0.5rem 0.85rem', fontSize: '0.84rem', fontWeight: 600, border: '1px solid #c8e6c9' }}>🔖 {n.ctaSecondary}</div>}
              </div>
            </div>
          )}
          {/* Hashtags */}
          {allTags.length > 0 && (
            <div style={{ marginBottom: '1.1rem' }}>
              <div style={{ fontSize: '0.68rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', color: '#aaa', marginBottom: '0.35rem' }}>🏷 Hashtags ({allTags.length})</div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.3rem' }}>
                {allTags.slice(0, 20).map((t, i) => <span key={i} style={{ background: '#e8f5e9', color: '#2E7D32', padding: '0.2rem 0.6rem', borderRadius: 999, fontSize: '0.74rem', fontWeight: 500 }}>{t}</span>)}
              </div>
            </div>
          )}
          {/* Best time */}
          {n.bestPostTime && (
            <div style={{ background: '#f0f7ff', borderRadius: 10, padding: '0.75rem 1rem', marginBottom: '1.1rem', fontSize: '0.85rem', color: '#333', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <BestTime bpt={n.bestPostTime} />
            </div>
          )}
          {/* Score summary */}
          {n.score && (() => {
            const avg = avgScore(n.score);
            return avg > 0 ? (
              <div style={{ background: '#f9fafb', borderRadius: 10, padding: '0.75rem 1rem', marginBottom: '1.1rem', border: '1px solid #f0f0f0', display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
                <div style={{ background: '#f0f0f0', borderRadius: 999, height: 8, flex: 1, overflow: 'hidden' }}>
                  <div style={{ background: scoreColor(avg), height: 8, width: `${avg}%`, borderRadius: 999 }} />
                </div>
                <span style={{ fontWeight: 800, color: scoreColor(avg), fontFamily: 'var(--font-sans)', fontSize: '0.9rem', whiteSpace: 'nowrap' }}>Avg Score {avg}%</span>
              </div>
            ) : null;
          })()}

          {/* Warning */}
          <div style={{ background: '#fff8e1', border: '1px solid #FFE082', borderRadius: 10, padding: '0.75rem 1rem', marginBottom: '1.25rem', fontSize: '0.82rem', color: '#5D4037' }}>
            ⚠️ Pastikan gambar/video sudah tersedia di <strong>data/assets/{item.platform}/{item.id}/</strong> sebelum posting.
          </div>

          {/* Action buttons */}
          <div style={{ display: 'flex', gap: '0.75rem' }}>
            <button onClick={onCancel} disabled={posting} style={{ flex: 1, background: 'white', color: '#555', border: '1.5px solid #e0e0e0', borderRadius: 10, padding: '0.85rem', fontWeight: 700, fontSize: '0.9rem', cursor: 'pointer', fontFamily: 'var(--font-sans)' }}>Batal</button>
            <button onClick={onConfirm} disabled={posting} style={{ flex: 2, background: posting ? '#a5d6a7' : item.status === 'failed' ? 'linear-gradient(135deg, #1565C0, #1976D2)' : 'linear-gradient(135deg, #2E7D32, #4CAF50)', color: 'white', border: 'none', borderRadius: 10, padding: '0.85rem', fontWeight: 700, fontSize: '0.9rem', cursor: posting ? 'not-allowed' : 'pointer', fontFamily: 'var(--font-sans)', boxShadow: posting ? 'none' : '0 4px 14px rgba(46,125,50,0.35)' }}>
              {posting ? '⏳ Sedang posting...' : item.status === 'failed' ? `🔄 Retry ke ${PLAT_ICON[item.platform?.toLowerCase()] || ''} ${item.platform}` : `🚀 Post ke ${PLAT_ICON[item.platform?.toLowerCase()] || ''} ${item.platform}`}
            </button>
          </div>
        </div>
      </div>
    </>
  );
}

// ─── Analytics Page ───────────────────────────────────────────────────────────
interface LiveIG {
  _source: string; _period: string; fetched_at: string;
  name?: string; username: string; biography?: string; website?: string; profile_picture_url?: string;
  followers: number; follows_count?: number; media_count?: number; followers_gained: number;
  posts_count: number; total_reach: number; impressions: number;
  profile_visits: number; link_clicks: number;
  likes: number; comments: number; saves: number; shares: number;
  engagement_rate: number;
  _warning?: string;
}
function AnalyticsPage() {
  const [data,    setData]    = useState<LiveIG | null>(null);
  const [loading, setLoading] = useState(false);
  const [error,   setError]   = useState('');
  const [period,  setPeriod]  = useState('weekly');

  const fetchAnalytics = useCallback(async (p = period) => {
    setLoading(true); setError('');
    try {
      const res = await fetch(`/api/cmo/analytics?period=${p}`);
      const d   = await res.json();
      if (d.error) setError(d.error);
      else setData(d);
    } catch (e: any) { setError(e.message); }
    setLoading(false);
  }, [period]);

  useEffect(() => { fetchAnalytics(); }, [fetchAnalytics]);

  const handlePeriod = (p: string) => { setPeriod(p); fetchAnalytics(p); };

  const M = (v: number, unit = '') => (
    <span style={{ fontWeight: 800, fontSize: '1.6rem', color: '#1a1a2e', fontFamily: 'var(--font-sans)', lineHeight: 1 }}>
      {v?.toLocaleString('id-ID')}{unit}
    </span>
  );

  const MetricRow = ({ label, value, unit = '', color = '#1a1a2e', icon = '' }: { label: string; value: number; unit?: string; color?: string; icon?: string }) => (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.65rem 0', borderBottom: '1px solid #f5f5f5' }}>
      <span style={{ fontSize: '0.83rem', color: '#555' }}>{icon} {label}</span>
      <span style={{ fontWeight: 700, fontFamily: 'var(--font-sans)', color }}>{value?.toLocaleString('id-ID')}{unit}</span>
    </div>
  );

  return (
    <div>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
        <div>
          <h2 style={{ fontFamily: 'var(--font-sans)', fontSize: '1.25rem', color: '#1a1a2e', marginBottom: '0.2rem' }}>📊 Analytics Real-time</h2>
          {data?.fetched_at && (
            <div style={{ fontSize: '0.75rem', color: '#aaa', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <span style={{ background: '#e8f5e9', color: '#2E7D32', padding: '0.1rem 0.45rem', borderRadius: 4, fontSize: '0.68rem', fontWeight: 700 }}>LIVE</span>
              {fmtDate(data.fetched_at)}
            </div>
          )}
        </div>
        <div style={{ display: 'flex', gap: '0.65rem', alignItems: 'center' }}>
          <select value={period} onChange={e => handlePeriod(e.target.value)} style={{ width: 'auto' }}>
            <option value="daily">📅 Hari ini</option>
            <option value="weekly">📅 7 hari</option>
            <option value="monthly">📅 28 hari</option>
          </select>
          <button onClick={() => fetchAnalytics()} disabled={loading} style={{ background: '#1565C0', color: 'white', border: 'none', borderRadius: 8, padding: '0.5rem 1.25rem', fontWeight: 700, fontSize: '0.85rem', cursor: loading ? 'not-allowed' : 'pointer', fontFamily: 'var(--font-sans)', opacity: loading ? 0.65 : 1 }}>
            {loading ? '⏳ Loading...' : '↺ Refresh Data'}
          </button>
        </div>
      </div>

      {/* Error */}
      {error && (
        <div style={{ background: '#ffebee', border: '1px solid #EF9A9A', borderRadius: 12, padding: '1.25rem 1.5rem', color: '#C62828', fontSize: '0.85rem', marginBottom: '1.5rem' }}>
          ❌ <strong>Error:</strong> {error}
          {error.includes('.env') && <div style={{ marginTop: '0.5rem', color: '#555' }}>Pastikan <code>META_ACCESS_TOKEN</code> dan <code>INSTAGRAM_BUSINESS_ACCOUNT_ID</code> sudah diisi di <strong>.env</strong>.</div>}
        </div>
      )}

      {loading && !data && <div style={{ textAlign: 'center', padding: '5rem', color: '#bbb' }}>⏳ Mengambil data dari Meta Graph API...</div>}

      {data && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>

          {/* ── Account profile ── */}
          <div style={{ background: 'white', borderRadius: 14, padding: '1.25rem 1.5rem', boxShadow: '0 1px 3px rgba(0,0,0,0.06)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '1rem', flexWrap: 'wrap' }}>
              <div style={{ display: 'flex', gap: '0.85rem', alignItems: 'center' }}>
                {data.profile_picture_url ? (
                  <img src={data.profile_picture_url} alt="IG Profile" style={{ width: 56, height: 56, borderRadius: '50%', objectFit: 'cover', border: '2px solid #f0f0f0' }} />
                ) : (
                  <div style={{ width: 56, height: 56, borderRadius: '50%', background: '#f3f3f3', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#999', fontSize: '1.1rem' }}>📸</div>
                )}
                <div>
                  <div style={{ fontWeight: 800, fontSize: '1rem', color: '#1a1a2e', fontFamily: 'var(--font-sans)' }}>{data.name || 'Instagram Account'}</div>
                  <div style={{ fontSize: '0.82rem', color: '#666' }}>@{data.username || '-'}</div>
                  {!!data.website && (
                    <a href={data.website} target="_blank" rel="noreferrer" style={{ fontSize: '0.76rem', color: '#1565C0', textDecoration: 'none' }}>
                      🔗 {data.website}
                    </a>
                  )}
                </div>
              </div>
              <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
                <span style={{ background: '#fce4ec', color: '#E1306C', padding: '0.25rem 0.7rem', borderRadius: 999, fontSize: '0.74rem', fontWeight: 700 }}>Followers: {data.followers.toLocaleString('id-ID')}</span>
                <span style={{ background: '#e3f2fd', color: '#1565C0', padding: '0.25rem 0.7rem', borderRadius: 999, fontSize: '0.74rem', fontWeight: 700 }}>Following: {(data.follows_count || 0).toLocaleString('id-ID')}</span>
                <span style={{ background: '#f3e5f5', color: '#7B1FA2', padding: '0.25rem 0.7rem', borderRadius: 999, fontSize: '0.74rem', fontWeight: 700 }}>Media: {(data.media_count || 0).toLocaleString('id-ID')}</span>
              </div>
            </div>
            {!!data.biography && (
              <div style={{ marginTop: '0.8rem', background: '#fafafa', border: '1px solid #f0f0f0', borderRadius: 10, padding: '0.75rem 0.9rem', fontSize: '0.82rem', color: '#555', lineHeight: 1.6, whiteSpace: 'pre-wrap' }}>
                {data.biography}
              </div>
            )}
            {!!data._warning && (
              <div style={{ marginTop: '0.75rem', background: '#fff8e1', border: '1px solid #FFE082', borderRadius: 8, padding: '0.55rem 0.8rem', fontSize: '0.76rem', color: '#8D6E63' }}>
                ⚠️ {data._warning}
              </div>
            )}
          </div>

          {/* ── Hero cards ── */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '1rem' }}>
            {[{ label: 'Followers', value: data.followers, color: '#E1306C', icon: '📸' },
              { label: 'Engagement Rate', value: data.engagement_rate, color: '#2E7D32', icon: '📈', unit: '%' },
              { label: 'Total Reach', value: data.total_reach, color: '#1565C0', icon: '👁' },
              { label: 'Impressions', value: data.impressions, color: '#6A1B9A', icon: '✨' },
            ].map(c => (
              <div key={c.label} style={{ background: 'white', borderRadius: 14, padding: '1.25rem 1.5rem', boxShadow: '0 1px 3px rgba(0,0,0,0.06)', position: 'relative', overflow: 'hidden' }}>
                <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 3, background: c.color }} />
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <div>
                    {M(c.value, c.unit)}
                    <div style={{ fontSize: '0.8rem', color: '#888', marginTop: '0.3rem' }}>{c.label}</div>
                  </div>
                  <span style={{ fontSize: '1.6rem', opacity: 0.7 }}>{c.icon}</span>
                </div>
              </div>
            ))}
          </div>

          {/* ── Instagram detail ── */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.25rem' }}>
            {/* Engagement breakdown */}
            <div style={{ background: 'white', borderRadius: 14, padding: '1.5rem', boxShadow: '0 1px 3px rgba(0,0,0,0.06)' }}>
              <div style={{ fontWeight: 700, fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.07em', color: '#E1306C', marginBottom: '1rem', display: 'flex', justifyContent: 'space-between' }}>
                <span>📸 Instagram Engagement</span>
                <span style={{ background: '#fce4ec', color: '#E1306C', padding: '0.15rem 0.5rem', borderRadius: 4, fontWeight: 700 }}>@{data.username}</span>
              </div>
              <MetricRow icon="❤️" label="Likes"     value={data.likes}         color="#E91E63" />
              <MetricRow icon="💬" label="Comments" value={data.comments}      color="#1565C0" />
              <MetricRow icon="🔖" label="Saves"     value={data.saves}         color="#9C27B0" />
              <MetricRow icon="🔄" label="Shares"    value={data.shares}        color="#2E7D32" />
              <MetricRow icon="📊" label="Posts"     value={data.posts_count}   color="#555"   />
            </div>

            {/* Reach & discovery */}
            <div style={{ background: 'white', borderRadius: 14, padding: '1.5rem', boxShadow: '0 1px 3px rgba(0,0,0,0.06)' }}>
              <div style={{ fontWeight: 700, fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.07em', color: '#1565C0', marginBottom: '1rem' }}>👁 Reach & Discovery</div>
              <MetricRow icon="🌏" label="Total Reach"     value={data.total_reach}    color="#1565C0" />
              <MetricRow icon="✨" label="Impressions"       value={data.impressions}    color="#6A1B9A" />
              <MetricRow icon="🔍" label="Profile Visits"  value={data.profile_visits} color="#E65100" />
              <MetricRow icon="🔗" label="Link Clicks"     value={data.link_clicks}    color="#2E7D32" />
              <MetricRow icon="📈" label="New Followers"   value={data.followers_gained} color="#2E7D32" />
            </div>
          </div>

          {/* ── Engagement rate bar ── */}
          {(() => {
            const er = data.engagement_rate;
            const target = 3.5;
            const pct = Math.min((er / 10) * 100, 100);
            const color = er >= 5 ? '#2E7D32' : er >= 3 ? '#F57C00' : '#C62828';
            return (
              <div style={{ background: 'white', borderRadius: 14, padding: '1.5rem', boxShadow: '0 1px 3px rgba(0,0,0,0.06)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1rem' }}>
                  <div style={{ fontWeight: 700, fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.07em', color }}>🎯 Engagement Rate</div>
                  <span style={{ fontSize: '0.78rem', color: '#aaa' }}>Target: {target}%</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                  <div style={{ flex: 1, background: '#f0f0f0', borderRadius: 999, height: 12, overflow: 'hidden' }}>
                    <div style={{ background: color, borderRadius: 999, height: 12, width: `${pct}%`, transition: 'width 0.8s ease' }} />
                  </div>
                  <span style={{ fontWeight: 800, fontSize: '1.4rem', color, fontFamily: 'var(--font-sans)', minWidth: 60 }}>{er}%</span>
                </div>
                <div style={{ marginTop: '0.75rem', fontSize: '0.82rem', color: er >= target ? '#2E7D32' : '#E65100' }}>
                  {er >= target
                    ? `✅ Di atas target (${target}%) — pertahankan kualitas konten!`
                    : `⚠️ Di bawah target (${target}%) — tingkatkan konten carousel & Stories.`}
                </div>
              </div>
            );
          })()}

          {/* ── Data source badge ── */}
          <div style={{ textAlign: 'right', fontSize: '0.72rem', color: '#bbb' }}>
            Data: <strong style={{ color: '#2E7D32' }}>Meta Graph API v19.0</strong> · Period: {data._period} · {fmtDate(data.fetched_at)}
          </div>

          {/* ── Link to full analytics ── */}
          <div style={{ textAlign: 'center', marginTop: '1rem' }}>
            <a href="/analytics" target="_blank" rel="noopener" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', background: 'linear-gradient(135deg, #1565C0, #1976D2)', color: 'white', padding: '0.75rem 1.5rem', borderRadius: 10, textDecoration: 'none', fontWeight: 700, fontSize: '0.9rem', fontFamily: 'var(--font-sans)', boxShadow: '0 4px 12px rgba(21,101,192,0.25)' }}>
              📊 Buka Full Analytics Dashboard →
            </a>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Strategy Page ────────────────────────────────────────────────────────────
function StrategyPage() {
  // ── State: Form Inputs ──
  const [theme,           setTheme]           = useState('');
  const [durationDays,    setDurationDays]    = useState(7);
  const [charName,        setCharName]        = useState('John');
  const [charIncome,      setCharIncome]      = useState(7000000);
  const [charStatus,      setCharStatus]      = useState('pegawai kantoran');
  const [charProblem,     setCharProblem]     = useState('gaji sering habis sebelum akhir bulan');
  const [charGoal,        setCharGoal]        = useState('hidup aman, bayar cicilan, tetap jajan, dan mulai nabung');
  const [features,        setFeatures]        = useState<string[]>(['Chat AI', 'Safe Spend Today', 'Liabilities', 'Budget Recommendation', 'What If', 'Dashboard']);
  const [hookIdeas,       setHookIdeas]       = useState('');
  const [contentFormat,   setContentFormat]   = useState('carousel');
  const [notes,           setNotes]           = useState('');

  // ── State: Flow Control ──
  const [generating,      setGenerating]      = useState(false);
  const [applying,        setApplying]        = useState(false);
  const [recommendation,  setRecommendation]  = useState<any>(null);
  const [activeCampaign,  setActiveCampaign]  = useState<any>(null);
  const [error,           setError]           = useState('');
  const [successMsg,      setSuccessMsg]      = useState('');
  const [showForm,        setShowForm]        = useState(false);

  // ── All available Casha features ──
  const ALL_FEATURES = ['Chat AI', 'Safe Spend Today', 'Liabilities', 'Budget Recommendation', 'What If', 'Dashboard', 'Widget', 'Goal Tracking'];

  // ── Load active campaign from config on mount ──
  const fetchActiveCampaign = useCallback(async () => {
    try {
      const res = await fetch('/api/cmo/strategy');
      const d = await res.json();
      if (d.campaignSeries) setActiveCampaign(d.campaignSeries);
    } catch (e) { console.error(e); }
  }, []);
  useEffect(() => { fetchActiveCampaign(); }, [fetchActiveCampaign]);

  // ── Generate ──
  const handleGenerate = async () => {
    if (!theme.trim()) { setError('Tema campaign wajib diisi'); return; }
    setGenerating(true); setError(''); setRecommendation(null); setSuccessMsg('');
    try {
      const res = await fetch('/api/cmo/strategy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'generate',
          theme, duration_days: durationDays,
          character_name: charName, character_income: charIncome,
          character_status: charStatus, character_problem: charProblem,
          character_goal: charGoal, features, hook_ideas: hookIdeas,
          content_format: contentFormat, notes,
        }),
      });
      const d = await res.json();
      if (d.error) { setError(d.error); }
      else { setRecommendation(d.recommendation); setShowForm(false); }
    } catch (e: any) { setError(e.message); }
    setGenerating(false);
  };

  // ── Apply ──
  const handleApply = async () => {
    if (!recommendation) return;
    setApplying(true); setError(''); setSuccessMsg('');
    try {
      const res = await fetch('/api/cmo/strategy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'apply', recommendation }),
      });
      const d = await res.json();
      if (d.error) { setError(d.error); }
      else {
        setSuccessMsg(`Campaign "${recommendation.title}" berhasil di-apply ke config!`);
        await fetchActiveCampaign();
      }
    } catch (e: any) { setError(e.message); }
    setApplying(false);
  };

  // ── Feature toggle ──
  const toggleFeature = (f: string) => {
    setFeatures(prev => prev.includes(f) ? prev.filter(x => x !== f) : [...prev, f]);
  };

  // ── Styles ──
  const cardStyle: React.CSSProperties = { background: 'white', borderRadius: 14, padding: '1.5rem', boxShadow: '0 1px 3px rgba(0,0,0,0.06)' };
  const labelStyle: React.CSSProperties = { display: 'flex', flexDirection: 'column', gap: '0.35rem', fontSize: '0.83rem', fontWeight: 600, color: '#555' };
  const inputStyle: React.CSSProperties = { padding: '0.6rem 0.85rem', borderRadius: 8, border: '1.5px solid #e0e0e0', fontSize: '0.85rem', fontFamily: 'var(--font-sans)', outline: 'none', transition: 'border 0.2s' };
  const textareaStyle: React.CSSProperties = { ...inputStyle, minHeight: 70, resize: 'vertical' as const };

  return (
    <div>
      {/* ── Header ── */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
        <div>
          <h2 style={{ fontFamily: 'var(--font-sans)', fontSize: '1.25rem', color: '#1a1a2e', marginBottom: '0.2rem' }}>🎯 Campaign Strategy</h2>
          <div style={{ fontSize: '0.78rem', color: '#aaa' }}>Generate & apply campaign series untuk content generator</div>
        </div>
        <button onClick={() => { setShowForm(v => !v); setRecommendation(null); setError(''); setSuccessMsg(''); }} style={{ background: showForm ? '#f5f5f5' : '#2E7D32', color: showForm ? '#555' : 'white', border: 'none', borderRadius: 8, padding: '0.5rem 1.25rem', fontWeight: 700, fontSize: '0.85rem', cursor: 'pointer', fontFamily: 'var(--font-sans)' }}>
          {showForm ? '✕ Tutup Form' : '✨ Buat Campaign Baru'}
        </button>
      </div>

      {/* ── Error / Success ── */}
      {error && <div style={{ background: '#ffebee', color: '#C62828', padding: '0.75rem 1rem', borderRadius: 10, fontSize: '0.85rem', marginBottom: '1rem', fontWeight: 500 }}>⚠️ {error}</div>}
      {successMsg && <div style={{ background: '#e8f5e9', color: '#2E7D32', padding: '0.75rem 1rem', borderRadius: 10, fontSize: '0.85rem', marginBottom: '1rem', fontWeight: 600 }}>✅ {successMsg}</div>}

      {/* ── Active Campaign Card ── */}
      {activeCampaign && !showForm && !recommendation && (() => {
        const key = activeCampaign.active;
        const series = activeCampaign.series?.[key];
        if (!series) return null;
        const dayPlan = series.week_1_setup || {};
        const dayEntries = Object.entries(dayPlan).sort(([a], [b]) => a.localeCompare(b));
        return (
          <div style={{ ...cardStyle, borderLeft: '4px solid #2E7D32', marginBottom: '1.5rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1rem' }}>
              <div>
                <div style={{ fontWeight: 700, fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.07em', color: '#2E7D32', marginBottom: '0.4rem' }}>📌 Campaign Aktif</div>
                <div style={{ fontWeight: 800, fontSize: '1.1rem', color: '#1a1a2e', fontFamily: 'var(--font-sans)' }}>{series.title}</div>
              </div>
              <span style={{ background: '#e8f5e9', color: '#2E7D32', padding: '0.25rem 0.75rem', borderRadius: 999, fontSize: '0.75rem', fontWeight: 700 }}>● ACTIVE</span>
            </div>

            {/* Hooks */}
            {series.hook_options?.length > 0 && (
              <div style={{ marginBottom: '1rem' }}>
                <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#888', textTransform: 'uppercase', marginBottom: '0.4rem' }}>Hook Options</div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem' }}>
                  {series.hook_options.map((h: string, i: number) => <div key={i} style={{ fontSize: '0.83rem', color: '#444', padding: '0.4rem 0.7rem', background: '#f5f5f5', borderRadius: 8 }}>🎣 {h}</div>)}
                </div>
              </div>
            )}

            {/* Character + Budget */}
            {series.character && (
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
                <div style={{ background: '#f8f9fa', borderRadius: 10, padding: '0.85rem 1rem' }}>
                  <div style={{ fontSize: '0.7rem', fontWeight: 700, color: '#1565C0', textTransform: 'uppercase', marginBottom: '0.5rem' }}>Karakter</div>
                  <div style={{ fontSize: '0.85rem', fontWeight: 700, color: '#1a1a2e', marginBottom: '0.2rem' }}>{series.character.name}</div>
                  <div style={{ fontSize: '0.78rem', color: '#666' }}>Rp{(series.character.income || 0).toLocaleString('id-ID')}/bulan · {series.character.status}</div>
                  <div style={{ fontSize: '0.78rem', color: '#888', marginTop: '0.3rem' }}>💬 {series.character.problem}</div>
                </div>
                {series.budget_simulation && (
                  <div style={{ background: '#f8f9fa', borderRadius: 10, padding: '0.85rem 1rem' }}>
                    <div style={{ fontSize: '0.7rem', fontWeight: 700, color: '#E65100', textTransform: 'uppercase', marginBottom: '0.5rem' }}>Budget Simulation</div>
                    {Object.entries(series.budget_simulation).filter(([k]) => k !== 'total').map(([k, v]) => (
                      <div key={k} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', color: '#555', padding: '0.15rem 0' }}>
                        <span>{k.replace(/_/g, ' ')}</span>
                        <span style={{ fontWeight: 600 }}>Rp{(v as number).toLocaleString('id-ID')}</span>
                      </div>
                    ))}
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', color: '#1a1a2e', fontWeight: 700, paddingTop: '0.4rem', borderTop: '1px solid #e0e0e0', marginTop: '0.3rem' }}>
                      <span>Total</span>
                      <span>Rp{(series.budget_simulation.total || 0).toLocaleString('id-ID')}</span>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Day Plan */}
            {dayEntries.length > 0 && (
              <div>
                <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#888', textTransform: 'uppercase', marginBottom: '0.5rem' }}>📅 Day Plan</div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                  {dayEntries.map(([day, desc], i) => (
                    <div key={day} style={{ display: 'flex', gap: '0.75rem', alignItems: 'flex-start', padding: '0.5rem 0.75rem', background: i % 2 === 0 ? '#fafafa' : 'white', borderRadius: 8 }}>
                      <span style={{ background: '#2E7D32', color: 'white', fontSize: '0.68rem', fontWeight: 800, padding: '0.2rem 0.5rem', borderRadius: 6, whiteSpace: 'nowrap' }}>{day.replace('_', ' ').toUpperCase()}</span>
                      <span style={{ fontSize: '0.82rem', color: '#444', lineHeight: 1.5 }}>{desc as string}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Features */}
            {series.casha_features_map?.length > 0 && (
              <div style={{ marginTop: '1rem' }}>
                <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#888', textTransform: 'uppercase', marginBottom: '0.4rem' }}>Fitur Casha</div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
                  {series.casha_features_map.map((f: string, i: number) => <span key={i} style={{ background: '#e8f5e9', color: '#2E7D32', padding: '0.25rem 0.65rem', borderRadius: 999, fontSize: '0.75rem', fontWeight: 500 }}>{f}</span>)}
                </div>
              </div>
            )}
          </div>
        );
      })()}

      {/* ── Form Campaign Builder ── */}
      {showForm && (
        <div style={{ ...cardStyle, marginBottom: '1.5rem', border: '2px solid #a5d6a7' }}>
          <div style={{ fontWeight: 700, fontSize: '0.9rem', color: '#1b5e20', marginBottom: '1.25rem', fontFamily: 'var(--font-sans)' }}>🎬 Campaign Builder</div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            {/* Tema */}
            <label style={{ ...labelStyle, gridColumn: '1 / -1' }}>
              Tema Campaign <span style={{ color: '#C62828', fontWeight: 400, fontSize: '0.75rem' }}>*wajib</span>
              <input type="text" placeholder="cth: Hidup dengan Gaji 7 Juta" value={theme} onChange={e => setTheme(e.target.value)} style={inputStyle} />
            </label>

            {/* Durasi */}
            <label style={labelStyle}>
              Durasi
              <select value={durationDays} onChange={e => setDurationDays(Number(e.target.value))} style={inputStyle}>
                <option value={7}>7 Hari</option>
                <option value={14}>14 Hari</option>
                <option value={30}>30 Hari</option>
              </select>
            </label>

            {/* Format */}
            <label style={labelStyle}>
              Format Konten
              <select value={contentFormat} onChange={e => setContentFormat(e.target.value)} style={inputStyle}>
                <option value="carousel">🖼 Carousel</option>
                <option value="reels">🎬 Reels / Video</option>
                <option value="mixed">🔄 Mixed</option>
              </select>
            </label>

            {/* Character */}
            <label style={labelStyle}>
              Nama Karakter
              <input type="text" value={charName} onChange={e => setCharName(e.target.value)} style={inputStyle} />
            </label>
            <label style={labelStyle}>
              Income / bulan (Rp)
              <input type="number" value={charIncome} onChange={e => setCharIncome(Number(e.target.value))} style={inputStyle} />
            </label>
            <label style={labelStyle}>
              Status
              <input type="text" value={charStatus} onChange={e => setCharStatus(e.target.value)} style={inputStyle} placeholder="pegawai kantoran / freelancer / mahasiswa" />
            </label>
            <label style={labelStyle}>
              Problem Utama
              <input type="text" value={charProblem} onChange={e => setCharProblem(e.target.value)} style={inputStyle} />
            </label>
            <label style={{ ...labelStyle, gridColumn: '1 / -1' }}>
              Goal Karakter
              <input type="text" value={charGoal} onChange={e => setCharGoal(e.target.value)} style={inputStyle} />
            </label>

            {/* Features */}
            <div style={{ ...labelStyle, gridColumn: '1 / -1' }}>
              <span>Fitur Casha yang Di-highlight</span>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', marginTop: '0.25rem' }}>
                {ALL_FEATURES.map(f => (
                  <button key={f} type="button" onClick={() => toggleFeature(f)} style={{ background: features.includes(f) ? '#e8f5e9' : '#f5f5f5', color: features.includes(f) ? '#2E7D32' : '#888', border: `1.5px solid ${features.includes(f) ? '#a5d6a7' : '#e0e0e0'}`, borderRadius: 999, padding: '0.3rem 0.75rem', fontSize: '0.78rem', fontWeight: 600, cursor: 'pointer', transition: 'all 0.15s' }}>
                    {features.includes(f) ? '✓ ' : ''}{f}
                  </button>
                ))}
              </div>
            </div>

            {/* Hook Ideas */}
            <label style={{ ...labelStyle, gridColumn: '1 / -1' }}>
              Ide Hook <span style={{ fontWeight: 400, color: '#bbb', fontSize: '0.75rem' }}>(opsional — kosongkan biar AI suggest)</span>
              <textarea placeholder="cth: Gaji 7 Juta, Bisa Nabung Nggak?&#10;Eksperimen: Apakah Gaji 7 Juta Cukup?" value={hookIdeas} onChange={e => setHookIdeas(e.target.value)} style={textareaStyle} />
            </label>

            {/* Notes */}
            <label style={{ ...labelStyle, gridColumn: '1 / -1' }}>
              Catatan Tambahan <span style={{ fontWeight: 400, color: '#bbb', fontSize: '0.75rem' }}>(opsional)</span>
              <textarea placeholder="cth: Mulai 7 hari dulu untuk validasi, kalau perform lanjut 30 hari" value={notes} onChange={e => setNotes(e.target.value)} style={textareaStyle} />
            </label>
          </div>

          {/* Generate Button */}
          <button onClick={handleGenerate} disabled={generating} style={{ marginTop: '1.25rem', width: '100%', background: generating ? '#a5d6a7' : 'linear-gradient(135deg, #2E7D32, #4CAF50)', color: 'white', border: 'none', borderRadius: 10, padding: '0.9rem', fontWeight: 700, fontSize: '0.95rem', cursor: generating ? 'not-allowed' : 'pointer', fontFamily: 'var(--font-sans)', boxShadow: generating ? 'none' : '0 4px 14px rgba(46,125,50,0.35)' }}>
            {generating ? '⏳ AI sedang generate rekomendasi...' : '✨ Generate Rekomendasi Campaign'}
          </button>
        </div>
      )}

      {/* ── Recommendation Result ── */}
      {recommendation && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          {/* Title + Hooks */}
          <div style={{ ...cardStyle, borderLeft: '4px solid #9C27B0' }}>
            <div style={{ fontWeight: 700, fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.07em', color: '#9C27B0', marginBottom: '0.6rem' }}>✨ Rekomendasi AI</div>
            <div style={{ fontWeight: 800, fontSize: '1.15rem', color: '#1a1a2e', fontFamily: 'var(--font-sans)', marginBottom: '0.75rem' }}>{recommendation.title}</div>
            {recommendation.hook_options?.length > 0 && (
              <div style={{ marginBottom: '0.75rem' }}>
                <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#888', marginBottom: '0.35rem' }}>HOOK OPTIONS</div>
                {recommendation.hook_options.map((h: string, i: number) => (
                  <div key={i} style={{ fontSize: '0.83rem', color: '#444', padding: '0.35rem 0.7rem', background: '#f3e5f5', borderRadius: 8, marginBottom: '0.25rem' }}>🎣 {h}</div>
                ))}
              </div>
            )}
            {recommendation.strategy_note && <div style={{ fontSize: '0.8rem', color: '#666', fontStyle: 'italic', background: '#fff8e1', padding: '0.6rem 0.85rem', borderRadius: 8 }}>💡 {recommendation.strategy_note}</div>}
          </div>

          {/* Character + Budget */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.25rem' }}>
            {recommendation.character && (
              <div style={cardStyle}>
                <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#1565C0', textTransform: 'uppercase', marginBottom: '0.6rem' }}>👤 Karakter</div>
                <div style={{ fontWeight: 700, fontSize: '0.95rem', marginBottom: '0.3rem' }}>{recommendation.character.name}</div>
                <div style={{ fontSize: '0.82rem', color: '#555' }}>Rp{(recommendation.character.income || 0).toLocaleString('id-ID')}/bulan</div>
                <div style={{ fontSize: '0.82rem', color: '#555' }}>{recommendation.character.status}</div>
                <div style={{ fontSize: '0.8rem', color: '#888', marginTop: '0.4rem' }}>Problem: {recommendation.character.problem}</div>
                <div style={{ fontSize: '0.8rem', color: '#888' }}>Goal: {recommendation.character.goal}</div>
              </div>
            )}
            {recommendation.budget_simulation && (
              <div style={cardStyle}>
                <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#E65100', textTransform: 'uppercase', marginBottom: '0.6rem' }}>💰 Budget Simulation</div>
                {Object.entries(recommendation.budget_simulation).filter(([k]) => k !== 'total').map(([k, v]) => (
                  <div key={k} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', color: '#555', padding: '0.2rem 0' }}>
                    <span style={{ textTransform: 'capitalize' }}>{k.replace(/_/g, ' ')}</span>
                    <span style={{ fontWeight: 600 }}>Rp{(v as number).toLocaleString('id-ID')}</span>
                  </div>
                ))}
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', fontWeight: 700, paddingTop: '0.5rem', borderTop: '1px solid #e0e0e0', marginTop: '0.4rem' }}>
                  <span>Total</span>
                  <span>Rp{(recommendation.budget_simulation.total || 0).toLocaleString('id-ID')}</span>
                </div>
              </div>
            )}
          </div>

          {/* Day Plan */}
          {recommendation.day_plan && (
            <div style={cardStyle}>
              <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#2E7D32', textTransform: 'uppercase', marginBottom: '0.75rem' }}>📅 Day Plan ({Object.keys(recommendation.day_plan).length} hari)</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                {Object.entries(recommendation.day_plan).sort(([a], [b]) => a.localeCompare(b, undefined, { numeric: true })).map(([day, desc], i) => (
                  <div key={day} style={{ display: 'flex', gap: '0.75rem', alignItems: 'flex-start', padding: '0.55rem 0.85rem', background: i % 2 === 0 ? '#f8f9fa' : 'white', borderRadius: 8 }}>
                    <span style={{ background: '#2E7D32', color: 'white', fontSize: '0.68rem', fontWeight: 800, padding: '0.2rem 0.55rem', borderRadius: 6, whiteSpace: 'nowrap' }}>{day.replace('_', ' ').toUpperCase()}</span>
                    <span style={{ fontSize: '0.83rem', color: '#444', lineHeight: 1.5 }}>{desc as string}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Content Structure */}
          {recommendation.content_structure?.length > 0 && (
            <div style={cardStyle}>
              <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#6A1B9A', textTransform: 'uppercase', marginBottom: '0.6rem' }}>🎬 Struktur Konten per Episode</div>
              {recommendation.content_structure.map((s: string, i: number) => (
                <div key={i} style={{ fontSize: '0.83rem', color: '#444', padding: '0.3rem 0', borderBottom: '1px solid #f5f5f5' }}>{i + 1}. {s}</div>
              ))}
            </div>
          )}

          {/* Example Scripts */}
          {recommendation.example_scripts?.length > 0 && (
            <div style={cardStyle}>
              <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#00897B', textTransform: 'uppercase', marginBottom: '0.75rem' }}>📝 Contoh Script ({recommendation.example_scripts.length})</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                {recommendation.example_scripts.map((ex: any, i: number) => (
                  <div key={i} style={{ background: '#f8f9fa', borderRadius: 10, padding: '1rem 1.25rem', border: '1px solid #e8e8e8' }}>
                    <div style={{ fontWeight: 700, fontSize: '0.85rem', color: '#1a1a2e', marginBottom: '0.5rem' }}>Day {ex.day} — {ex.title}</div>
                    <div style={{ fontSize: '0.82rem', color: '#555', lineHeight: 1.7, whiteSpace: 'pre-wrap' }}>{ex.script}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Features Map */}
          {recommendation.casha_features_map?.length > 0 && (
            <div style={cardStyle}>
              <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#1565C0', textTransform: 'uppercase', marginBottom: '0.5rem' }}>🔧 Fitur Casha</div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
                {recommendation.casha_features_map.map((f: string, i: number) => <span key={i} style={{ background: '#e3f2fd', color: '#1565C0', padding: '0.3rem 0.7rem', borderRadius: 999, fontSize: '0.78rem', fontWeight: 500 }}>{f}</span>)}
              </div>
            </div>
          )}

          {/* Action Buttons */}
          <div style={{ display: 'flex', gap: '0.75rem' }}>
            <button onClick={handleApply} disabled={applying} style={{ flex: 1, background: applying ? '#a5d6a7' : 'linear-gradient(135deg, #2E7D32, #4CAF50)', color: 'white', border: 'none', borderRadius: 10, padding: '0.85rem', fontWeight: 700, fontSize: '0.95rem', cursor: applying ? 'not-allowed' : 'pointer', fontFamily: 'var(--font-sans)', boxShadow: '0 4px 14px rgba(46,125,50,0.3)' }}>
              {applying ? '⏳ Applying...' : '✅ Apply Rekomendasi ke Config'}
            </button>
            <button onClick={() => { setRecommendation(null); setShowForm(true); }} style={{ background: '#f5f5f5', color: '#555', border: '1.5px solid #e0e0e0', borderRadius: 10, padding: '0.85rem 1.5rem', fontWeight: 600, fontSize: '0.85rem', cursor: 'pointer' }}>
              🔄 Regenerate
            </button>
          </div>
        </div>
      )}

      {/* ── Empty state ── */}
      {!activeCampaign && !showForm && !recommendation && (
        <div style={{ textAlign: 'center', padding: '5rem', color: '#ccc' }}>
          <div style={{ fontSize: '3rem', marginBottom: '1rem', opacity: 0.4 }}>🎯</div>
          <div>Belum ada campaign aktif. Klik "Buat Campaign Baru" untuk mulai.</div>
        </div>
      )}
    </div>
  );
}

// ─── Generate Modal ───────────────────────────────────────────────────────────
function GenerateModal({ onClose, onSubmit, loading }: { onClose: () => void; onSubmit: (p: string, f: string, t: string, c: string, noShooting: boolean) => void; loading: boolean }) {
  const [platform, setPlatform] = useState('instagram');
  const [format,   setFormat]   = useState('auto');
  const [topic,    setTopic]    = useState('');
  const [count,    setCount]    = useState('1');
  const [noShooting, setNoShooting] = useState(true);
  return (
    <>
      <div onClick={onClose} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.45)', zIndex: 200, animation: 'fadeIn 0.2s ease', backdropFilter: 'blur(4px)' }} />
      <div style={{ position: 'fixed', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', background: 'white', borderRadius: 16, width: 460, padding: '2rem', zIndex: 201, boxShadow: '0 25px 80px rgba(0,0,0,0.25)', animation: 'scaleIn 0.22s cubic-bezier(0.4,0,0.2,1)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
          <h2 style={{ fontFamily: 'var(--font-sans)', fontSize: '1.15rem', color: '#1b5e20' }}>✨ Generate Konten Baru</h2>
          <button onClick={onClose} style={{ background: '#f5f5f5', border: 'none', cursor: 'pointer', width: 32, height: 32, borderRadius: 8, fontSize: '1rem', color: '#888' }}>✕</button>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
          <label style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', fontSize: '0.83rem', fontWeight: 600, color: '#555' }}>
            Platform
            <select value={platform} onChange={e => setPlatform(e.target.value)}>
              <option value="instagram">📸 Instagram</option>
              <option value="tiktok">🎵 TikTok</option>
            </select>
          </label>
          <label style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', fontSize: '0.83rem', fontWeight: 600, color: '#555' }}>
            Format
            <select value={format} onChange={e => setFormat(e.target.value)}>
              <option value="auto">🤖 Auto (AI memilih)</option>
              <option value="Reels">🎬 Reels / Video</option>
              <option value="Carousel">🖪 Carousel</option>
              <option value="Single">🖼 Single Image</option>
            </select>
          </label>
          <label style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', fontSize: '0.83rem', fontWeight: 600, color: '#555' }}>
            Topik <span style={{ fontWeight: 400, color: '#bbb' }}>(opsional)</span>
            <input type="text" placeholder="cth: Reels tips menabung Gen Z" value={topic} onChange={e => setTopic(e.target.value)} onKeyDown={e => e.key === 'Enter' && !loading && onSubmit(platform, format, topic, count, noShooting)} />
          </label>
          <label style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', fontSize: '0.83rem', fontWeight: 600, color: '#555' }}>
            Jumlah Konten
            <input type="number" min="1" max="5" value={count} onChange={e => setCount(e.target.value)} />
          </label>
          <label style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', fontSize: '0.83rem', fontWeight: 600, color: '#555' }}>
            Video Mode
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button type="button" onClick={() => setNoShooting(true)} style={{ flex: 1, background: noShooting ? '#e8f5e9' : 'white', color: noShooting ? '#1b5e20' : '#555', border: `1.5px solid ${noShooting ? '#a5d6a7' : '#e0e0e0'}`, borderRadius: 8, padding: '0.55rem 0.75rem', fontWeight: 700, cursor: 'pointer', fontFamily: 'var(--font-sans)', fontSize: '0.8rem' }}>
                ✅ No Shooting
              </button>
              <button type="button" onClick={() => setNoShooting(false)} style={{ flex: 1, background: !noShooting ? '#fff3e0' : 'white', color: !noShooting ? '#e65100' : '#555', border: `1.5px solid ${!noShooting ? '#ffcc80' : '#e0e0e0'}`, borderRadius: 8, padding: '0.55rem 0.75rem', fontWeight: 700, cursor: 'pointer', fontFamily: 'var(--font-sans)', fontSize: '0.8rem' }}>
                🎥 Allow Shooting
              </button>
            </div>
            <span style={{ fontSize: '0.74rem', color: '#999', fontWeight: 500 }}>
              Berlaku khusus konten video/Reels.
            </span>
          </label>

          <button onClick={() => onSubmit(platform, format, topic, count, noShooting)} disabled={loading} style={{ background: loading ? '#a5d6a7' : 'linear-gradient(135deg, #2E7D32, #4CAF50)', color: 'white', border: 'none', borderRadius: 10, padding: '0.9rem', fontWeight: 700, fontSize: '1rem', cursor: loading ? 'not-allowed' : 'pointer', marginTop: '0.5rem', fontFamily: 'var(--font-sans)', boxShadow: loading ? 'none' : '0 4px 14px rgba(46,125,50,0.35)' }}>
            {loading ? '⏳ Generating...' : '✨ Generate Konten'}
          </button>
        </div>
      </div>
    </>
  );
}

// ─── Stat Card ────────────────────────────────────────────────────────────────
function StatCard({ value, label, icon, color, sub }: { value: number; label: string; icon: string; color: string; sub?: string }) {
  return (
    <div style={{ background: 'white', borderRadius: 14, padding: '1.25rem 1.5rem', boxShadow: '0 1px 4px rgba(0,0,0,0.07)', position: 'relative', overflow: 'hidden', border: '1px solid #f0f2f5' }}>
      <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 4, background: `linear-gradient(90deg, ${color}, ${color}88)` }} />
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <div style={{ fontSize: '2.2rem', fontWeight: 800, color: '#1a1a2e', lineHeight: 1.05, fontFamily: 'var(--font-sans)', letterSpacing: '-0.02em' }}>{value}</div>
          <div style={{ fontSize: '0.8rem', color: '#777', marginTop: '0.35rem', fontWeight: 500 }}>{label}</div>
          {sub && <div style={{ fontSize: '0.68rem', color: color, marginTop: '0.15rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.04em' }}>{sub}</div>}
        </div>
        <div style={{ width: 40, height: 40, borderRadius: 10, background: color + '15', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.3rem', flexShrink: 0 }}>{icon}</div>
      </div>
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────
export default function Dashboard() {
  const [queue,        setQueue]        = useState<CMOContent[]>([]);
  const [loading,      setLoading]      = useState(false);
  const [selected,     setSelected]     = useState<CMOContent | null>(null);
  const [activeTab,    setActiveTab]    = useState<'pending' | 'posted' | 'failed'>('pending');
  const [posting,      setPosting]      = useState(false);
  const [cmdOutput,    setCmdOutput]    = useState('');
  const [showGenerate, setShowGenerate] = useState(false);
  const [generating,   setGenerating]   = useState(false);
  const [filterPlat,   setFilterPlat]   = useState('all');
  const [search,       setSearch]       = useState('');
  // Nav
  const [navPage,      setNavPage]      = useState<'content' | 'strategy' | 'analytics'>('content');
  // Confirm post
  const [confirmItem,  setConfirmItem]  = useState<CMOContent | null>(null);

  const fetchQueue = useCallback(async () => {
    setLoading(true);
    try {
      const res  = await fetch('/api/cmo/queue');
      const data = await res.json();
      setQueue(data);
    } catch (e) { console.error(e); }
    setLoading(false);
  }, []);

  useEffect(() => { fetchQueue(); }, [fetchQueue]);

  const api = async (action: string, params: Record<string, string> = {}) => {
    const res = await fetch('/api/cmo/command', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action, ...params }),
    });
    return res.json();
  };

  const handlePost = (id: string) => {
    const item = queue.find(q => q.id === id);
    if (item) setConfirmItem(item);
  };

  const handleConfirmPost = async () => {
    if (!confirmItem) return;
    setPosting(true);
    const action = confirmItem.status === 'failed' ? 'retry_id' : 'post_id';
    // Kirim platform item agar hanya platform itu yang diposting (bukan semua)
    const res = await api(action, { id: confirmItem.id, platform: confirmItem.platform?.toLowerCase() || '' });
    setCmdOutput(res.stdout || res.error || '');
    setPosting(false);
    setConfirmItem(null);
    setSelected(null);
    await fetchQueue();
  };

  const handleDelete = async (id: string) => {
    if (!confirm(`Hapus konten ${id}?`)) return;
    const res = await api('delete', { id });
    if (res.success) { setSelected(null); await fetchQueue(); }
    else alert(`Error: ${res.error}`);
  };

  const handleBlast = async (id: string, platforms: string) => {
    const res = await api('blast_id', { id, platforms });
    setCmdOutput(res.stdout || res.error || '');
    await fetchQueue();
  };

  const handleRequeue = async (id: string) => {
    const res = await api('requeue_id', { id });
    setCmdOutput(res.stdout || res.error || '');
    setSelected(null);
    await fetchQueue();
    setActiveTab('pending');
  };

  const handleGenerate = async (platform: string, format: string, topic: string, count: string, noShooting: boolean) => {
    setGenerating(true);
    setCmdOutput('');
    const res = await api('generate', { platform, format, topic, count, no_shooting: String(noShooting) });
    setCmdOutput(res.stdout || res.error || '');
    setGenerating(false);
    setShowGenerate(false);
    await fetchQueue();
    setActiveTab('pending');
  };

  const focusQueue = queue.filter(q => ['instagram', 'tiktok'].includes((q.platform || '').toLowerCase()));
  const pending = focusQueue.filter(q => q.status === 'pending');
  const posted  = focusQueue.filter(q => q.status === 'posted');
  const failed  = focusQueue.filter(q => q.status === 'failed');

  const filtered = focusQueue
    .filter(q => q.status === activeTab)
    .filter(q => filterPlat === 'all' || q.platform?.toLowerCase() === filterPlat)
    .filter(q => {
      if (!search) return true;
      const s = search.toLowerCase();
      return (q.topic   || '').toLowerCase().includes(s)
          || (q.pillar  || '').toLowerCase().includes(s)
          || (q.id      || '').toLowerCase().includes(s)
          || (norm(q).hook || '').toLowerCase().includes(s);
    });

  const tabs = [
    { key: 'pending' as const, label: '⏳ Queue',   count: pending.length, color: '#E65100' },
    { key: 'posted'  as const, label: '✅ Posted',  count: posted.length,  color: '#2E7D32' },
    { key: 'failed'  as const, label: '❌ Failed',  count: failed.length,  color: '#C62828' },
  ];

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)' }}>
      {/* ── Header ── */}
      <header style={{ background: 'linear-gradient(135deg, #1b5e20, #2E7D32)', color: 'white', padding: '0 2rem', height: 64, display: 'flex', alignItems: 'center', justifyContent: 'space-between', boxShadow: '0 2px 12px rgba(0,0,0,0.2)', position: 'sticky', top: 0, zIndex: 50 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.8rem' }}>
          <div style={{ width: 38, height: 38, background: 'rgba(255,255,255,0.15)', borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.3rem' }}>🤖</div>
          <div>
            <div style={{ fontWeight: 800, fontSize: '1.1rem', fontFamily: 'var(--font-sans)', letterSpacing: '-0.02em' }}>Casha AI CMO</div>
            <div style={{ fontSize: '0.7rem', opacity: 0.7 }}>Content Management Dashboard</div>
          </div>
        </div>
        {/* Nav tabs */}
        <div style={{ display: 'flex', background: 'rgba(255,255,255,0.1)', borderRadius: 10, padding: '0.25rem', gap: '0.15rem' }}>
          {([{ k: 'content', label: '📦 Konten' }, { k: 'strategy', label: '📋 Strategi' }, { k: 'analytics', label: '📊 Analytics' }] as const).map(n => (
            <button key={n.k} onClick={() => setNavPage(n.k)} style={{ background: navPage === n.k ? 'rgba(255,255,255,0.92)' : 'transparent', color: navPage === n.k ? '#1b5e20' : 'rgba(255,255,255,0.8)', border: 'none', borderRadius: 7, padding: '0.4rem 1rem', fontWeight: 700, fontSize: '0.85rem', cursor: 'pointer', fontFamily: 'var(--font-sans)', transition: 'all 0.15s' }}>{n.label}</button>
          ))}
        </div>
        <div style={{ display: 'flex', gap: '0.65rem' }}>
          {navPage === 'content' && (
            <button onClick={() => setShowGenerate(true)} style={{ background: '#4CAF50', color: 'white', border: 'none', borderRadius: 8, padding: '0.5rem 1.25rem', fontWeight: 700, fontSize: '0.85rem', cursor: 'pointer', fontFamily: 'var(--font-sans)', boxShadow: '0 2px 8px rgba(0,0,0,0.2)' }}>✨ Generate</button>
          )}
          <button onClick={fetchQueue} disabled={loading} style={{ background: 'rgba(255,255,255,0.12)', color: 'white', border: '1px solid rgba(255,255,255,0.25)', borderRadius: 8, padding: '0.5rem 1rem', fontWeight: 500, fontSize: '0.85rem', cursor: 'pointer' }}>
            {loading ? '⟳' : '↺'} Refresh
          </button>
        </div>
      </header>

      <div style={{ maxWidth: 1400, margin: '0 auto', padding: '1.75rem 2rem' }}>

        {/* ── Strategy page ── */}
        {navPage === 'strategy'  && <StrategyPage />}

        {/* ── Analytics page ── */}
        {navPage === 'analytics' && <AnalyticsPage />}

        {navPage === 'content' && (<>

        {/* ── Stats row ── */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '1rem', marginBottom: '1.5rem' }}>
          <StatCard value={focusQueue.length} label="Total Konten" icon="📦" color="#1565C0" />
          <StatCard value={pending.length} label="Menunggu Posting" icon="⏳" color="#E65100" sub="queue" />
          <StatCard value={posted.length}  label="Sudah Diposting"  icon="✅" color="#2E7D32" sub="posted" />
          <StatCard value={failed.length}  label="Gagal"            icon="❌" color="#C62828" sub="perlu retry" />
        </div>

        {/* ── Platform breakdown ── */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '1rem', marginBottom: '2rem' }}>
          {(['instagram', 'tiktok'] as const).map(p => {
            const total  = focusQueue.filter(q => q.platform?.toLowerCase() === p).length;
            const pend   = focusQueue.filter(q => q.platform?.toLowerCase() === p && q.status === 'pending').length;
            const postedC = focusQueue.filter(q => q.platform?.toLowerCase() === p && q.status === 'posted').length;
            const fail   = focusQueue.filter(q => q.platform?.toLowerCase() === p && q.status === 'failed').length;
            const pC = PLAT_COLOR[p];
            return (
              <div key={p} style={{ background: 'white', borderRadius: 14, padding: '1rem 1.25rem', boxShadow: '0 1px 4px rgba(0,0,0,0.07)', border: '1px solid #f0f2f5', borderLeft: `4px solid ${pC}`, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: '0.75rem', color: pC, fontWeight: 700, marginBottom: '0.25rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{PLAT_ICON[p]} {p}</div>
                  <div style={{ fontWeight: 800, fontSize: '1.8rem', color: '#1a1a2e', fontFamily: 'var(--font-sans)', lineHeight: 1, letterSpacing: '-0.02em' }}>{total}</div>
                  <div style={{ display: 'flex', gap: '0.75rem', marginTop: '0.5rem' }}>
                    <span style={{ fontSize: '0.7rem', color: '#E65100', fontWeight: 600 }}>⏳ {pend} pending</span>
                    <span style={{ fontSize: '0.7rem', color: '#2E7D32', fontWeight: 600 }}>✅ {postedC} posted</span>
                    {fail > 0 && <span style={{ fontSize: '0.7rem', color: '#C62828', fontWeight: 700 }}>❌ {fail} failed</span>}
                  </div>
                </div>
                <div style={{ width: 44, height: 44, borderRadius: 12, background: pC + '15', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.5rem', flexShrink: 0 }}>{PLAT_ICON[p]}</div>
              </div>
            );
          })}
        </div>

        {/* ── Tabs + filters ── */}
        <div style={{ background: 'white', borderRadius: 12, boxShadow: '0 1px 3px rgba(0,0,0,0.06)', marginBottom: '1.5rem', overflow: 'hidden' }}>
          <div style={{ display: 'flex', borderBottom: '1px solid #f0f0f0' }}>
            {tabs.map(tab => (
              <button key={tab.key} onClick={() => setActiveTab(tab.key)} style={{ flex: 1, padding: '0.95rem 1rem', background: activeTab === tab.key ? '#fafff9' : 'transparent', border: 'none', borderBottom: `2.5px solid ${activeTab === tab.key ? tab.color : 'transparent'}`, cursor: 'pointer', fontWeight: activeTab === tab.key ? 700 : 400, color: activeTab === tab.key ? tab.color : '#888', fontSize: '0.9rem', transition: 'all 0.15s', fontFamily: 'var(--font-sans)' }}>
                {tab.label}
                <span style={{ background: tab.color + '20', color: tab.color, borderRadius: 999, padding: '0.1rem 0.55rem', fontSize: '0.75rem', fontWeight: 800, marginLeft: '0.4rem' }}>{tab.count}</span>
              </button>
            ))}
          </div>
          <div style={{ padding: '0.75rem 1.25rem', display: 'flex', gap: '0.75rem', alignItems: 'center', background: '#fcfcfc', borderBottom: '1px solid #f5f5f5' }}>
            <select value={filterPlat} onChange={e => setFilterPlat(e.target.value)} style={{ width: 'auto', minWidth: 160 }}>
              <option value="all">Semua Platform</option>
              <option value="instagram">📸 Instagram</option>
              <option value="tiktok">🎵 TikTok</option>
            </select>
            <div style={{ flex: 1, position: 'relative' }}>
              <span style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: '#ccc', fontSize: '0.85rem' }}>🔍</span>
              <input type="text" placeholder="Cari topik, ID, pillar, hook..." value={search} onChange={e => setSearch(e.target.value)} style={{ paddingLeft: '2rem' }} />
            </div>
            <span style={{ fontSize: '0.78rem', color: '#bbb', whiteSpace: 'nowrap' }}>{filtered.length} konten</span>
          </div>
        </div>

        {/* ── Grid ── */}
        {loading ? (
          <div style={{ textAlign: 'center', padding: '5rem', color: '#bbb' }}>
            <div style={{ fontSize: '2.5rem', marginBottom: '1rem', opacity: 0.4 }}>⏳</div>
            <div>Memuat konten...</div>
          </div>
        ) : filtered.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '5rem', color: '#ccc' }}>
            <div style={{ fontSize: '3.5rem', marginBottom: '1rem', opacity: 0.4 }}>📭</div>
            <div style={{ fontSize: '1rem', color: '#aaa' }}>Tidak ada konten di tab ini</div>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(310px, 1fr))', gap: '1.25rem' }}>
            {filtered
              .slice()
              .sort((a, b) => new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime())
              .map((item, i) => (
                <ContentCard key={item.id + i} item={item} onSelect={() => setSelected(item)} />
              ))}
          </div>
        )}

        {/* ── Terminal output ── */}
        {cmdOutput && (
          <div style={{ marginTop: '2rem', background: '#0d1117', borderRadius: 12, padding: '1.25rem 1.5rem', color: '#c9d1d9', fontFamily: 'monospace', fontSize: '0.8rem', whiteSpace: 'pre-wrap', maxHeight: 280, overflowY: 'auto', boxShadow: '0 4px 20px rgba(0,0,0,0.2)' }}>
            <div style={{ color: '#3fb950', fontWeight: 700, marginBottom: '0.6rem', fontSize: '0.82rem' }}>▶ Output Terminal</div>
            {cmdOutput}
          </div>
        )}

        </>
        )}
      </div>

      {/* ── Modals / panels ── */}
      {showGenerate && <GenerateModal onClose={() => setShowGenerate(false)} onSubmit={handleGenerate} loading={generating} />}
      {selected     && <DetailPanel item={selected} onClose={() => setSelected(null)} onPost={handlePost} onDelete={handleDelete} posting={posting} onBlast={handleBlast} onRequeue={handleRequeue} onCaptionSaved={(id, newCaption) => {
        setQueue(prev => prev.map(q => q.id === id ? { ...q, caption: newCaption, caption_reels: newCaption } : q));
        setSelected(prev => prev && prev.id === id ? { ...prev, caption: newCaption, caption_reels: newCaption } : prev);
      }} onItemUpdated={(id, patch) => {
        setQueue(prev => prev.map(q => q.id === id ? { ...q, ...patch } : q));
        setSelected(prev => prev && prev.id === id ? { ...prev, ...patch } : prev);
      }} />}
      {confirmItem  && <ConfirmPostModal item={confirmItem} onConfirm={handleConfirmPost} onCancel={() => setConfirmItem(null)} posting={posting} />}
    </div>
  );
}

