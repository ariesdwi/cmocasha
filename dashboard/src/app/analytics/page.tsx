'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';

// ─── Types ────────────────────────────────────────────────────────────────────
interface AccountData {
  _source: string;
  _period: string;
  fetched_at: string;
  name: string;
  username: string;
  biography: string;
  website: string;
  profile_picture_url: string;
  followers: number;
  follows_count: number;
  media_count: number;
  followers_gained: number;
  posts_count: number;
  total_reach: number;
  impressions: number;
  profile_visits: number;
  link_clicks: number;
  likes: number;
  comments: number;
  saves: number;
  shares: number;
  engagement_rate: number;
}

interface MediaItem {
  id: string;
  caption: string;
  media_type: string;
  media_product_type: string;
  media_url: string;
  thumbnail_url: string;
  permalink: string;
  timestamp: string;
  likes: number;
  comments: number;
  saves: number;
  shares: number;
  reach: number;
  impressions: number;
  views: number;
  plays: number;
  engagement: number;
  engagement_rate: number;
  is_collab?: boolean;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────
function fmtNum(n: number): string {
  if (n >= 1_000_000) return (n / 1_000_000).toFixed(1) + 'M';
  if (n >= 1_000) return (n / 1_000).toFixed(1) + 'K';
  return n.toLocaleString('id-ID');
}

function fmtDate(s?: string): string {
  if (!s) return '–';
  try {
    return new Date(s).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' });
  } catch {
    return s;
  }
}

function fmtDateShort(s?: string): string {
  if (!s) return '–';
  try {
    return new Date(s).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });
  } catch {
    return s;
  }
}

function getGrowthColor(val: number): string {
  if (val > 0) return '#2E7D32';
  if (val < 0) return '#C62828';
  return '#757575';
}

function getERColor(er: number): string {
  if (er >= 6) return '#2E7D32';
  if (er >= 3) return '#F57C00';
  return '#C62828';
}

function getERLabel(er: number): string {
  if (er >= 6) return 'Excellent';
  if (er >= 3) return 'Good';
  if (er >= 1) return 'Average';
  return 'Low';
}

// ─── Page Component ───────────────────────────────────────────────────────────
export default function AnalyticsPage() {
  const [period, setPeriod] = useState<string>('weekly');
  const [account, setAccount] = useState<AccountData | null>(null);
  const [media, setMedia] = useState<MediaItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [mediaLoading, setMediaLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [mediaError, setMediaError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'overview' | 'content' | 'insights'>('overview');

  const fetchAccount = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/cmo/analytics?period=${period}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to fetch analytics');
      setAccount(data);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [period]);

  const fetchMedia = useCallback(async () => {
    setMediaLoading(true);
    setMediaError(null);
    try {
      const res = await fetch('/api/cmo/analytics/media');
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to fetch media');
      setMedia(data.media || []);
    } catch (e: any) {
      setMediaError(e.message);
    } finally {
      setMediaLoading(false);
    }
  }, []);

  useEffect(() => { fetchAccount(); }, [fetchAccount]);
  useEffect(() => { fetchMedia(); }, [fetchMedia]);

  // ── Computed metrics ──
  const totalEngagement = account ? account.likes + account.comments + account.saves + account.shares : 0;
  const avgEngPerPost = account && account.posts_count > 0 ? Math.round(totalEngagement / account.posts_count) : 0;
  const avgReachPerPost = account && account.posts_count > 0 ? Math.round(account.total_reach / account.posts_count) : 0;
  const saveRate = account && account.total_reach > 0 ? ((account.saves / account.total_reach) * 100).toFixed(2) : '0';
  const shareRate = account && account.total_reach > 0 ? ((account.shares / account.total_reach) * 100).toFixed(2) : '0';

  // Top performing content
  const topMedia = [...media].sort((a, b) => b.engagement - a.engagement).slice(0, 5);
  const reelsMedia = media.filter(m => m.media_product_type === 'REELS');
  const feedMedia = media.filter(m => m.media_product_type === 'FEED');

  // Engagement distribution
  const engDist = account ? {
    likes: { val: account.likes, pct: totalEngagement > 0 ? Math.round((account.likes / totalEngagement) * 100) : 0 },
    comments: { val: account.comments, pct: totalEngagement > 0 ? Math.round((account.comments / totalEngagement) * 100) : 0 },
    saves: { val: account.saves, pct: totalEngagement > 0 ? Math.round((account.saves / totalEngagement) * 100) : 0 },
    shares: { val: account.shares, pct: totalEngagement > 0 ? Math.round((account.shares / totalEngagement) * 100) : 0 },
  } : null;

  return (
    <div style={{ minHeight: '100vh', background: '#f8f9fa' }}>
      {/* Header */}
      <header style={{ background: 'white', borderBottom: '1px solid #e8eaed', padding: '1rem 2rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', position: 'sticky', top: 0, zIndex: 100 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <Link href="/" style={{ textDecoration: 'none', color: '#757575', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
            ← Dashboard
          </Link>
          <div style={{ width: 1, height: 24, background: '#e8eaed' }} />
          <h1 style={{ fontSize: '1.25rem', fontWeight: 700, color: '#1a1a2e', fontFamily: 'var(--font-sans)' }}>
            📊 Analytics
          </h1>
          {account && (
            <span style={{ fontSize: '0.75rem', color: '#999', background: '#f5f5f5', padding: '0.25rem 0.6rem', borderRadius: 4 }}>
              @{account.username}
            </span>
          )}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <select
            value={period}
            onChange={e => setPeriod(e.target.value)}
            style={{ padding: '0.5rem 0.85rem', borderRadius: 8, border: '1.5px solid #e8eaed', fontSize: '0.85rem', width: 'auto', cursor: 'pointer' }}
          >
            <option value="daily">Hari ini</option>
            <option value="weekly">7 Hari</option>
            <option value="monthly">28 Hari</option>
          </select>
          <button
            onClick={() => { fetchAccount(); fetchMedia(); }}
            style={{ padding: '0.5rem 1rem', borderRadius: 8, border: 'none', background: '#2E7D32', color: 'white', fontSize: '0.85rem', fontWeight: 600, cursor: 'pointer' }}
          >
            ↻ Refresh
          </button>
        </div>
      </header>

      {/* Navigation Tabs */}
      <div style={{ background: 'white', borderBottom: '1px solid #e8eaed', padding: '0 2rem', display: 'flex', gap: '0.5rem' }}>
        {[
          { key: 'overview', label: 'Overview', icon: '📈' },
          { key: 'content', label: 'Content Performance', icon: '📱' },
          { key: 'insights', label: 'Strategic Insights', icon: '💡' },
        ].map(tab => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key as any)}
            style={{
              padding: '0.85rem 1.25rem',
              border: 'none',
              background: 'transparent',
              fontSize: '0.85rem',
              fontWeight: activeTab === tab.key ? 700 : 500,
              color: activeTab === tab.key ? '#2E7D32' : '#757575',
              borderBottom: activeTab === tab.key ? '2.5px solid #2E7D32' : '2.5px solid transparent',
              cursor: 'pointer',
              transition: 'all 0.2s',
              fontFamily: 'var(--font-sans)',
            }}
          >
            {tab.icon} {tab.label}
          </button>
        ))}
      </div>

      <main style={{ maxWidth: 1400, margin: '0 auto', padding: '1.5rem 2rem' }}>
        {loading && (
          <div style={{ textAlign: 'center', padding: '4rem', color: '#999' }}>
            <div style={{ fontSize: '2rem', marginBottom: '1rem' }}>⏳</div>
            Mengambil data dari Meta Graph API...
          </div>
        )}

        {error && (
          <div style={{ background: '#ffebee', border: '1px solid #ef9a9a', borderRadius: 12, padding: '1.5rem', color: '#C62828', textAlign: 'center' }}>
            <div style={{ fontSize: '1.5rem', marginBottom: '0.5rem' }}>⚠️</div>
            <strong>Error:</strong> {error}
          </div>
        )}

        {!loading && !error && account && activeTab === 'overview' && (
          <OverviewTab
            account={account}
            totalEngagement={totalEngagement}
            avgEngPerPost={avgEngPerPost}
            avgReachPerPost={avgReachPerPost}
            saveRate={saveRate}
            shareRate={shareRate}
            engDist={engDist}
            topMedia={topMedia}
            period={period}
          />
        )}

        {activeTab === 'content' && (
          <ContentTab
            media={media}
            loading={mediaLoading}
            error={mediaError}
            reelsMedia={reelsMedia}
            feedMedia={feedMedia}
          />
        )}

        {!loading && !error && account && activeTab === 'insights' && (
          <InsightsTab
            account={account}
            media={media}
            totalEngagement={totalEngagement}
            avgEngPerPost={avgEngPerPost}
          />
        )}
      </main>
    </div>
  );
}

// ─── Overview Tab ─────────────────────────────────────────────────────────────
function OverviewTab({
  account, totalEngagement, avgEngPerPost, avgReachPerPost, saveRate, shareRate, engDist, topMedia, period,
}: {
  account: AccountData;
  totalEngagement: number;
  avgEngPerPost: number;
  avgReachPerPost: number;
  saveRate: string;
  shareRate: string;
  engDist: any;
  topMedia: MediaItem[];
  period: string;
}) {
  const periodLabel = period === 'daily' ? 'hari ini' : period === 'weekly' ? '7 hari terakhir' : '28 hari terakhir';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      {/* Account Profile Card */}
      <div style={{ background: 'white', borderRadius: 16, border: '1px solid #e8eaed', padding: '1.5rem 2rem', display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
        {account.profile_picture_url && (
          <img
            src={account.profile_picture_url}
            alt={account.name}
            style={{ width: 72, height: 72, borderRadius: '50%', border: '3px solid #e8f5e9' }}
          />
        )}
        <div style={{ flex: 1 }}>
          <h2 style={{ fontSize: '1.3rem', fontWeight: 700, color: '#1a1a2e', fontFamily: 'var(--font-sans)' }}>{account.name}</h2>
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginTop: '0.25rem' }}>
            <span style={{ color: '#757575', fontSize: '0.9rem' }}>@{account.username}</span>
            <span style={{ background: '#e8f5e9', color: '#2E7D32', padding: '0.15rem 0.6rem', borderRadius: 999, fontSize: '0.75rem', fontWeight: 600 }}>
              Instagram Business
            </span>
          </div>
          {account.biography && (
            <p style={{ color: '#555', fontSize: '0.85rem', marginTop: '0.5rem', lineHeight: 1.4 }}>{account.biography}</p>
          )}
        </div>
        <div style={{ display: 'flex', gap: '2rem', textAlign: 'center' }}>
          <div>
            <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#1a1a2e', fontFamily: 'var(--font-sans)' }}>{fmtNum(account.followers)}</div>
            <div style={{ fontSize: '0.75rem', color: '#999', fontWeight: 500 }}>Followers</div>
          </div>
          <div>
            <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#1a1a2e', fontFamily: 'var(--font-sans)' }}>{fmtNum(account.follows_count)}</div>
            <div style={{ fontSize: '0.75rem', color: '#999', fontWeight: 500 }}>Following</div>
          </div>
          <div>
            <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#1a1a2e', fontFamily: 'var(--font-sans)' }}>{fmtNum(account.media_count)}</div>
            <div style={{ fontSize: '0.75rem', color: '#999', fontWeight: 500 }}>Posts</div>
          </div>
        </div>
      </div>

      {/* Period label */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
        <span style={{ fontSize: '0.8rem', fontWeight: 600, color: '#2E7D32', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
          Performa {periodLabel}
        </span>
        <div style={{ flex: 1, height: 1, background: '#e8eaed' }} />
        <span style={{ fontSize: '0.72rem', color: '#aaa' }}>
          Data: {fmtDate(account.fetched_at)}
        </span>
      </div>

      {/* KPI Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
        <KPICard
          icon="👥"
          label="Followers Gained"
          value={account.followers_gained > 0 ? `+${account.followers_gained}` : String(account.followers_gained)}
          color={getGrowthColor(account.followers_gained)}
          sub={`Total: ${fmtNum(account.followers)}`}
        />
        <KPICard
          icon="👁"
          label="Total Reach"
          value={fmtNum(account.total_reach)}
          color="#1565C0"
          sub={`~${fmtNum(avgReachPerPost)}/post`}
        />
        <KPICard
          icon="💬"
          label="Engagement Rate"
          value={`${account.engagement_rate}%`}
          color={getERColor(account.engagement_rate)}
          sub={getERLabel(account.engagement_rate)}
        />
        <KPICard
          icon="❤️"
          label="Total Engagement"
          value={fmtNum(totalEngagement)}
          color="#E1306C"
          sub={`~${fmtNum(avgEngPerPost)}/post`}
        />
        <KPICard
          icon="🔖"
          label="Save Rate"
          value={`${saveRate}%`}
          color="#F57C00"
          sub={`${fmtNum(account.saves)} saves`}
        />
        <KPICard
          icon="🔗"
          label="Profile Visits"
          value={fmtNum(account.profile_visits)}
          color="#6A1B9A"
          sub={`${fmtNum(account.link_clicks)} link clicks`}
        />
      </div>

      {/* Engagement Distribution & Top Posts */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
        {/* Engagement Breakdown */}
        <div style={{ background: 'white', borderRadius: 16, border: '1px solid #e8eaed', padding: '1.5rem' }}>
          <h3 style={{ fontSize: '0.9rem', fontWeight: 700, color: '#1a1a2e', marginBottom: '1.25rem', fontFamily: 'var(--font-sans)' }}>
            💬 Engagement Breakdown
          </h3>
          {engDist && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <EngBar label="❤️ Likes" value={engDist.likes.val} pct={engDist.likes.pct} color="#E1306C" />
              <EngBar label="💬 Comments" value={engDist.comments.val} pct={engDist.comments.pct} color="#1565C0" />
              <EngBar label="🔖 Saves" value={engDist.saves.val} pct={engDist.saves.pct} color="#F57C00" />
              <EngBar label="📤 Shares" value={engDist.shares.val} pct={engDist.shares.pct} color="#6A1B9A" />
            </div>
          )}
          <div style={{ marginTop: '1.25rem', padding: '0.85rem', background: '#f8f9fa', borderRadius: 10, fontSize: '0.8rem', color: '#555', lineHeight: 1.6 }}>
            <strong style={{ color: '#2E7D32' }}>💡 Insight:</strong>{' '}
            {engDist && engDist.saves.pct > 15
              ? 'Saves yang tinggi menandakan konten edukatif kamu berhasil. Audiens menyimpan untuk dibaca ulang.'
              : engDist && engDist.comments.pct > 20
              ? 'Comments tinggi artinya konten memicu diskusi. Pertahankan gaya hook yang engaging.'
              : 'Fokus buat konten yang \"save-worthy\" — tips, tutorial, checklist — untuk meningkatkan signal ke algoritma.'}
          </div>
        </div>

        {/* Content Mix */}
        <div style={{ background: 'white', borderRadius: 16, border: '1px solid #e8eaed', padding: '1.5rem' }}>
          <h3 style={{ fontSize: '0.9rem', fontWeight: 700, color: '#1a1a2e', marginBottom: '1.25rem', fontFamily: 'var(--font-sans)' }}>
            📊 Content Mix & Performance
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
            <ContentMixRow
              label="📹 Reels"
              count={topMedia.filter(m => m.media_product_type === 'REELS').length}
              total={topMedia.length}
              color="#9C27B0"
            />
            <ContentMixRow
              label="🖼️ Feed Posts"
              count={topMedia.filter(m => m.media_product_type === 'FEED').length}
              total={topMedia.length}
              color="#1565C0"
            />
            <ContentMixRow
              label="📸 Stories"
              count={topMedia.filter(m => m.media_product_type === 'STORY').length}
              total={topMedia.length}
              color="#E1306C"
            />
          </div>

          <div style={{ marginTop: '1.5rem', borderTop: '1px solid #f0f0f0', paddingTop: '1rem' }}>
            <h4 style={{ fontSize: '0.78rem', fontWeight: 700, color: '#999', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.75rem' }}>
              🏆 Top 3 Posts
            </h4>
            {topMedia.slice(0, 3).map((m, i) => (
              <div key={m.id} style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0.6rem 0', borderBottom: i < 2 ? '1px solid #f5f5f5' : 'none' }}>
                <span style={{ fontWeight: 800, color: i === 0 ? '#FFD700' : i === 1 ? '#C0C0C0' : '#CD7F32', fontSize: '1.1rem' }}>
                  {i === 0 ? '🥇' : i === 1 ? '🥈' : '🥉'}
                </span>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: '0.8rem', color: '#333', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {m.caption || '(No caption)'}
                  </div>
                  <div style={{ fontSize: '0.72rem', color: '#aaa', marginTop: '0.15rem' }}>
                    {fmtDateShort(m.timestamp)} · {m.media_product_type}
                  </div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: '0.85rem', fontWeight: 700, color: '#2E7D32' }}>{fmtNum(m.engagement)}</div>
                  <div style={{ fontSize: '0.68rem', color: '#999' }}>eng</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Activity Metrics */}
      <div style={{ background: 'white', borderRadius: 16, border: '1px solid #e8eaed', padding: '1.5rem' }}>
        <h3 style={{ fontSize: '0.9rem', fontWeight: 700, color: '#1a1a2e', marginBottom: '1.25rem', fontFamily: 'var(--font-sans)' }}>
          📋 Ringkasan Aktivitas
        </h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '1rem' }}>
          <MiniStat label="Posts Published" value={account.posts_count} icon="📝" />
          <MiniStat label="Total Likes" value={account.likes} icon="❤️" />
          <MiniStat label="Total Comments" value={account.comments} icon="💬" />
          <MiniStat label="Total Saves" value={account.saves} icon="🔖" />
          <MiniStat label="Total Shares" value={account.shares} icon="📤" />
          <MiniStat label="Impressions" value={account.impressions} icon="👁" />
        </div>
      </div>
    </div>
  );
}

// ─── Content Tab ──────────────────────────────────────────────────────────────
function ContentTab({
  media, loading, error, reelsMedia, feedMedia,
}: {
  media: MediaItem[];
  loading: boolean;
  error: string | null;
  reelsMedia: MediaItem[];
  feedMedia: MediaItem[];
}) {
  const [sortBy, setSortBy] = useState<'engagement' | 'reach' | 'likes' | 'saves' | 'views' | 'timestamp'>('engagement');
  const [filterType, setFilterType] = useState<'all' | 'REELS' | 'FEED'>('all');

  const filtered = media.filter(m => filterType === 'all' || m.media_product_type === filterType);
  const sorted = [...filtered].sort((a, b) => {
    if (sortBy === 'timestamp') return new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime();
    return (b as any)[sortBy] - (a as any)[sortBy];
  });

  if (loading) return <div style={{ textAlign: 'center', padding: '3rem', color: '#999' }}>⏳ Loading media data...</div>;
  if (error) return <div style={{ background: '#ffebee', border: '1px solid #ef9a9a', borderRadius: 12, padding: '1rem', color: '#C62828' }}>⚠️ {error}</div>;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      {/* Summary Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1rem' }}>
        <div style={{ background: 'white', borderRadius: 12, border: '1px solid #e8eaed', padding: '1.25rem', textAlign: 'center' }}>
          <div style={{ fontSize: '2rem', fontWeight: 800, color: '#9C27B0', fontFamily: 'var(--font-sans)' }}>{reelsMedia.length}</div>
          <div style={{ fontSize: '0.8rem', color: '#757575', marginTop: '0.25rem' }}>Reels</div>
          {reelsMedia.length > 0 && (
            <div style={{ fontSize: '0.72rem', color: '#999', marginTop: '0.35rem' }}>
              Avg ER: {(reelsMedia.reduce((a, b) => a + b.engagement_rate, 0) / reelsMedia.length).toFixed(1)}%
            </div>
          )}
        </div>
        <div style={{ background: 'white', borderRadius: 12, border: '1px solid #e8eaed', padding: '1.25rem', textAlign: 'center' }}>
          <div style={{ fontSize: '2rem', fontWeight: 800, color: '#1565C0', fontFamily: 'var(--font-sans)' }}>{feedMedia.length}</div>
          <div style={{ fontSize: '0.8rem', color: '#757575', marginTop: '0.25rem' }}>Feed Posts</div>
          {feedMedia.length > 0 && (
            <div style={{ fontSize: '0.72rem', color: '#999', marginTop: '0.35rem' }}>
              Avg ER: {(feedMedia.reduce((a, b) => a + b.engagement_rate, 0) / feedMedia.length).toFixed(1)}%
            </div>
          )}
        </div>
        <div style={{ background: 'white', borderRadius: 12, border: '1px solid #e8eaed', padding: '1.25rem', textAlign: 'center' }}>
          <div style={{ fontSize: '2rem', fontWeight: 800, color: '#2E7D32', fontFamily: 'var(--font-sans)' }}>{media.length}</div>
          <div style={{ fontSize: '0.8rem', color: '#757575', marginTop: '0.25rem' }}>Total Posts</div>
          {media.length > 0 && (
            <div style={{ fontSize: '0.72rem', color: '#999', marginTop: '0.35rem' }}>
              Overall Avg ER: {(media.reduce((a, b) => a + b.engagement_rate, 0) / media.length).toFixed(1)}%
            </div>
          )}
        </div>
      </div>

      {/* Filters */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', gap: '0.35rem', background: '#f5f5f5', borderRadius: 8, padding: '0.25rem' }}>
          {[
            { key: 'all', label: 'Semua' },
            { key: 'REELS', label: '📹 Reels' },
            { key: 'FEED', label: '🖼️ Feed' },
          ].map(f => (
            <button
              key={f.key}
              onClick={() => setFilterType(f.key as any)}
              style={{
                padding: '0.4rem 0.85rem',
                border: 'none',
                borderRadius: 6,
                background: filterType === f.key ? 'white' : 'transparent',
                boxShadow: filterType === f.key ? '0 1px 3px rgba(0,0,0,0.1)' : 'none',
                fontSize: '0.8rem',
                fontWeight: filterType === f.key ? 600 : 400,
                color: filterType === f.key ? '#333' : '#888',
                cursor: 'pointer',
              }}
            >
              {f.label}
            </button>
          ))}
        </div>
        <select
          value={sortBy}
          onChange={e => setSortBy(e.target.value as any)}
          style={{ padding: '0.4rem 0.85rem', borderRadius: 8, border: '1.5px solid #e8eaed', fontSize: '0.8rem', width: 'auto' }}
        >
          <option value="engagement">Sort: Engagement</option>
          <option value="views">Sort: Views</option>
          <option value="reach">Sort: Reach</option>
          <option value="likes">Sort: Likes</option>
          <option value="saves">Sort: Saves</option>
          <option value="timestamp">Sort: Terbaru</option>
        </select>
        <span style={{ fontSize: '0.75rem', color: '#999' }}>{sorted.length} posts</span>
      </div>

      {/* Content Table */}
      <div style={{ background: 'white', borderRadius: 16, border: '1px solid #e8eaed', overflow: 'hidden' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.82rem' }}>
          <thead>
            <tr style={{ background: '#fafafa', borderBottom: '1px solid #e8eaed' }}>
              <th style={{ padding: '0.85rem 1rem', textAlign: 'left', fontWeight: 700, color: '#555', fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>#</th>
              <th style={{ padding: '0.85rem 1rem', textAlign: 'left', fontWeight: 700, color: '#555', fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Post</th>
              <th style={{ padding: '0.85rem 1rem', textAlign: 'left', fontWeight: 700, color: '#555', fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Type</th>
              <th style={{ padding: '0.85rem 0.5rem', textAlign: 'center', fontWeight: 700, color: '#555', fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>👁 Views</th>
              <th style={{ padding: '0.85rem 0.5rem', textAlign: 'center', fontWeight: 700, color: '#555', fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>❤️</th>
              <th style={{ padding: '0.85rem 0.5rem', textAlign: 'center', fontWeight: 700, color: '#555', fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>💬</th>
              <th style={{ padding: '0.85rem 0.5rem', textAlign: 'center', fontWeight: 700, color: '#555', fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>🔖</th>
              <th style={{ padding: '0.85rem 0.5rem', textAlign: 'center', fontWeight: 700, color: '#555', fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>📤</th>
              <th style={{ padding: '0.85rem 0.5rem', textAlign: 'center', fontWeight: 700, color: '#555', fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Reach</th>
              <th style={{ padding: '0.85rem 0.5rem', textAlign: 'center', fontWeight: 700, color: '#555', fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>ER</th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((m, i) => (
              <tr key={m.id} style={{ borderBottom: '1px solid #f5f5f5', transition: 'background 0.15s' }} onMouseEnter={e => (e.currentTarget.style.background = '#fafffe')} onMouseLeave={e => (e.currentTarget.style.background = '')}>
                <td style={{ padding: '0.75rem 1rem', color: '#bbb', fontWeight: 700 }}>{i + 1}</td>
                <td style={{ padding: '0.75rem 1rem', maxWidth: 280 }}>
                  <a href={m.permalink} target="_blank" rel="noopener" style={{ color: '#333', textDecoration: 'none', display: 'block' }}>
                    <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontWeight: 500 }}>
                      {m.caption || '(No caption)'}
                    </div>
                    <div style={{ fontSize: '0.7rem', color: '#bbb', marginTop: '0.2rem' }}>{fmtDateShort(m.timestamp)}</div>
                  </a>
                </td>
                <td style={{ padding: '0.75rem 1rem' }}>
                  <span style={{
                    background: m.media_product_type === 'REELS' ? '#f3e5f5' : '#e3f2fd',
                    color: m.media_product_type === 'REELS' ? '#9C27B0' : '#1565C0',
                    padding: '0.2rem 0.5rem',
                    borderRadius: 4,
                    fontSize: '0.7rem',
                    fontWeight: 700,
                  }}>
                    {m.media_product_type}
                  </span>
                </td>
                <td style={{ padding: '0.75rem 0.5rem', textAlign: 'center', fontWeight: 600, color: '#1565C0' }}>{m.is_collab ? <span style={{ fontSize: '0.65rem', color: '#888', fontStyle: 'italic' }}>Collab</span> : m.views > 0 ? fmtNum(m.views) : '–'}</td>
                <td style={{ padding: '0.75rem 0.5rem', textAlign: 'center', fontWeight: 600 }}>{m.likes}</td>
                <td style={{ padding: '0.75rem 0.5rem', textAlign: 'center', fontWeight: 600 }}>{m.comments}</td>
                <td style={{ padding: '0.75rem 0.5rem', textAlign: 'center', fontWeight: 600, color: '#F57C00' }}>{m.saves}</td>
                <td style={{ padding: '0.75rem 0.5rem', textAlign: 'center', fontWeight: 600, color: '#6A1B9A' }}>{m.shares}</td>
                <td style={{ padding: '0.75rem 0.5rem', textAlign: 'center' }}>{fmtNum(m.reach)}</td>
                <td style={{ padding: '0.75rem 0.5rem', textAlign: 'center' }}>
                  <span style={{ fontWeight: 700, color: getERColor(m.engagement_rate) }}>
                    {m.engagement_rate}%
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {sorted.length === 0 && (
          <div style={{ textAlign: 'center', padding: '2rem', color: '#999' }}>Tidak ada data media.</div>
        )}
      </div>
    </div>
  );
}

// ─── Insights Tab ─────────────────────────────────────────────────────────────
function InsightsTab({
  account, media, totalEngagement, avgEngPerPost,
}: {
  account: AccountData;
  media: MediaItem[];
  totalEngagement: number;
  avgEngPerPost: number;
}) {
  // Generate strategic insights based on data
  const er = account.engagement_rate;
  const saveRatio = totalEngagement > 0 ? (account.saves / totalEngagement) * 100 : 0;
  const shareRatio = totalEngagement > 0 ? (account.shares / totalEngagement) * 100 : 0;
  const commentRatio = totalEngagement > 0 ? (account.comments / totalEngagement) * 100 : 0;
  const reelsCount = media.filter(m => m.media_product_type === 'REELS').length;
  const feedCount = media.filter(m => m.media_product_type === 'FEED').length;
  const reelsPct = media.length > 0 ? (reelsCount / media.length) * 100 : 0;

  // Top performing content analysis
  const sortedMedia = [...media].sort((a, b) => b.engagement - a.engagement);
  const topPost = sortedMedia[0];
  const worstPost = sortedMedia[sortedMedia.length - 1];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      {/* SWOT Analysis */}
      <div style={{ background: 'white', borderRadius: 16, border: '1px solid #e8eaed', padding: '1.5rem 2rem' }}>
        <h3 style={{ fontSize: '1rem', fontWeight: 700, color: '#1a1a2e', marginBottom: '1.25rem', fontFamily: 'var(--font-sans)' }}>
          🎯 SWOT Analysis — Instagram @{account.username}
        </h3>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
          <SWOTCard
            type="strength"
            title="Strengths"
            icon="💪"
            items={[
              er >= 3 ? `Engagement rate ${er}% di atas rata-rata industri` : null,
              saveRatio > 10 ? `Save ratio tinggi (${saveRatio.toFixed(0)}%) — konten punya nilai simpan` : null,
              account.posts_count > 5 ? `Konsistensi posting (${account.posts_count} posts periode ini)` : null,
              commentRatio > 15 ? `Diskusi aktif dari audiens (${commentRatio.toFixed(0)}% engagement dari comments)` : null,
              'Brand finance niche yang jelas dan terfokus',
            ].filter(Boolean) as string[]}
          />
          <SWOTCard
            type="weakness"
            title="Weaknesses"
            icon="⚠️"
            items={[
              er < 3 ? `Engagement rate ${er}% masih di bawah target 3%` : null,
              account.total_reach < account.followers ? `Reach (${fmtNum(account.total_reach)}) lebih rendah dari follower count — banyak followers tidak melihat konten` : null,
              shareRatio < 5 ? `Share rate rendah (${shareRatio.toFixed(1)}%) — konten kurang viral-worthy` : null,
              account.followers < 1000 ? `Base followers masih kecil (${account.followers}) — perlu growth strategy` : null,
              reelsPct < 40 ? `Kurang Reels (${reelsPct.toFixed(0)}%) — algoritma prioritaskan video` : null,
            ].filter(Boolean) as string[]}
          />
          <SWOTCard
            type="opportunity"
            title="Opportunities"
            icon="🚀"
            items={[
              'Pasar fintech Indonesia berkembang pesat — banyak audiens baru yang butuh edukasi keuangan',
              reelsPct < 60 ? 'Tingkatkan produksi Reels — reach organik 2-3x lebih tinggi dari feed' : null,
              saveRatio > 8 ? 'Konten edukatif terbukti di-save — buat series tips berkala' : null,
              'Kolaborasi dengan micro-influencer finance untuk cross-promotion',
              'Manfaatkan trending audio & format untuk boost discoverability',
            ].filter(Boolean) as string[]}
          />
          <SWOTCard
            type="threat"
            title="Threats"
            icon="⚡"
            items={[
              'Kompetitor fintech (Blu, Jago, Bibit) aktif di Instagram dengan budget besar',
              'Perubahan algoritma Instagram yang lebih prioritaskan paid reach',
              'Audiens fatigue terhadap konten keuangan generic — harus diferensiasi',
              'Risiko token API expired yang mengganggu monitoring',
            ]}
          />
        </div>
      </div>

      {/* Strategic Recommendations */}
      <div style={{ background: 'white', borderRadius: 16, border: '1px solid #e8eaed', padding: '1.5rem 2rem' }}>
        <h3 style={{ fontSize: '1rem', fontWeight: 700, color: '#1a1a2e', marginBottom: '1.25rem', fontFamily: 'var(--font-sans)' }}>
          📋 Rekomendasi Strategis
        </h3>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
          <RecommendationItem
            priority="HIGH"
            title="Tingkatkan Produksi Reels"
            description="Algoritma Instagram memberi 2-3x lebih banyak reach untuk Reels. Target: 4-5 Reels/minggu dengan hook kuat di 3 detik pertama."
            impact="Reach +50-100%"
          />
          <RecommendationItem
            priority="HIGH"
            title="Buat Konten Save-Worthy"
            description="Carousel tips, checklist keuangan, infographic — format yang mendorong save. Saves = sinyal kuat ke algoritma."
            impact="Engagement +30%"
          />
          <RecommendationItem
            priority="MEDIUM"
            title="Optimasi Posting Time"
            description="Analisis waktu posting terbaik berdasarkan data. Tes posting di 07:00-08:00 (pagi) dan 19:00-21:00 (malam)."
            impact="Reach +15-25%"
          />
          <RecommendationItem
            priority="MEDIUM"
            title="Series Content Format"
            description={`Buat series mingguan (contoh: "Money Monday", "Tip Rabu") untuk membangun habit audiens.`}
            impact="Retention +20%"
          />
          <RecommendationItem
            priority="LOW"
            title="Engage di Comments dalam 30 menit"
            description="Respons comments dalam 30 menit pertama posting meningkatkan reach karena algoritma membaca aktivitas awal."
            impact="Engagement +10%"
          />
        </div>
      </div>

      {/* Performance Comparison */}
      {topPost && worstPost && topPost.id !== worstPost.id && (
        <div style={{ background: 'white', borderRadius: 16, border: '1px solid #e8eaed', padding: '1.5rem 2rem' }}>
          <h3 style={{ fontSize: '1rem', fontWeight: 700, color: '#1a1a2e', marginBottom: '1.25rem', fontFamily: 'var(--font-sans)' }}>
            🔬 Content Performance Analysis
          </h3>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
            <div style={{ background: '#e8f5e9', borderRadius: 12, padding: '1.25rem', border: '1px solid #A5D6A7' }}>
              <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#2E7D32', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.5rem' }}>🏆 Best Performer</div>
              <div style={{ fontSize: '0.85rem', color: '#333', marginBottom: '0.5rem', lineHeight: 1.4 }}>
                {topPost.caption || '(No caption)'}
              </div>
              <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', fontSize: '0.78rem' }}>
                <span>❤️ {topPost.likes}</span>
                <span>💬 {topPost.comments}</span>
                <span>🔖 {topPost.saves}</span>
                <span>📤 {topPost.shares}</span>
                <span style={{ fontWeight: 700, color: '#2E7D32' }}>ER: {topPost.engagement_rate}%</span>
              </div>
            </div>
            <div style={{ background: '#fff3e0', borderRadius: 12, padding: '1.25rem', border: '1px solid #FFE082' }}>
              <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#E65100', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.5rem' }}>📉 Needs Improvement</div>
              <div style={{ fontSize: '0.85rem', color: '#333', marginBottom: '0.5rem', lineHeight: 1.4 }}>
                {worstPost.caption || '(No caption)'}
              </div>
              <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', fontSize: '0.78rem' }}>
                <span>❤️ {worstPost.likes}</span>
                <span>💬 {worstPost.comments}</span>
                <span>🔖 {worstPost.saves}</span>
                <span>📤 {worstPost.shares}</span>
                <span style={{ fontWeight: 700, color: '#E65100' }}>ER: {worstPost.engagement_rate}%</span>
              </div>
            </div>
          </div>
          <div style={{ marginTop: '1rem', padding: '1rem', background: '#f8f9fa', borderRadius: 10, fontSize: '0.82rem', color: '#555', lineHeight: 1.6 }}>
            <strong style={{ color: '#1a1a2e' }}>Analisis Pola:</strong>{' '}
            Konten dengan performa terbaik cenderung memiliki hook yang kuat di kalimat pertama, format visual yang jelas, dan CTA yang mendorong interaksi.
            Pelajari elemen dari top performer dan replikasikan formula-nya di konten berikutnya.
          </div>
        </div>
      )}

      {/* Growth Funnel */}
      <div style={{ background: 'white', borderRadius: 16, border: '1px solid #e8eaed', padding: '1.5rem 2rem' }}>
        <h3 style={{ fontSize: '1rem', fontWeight: 700, color: '#1a1a2e', marginBottom: '1.25rem', fontFamily: 'var(--font-sans)' }}>
          🔄 Growth Funnel
        </h3>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
          <FunnelRow label="Impressions" value={account.impressions} maxVal={Math.max(account.impressions, account.total_reach, totalEngagement, account.profile_visits)} color="#90CAF9" />
          <FunnelRow label="Reach" value={account.total_reach} maxVal={Math.max(account.impressions, account.total_reach, totalEngagement, account.profile_visits)} color="#4CAF50" />
          <FunnelRow label="Engagement" value={totalEngagement} maxVal={Math.max(account.impressions, account.total_reach, totalEngagement, account.profile_visits)} color="#FF9800" />
          <FunnelRow label="Profile Visits" value={account.profile_visits} maxVal={Math.max(account.impressions, account.total_reach, totalEngagement, account.profile_visits)} color="#9C27B0" />
          <FunnelRow label="Link Clicks" value={account.link_clicks} maxVal={Math.max(account.impressions, account.total_reach, totalEngagement, account.profile_visits)} color="#E1306C" />
        </div>
        <div style={{ marginTop: '1rem', fontSize: '0.78rem', color: '#999' }}>
          Conversion: Reach → Engagement = {account.total_reach > 0 ? ((totalEngagement / account.total_reach) * 100).toFixed(1) : 0}% | 
          Profile Visit → Click = {account.profile_visits > 0 ? ((account.link_clicks / account.profile_visits) * 100).toFixed(1) : 0}%
        </div>
      </div>
    </div>
  );
}

// ─── Sub Components ───────────────────────────────────────────────────────────
function KPICard({ icon, label, value, color, sub }: { icon: string; label: string; value: string; color: string; sub?: string }) {
  return (
    <div style={{ background: 'white', borderRadius: 14, border: '1px solid #e8eaed', padding: '1.25rem 1.5rem', display: 'flex', flexDirection: 'column', gap: '0.25rem', transition: 'transform 0.15s, box-shadow 0.15s' }}>
      <div style={{ fontSize: '0.75rem', color: '#999', fontWeight: 500 }}>{icon} {label}</div>
      <div style={{ fontSize: '1.6rem', fontWeight: 800, color, fontFamily: 'var(--font-sans)', lineHeight: 1.2 }}>{value}</div>
      {sub && <div style={{ fontSize: '0.72rem', color: '#bbb' }}>{sub}</div>}
    </div>
  );
}

function EngBar({ label, value, pct, color }: { label: string; value: number; pct: number; color: string }) {
  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.3rem' }}>
        <span style={{ fontSize: '0.82rem', color: '#555' }}>{label}</span>
        <span style={{ fontSize: '0.82rem', fontWeight: 700, color }}>{fmtNum(value)} ({pct}%)</span>
      </div>
      <div style={{ background: '#f0f0f0', borderRadius: 999, height: 8, overflow: 'hidden' }}>
        <div style={{ background: color, borderRadius: 999, height: 8, width: `${pct}%`, transition: 'width 0.6s ease' }} />
      </div>
    </div>
  );
}

function ContentMixRow({ label, count, total, color }: { label: string; count: number; total: number; color: string }) {
  const pct = total > 0 ? Math.round((count / total) * 100) : 0;
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
      <span style={{ fontSize: '0.82rem', minWidth: 100 }}>{label}</span>
      <div style={{ flex: 1, background: '#f0f0f0', borderRadius: 999, height: 8, overflow: 'hidden' }}>
        <div style={{ background: color, borderRadius: 999, height: 8, width: `${pct}%` }} />
      </div>
      <span style={{ fontSize: '0.78rem', fontWeight: 700, color, minWidth: 50, textAlign: 'right' }}>{count} ({pct}%)</span>
    </div>
  );
}

function MiniStat({ label, value, icon }: { label: string; value: number; icon: string }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0.75rem', background: '#fafafa', borderRadius: 10 }}>
      <span style={{ fontSize: '1.2rem' }}>{icon}</span>
      <div>
        <div style={{ fontSize: '1.1rem', fontWeight: 700, color: '#1a1a2e', fontFamily: 'var(--font-sans)' }}>{fmtNum(value)}</div>
        <div style={{ fontSize: '0.7rem', color: '#999' }}>{label}</div>
      </div>
    </div>
  );
}

function SWOTCard({ type, title, icon, items }: { type: 'strength' | 'weakness' | 'opportunity' | 'threat'; title: string; icon: string; items: string[] }) {
  const colors = {
    strength: { bg: '#e8f5e9', border: '#A5D6A7', title: '#2E7D32' },
    weakness: { bg: '#fff3e0', border: '#FFE082', title: '#E65100' },
    opportunity: { bg: '#e3f2fd', border: '#90CAF9', title: '#1565C0' },
    threat: { bg: '#ffebee', border: '#EF9A9A', title: '#C62828' },
  };
  const c = colors[type];
  return (
    <div style={{ background: c.bg, borderRadius: 12, padding: '1.25rem', border: `1px solid ${c.border}` }}>
      <h4 style={{ fontSize: '0.85rem', fontWeight: 700, color: c.title, marginBottom: '0.75rem', fontFamily: 'var(--font-sans)' }}>
        {icon} {title}
      </h4>
      <ul style={{ margin: 0, paddingLeft: '1.25rem', display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
        {items.map((item, i) => (
          <li key={i} style={{ fontSize: '0.8rem', color: '#333', lineHeight: 1.5 }}>{item}</li>
        ))}
      </ul>
    </div>
  );
}

function RecommendationItem({ priority, title, description, impact }: { priority: 'HIGH' | 'MEDIUM' | 'LOW'; title: string; description: string; impact: string }) {
  const colors = { HIGH: { bg: '#ffebee', color: '#C62828', border: '#EF9A9A' }, MEDIUM: { bg: '#fff3e0', color: '#E65100', border: '#FFE082' }, LOW: { bg: '#f5f5f5', color: '#757575', border: '#e0e0e0' } };
  const c = colors[priority];
  return (
    <div style={{ display: 'flex', gap: '1rem', alignItems: 'flex-start', padding: '1rem', background: '#fafafa', borderRadius: 10, border: '1px solid #f0f0f0' }}>
      <span style={{ background: c.bg, color: c.color, border: `1px solid ${c.border}`, padding: '0.2rem 0.5rem', borderRadius: 4, fontSize: '0.65rem', fontWeight: 800, letterSpacing: '0.05em', flexShrink: 0 }}>
        {priority}
      </span>
      <div style={{ flex: 1 }}>
        <div style={{ fontSize: '0.88rem', fontWeight: 700, color: '#1a1a2e', marginBottom: '0.3rem' }}>{title}</div>
        <div style={{ fontSize: '0.8rem', color: '#555', lineHeight: 1.5 }}>{description}</div>
      </div>
      <span style={{ background: '#e8f5e9', color: '#2E7D32', padding: '0.2rem 0.6rem', borderRadius: 4, fontSize: '0.72rem', fontWeight: 700, flexShrink: 0 }}>
        {impact}
      </span>
    </div>
  );
}

function FunnelRow({ label, value, maxVal, color }: { label: string; value: number; maxVal: number; color: string }) {
  const pct = maxVal > 0 ? Math.max((value / maxVal) * 100, 2) : 0;
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
      <span style={{ fontSize: '0.8rem', color: '#555', minWidth: 110 }}>{label}</span>
      <div style={{ flex: 1, background: '#f5f5f5', borderRadius: 6, height: 28, overflow: 'hidden', position: 'relative' }}>
        <div style={{ background: color, borderRadius: 6, height: 28, width: `${pct}%`, transition: 'width 0.6s ease', display: 'flex', alignItems: 'center', paddingLeft: '0.5rem' }}>
          <span style={{ fontSize: '0.72rem', fontWeight: 700, color: 'white', textShadow: '0 1px 2px rgba(0,0,0,0.2)' }}>
            {fmtNum(value)}
          </span>
        </div>
      </div>
    </div>
  );
}
