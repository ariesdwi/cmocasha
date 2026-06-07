import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import yaml from 'js-yaml';

const ROOT = path.resolve(process.cwd(), '..');
const CONFIG_PATH = path.join(ROOT, 'config.yaml');

// ── Helpers ─────────────────────────────────────────────────
function latestJson(dir: string): any | null {
  if (!fs.existsSync(dir)) return null;
  const files = fs.readdirSync(dir)
    .filter(f => f.endsWith('.json'))
    .map(f => ({ name: f, mtime: fs.statSync(path.join(dir, f)).mtimeMs }))
    .sort((a, b) => b.mtime - a.mtime);
  if (!files.length) return null;
  try {
    return JSON.parse(fs.readFileSync(path.join(dir, files[0].name), 'utf8'));
  } catch { return null; }
}

function readConfig(): any {
  const raw = fs.readFileSync(CONFIG_PATH, 'utf8');
  return yaml.load(raw) as any;
}

function writeConfig(cfg: any): void {
  const out = yaml.dump(cfg, { lineWidth: 120, noRefs: true, quotingType: '"', forceQuotes: false });
  fs.writeFileSync(CONFIG_PATH, out, 'utf8');
}

// ── Gemini API call ─────────────────────────────────────────
async function callGemini(prompt: string): Promise<string> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error('GEMINI_API_KEY not set');

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/openai/chat/completions`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({
        model: 'gemini-2.5-flash',
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          { role: 'user', content: prompt },
        ],
        temperature: 0.8,
        max_tokens: 8192,
        response_format: { type: 'json_object' },
      }),
    }
  );
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Gemini API error ${res.status}: ${errText}`);
  }
  const data = await res.json();
  return data.choices?.[0]?.message?.content || '';
}

// ── System Prompt ───────────────────────────────────────────
const SYSTEM_PROMPT = `Kamu adalah AI CMO (Chief Marketing Officer) untuk Casha — aplikasi keuangan personal berbasis AI untuk pasar Indonesia.

Tugasmu: generate campaign strategy yang lengkap dan actionable dalam format JSON.
Campaign ini berupa series konten harian dengan storytelling karakter fiksi yang menghadapi masalah keuangan nyata.

Output WAJIB dalam format JSON sesuai schema yang diminta. Pastikan output valid JSON tanpa markdown formatting.`;

// ── Build Prompt ────────────────────────────────────────────
function buildGeneratePrompt(params: any): string {
  const {
    theme, duration_days, character_name, character_income,
    character_status, character_problem, character_goal,
    features, hook_ideas, content_format, notes,
  } = params;

  const featuresList = (features || []).join(', ');
  const durationLabel = duration_days <= 7 ? `${duration_days} hari (detail per hari)` : `${duration_days} hari (kelompokkan per minggu)`;

  return `
Generate campaign strategy untuk Casha dengan parameter berikut:

TEMA CAMPAIGN: ${theme}
DURASI: ${durationLabel}
FORMAT KONTEN: ${content_format || 'carousel'}

KARAKTER:
- Nama: ${character_name || 'John'}
- Income: Rp${(character_income || 7000000).toLocaleString('id-ID')}/bulan
- Status: ${character_status || 'pegawai kantoran'}
- Problem: ${character_problem || 'gaji habis sebelum akhir bulan'}
- Goal: ${character_goal || 'hidup aman, bayar cicilan, tetap jajan, mulai nabung'}

FITUR CASHA YANG DI-HIGHLIGHT: ${featuresList || 'Chat AI, Safe Spend Today, Liabilities, Budget Recommendation, What If, Dashboard, Widget'}

${hook_ideas ? `IDE HOOK DARI USER:\n${hook_ideas}\n` : ''}
${notes ? `CATATAN TAMBAHAN:\n${notes}\n` : ''}

Hasilkan dalam format JSON berikut (WAJIB valid JSON):
{
  "title": "Judul campaign lengkap (contoh: 7 Hari Hidup dengan Gaji 7 Juta Pakai Casha)",
  "hook_options": ["3 opsi hook/tagline series yang catchy"],
  "character": {
    "name": "nama karakter",
    "income": angka_income,
    "status": "status",
    "problem": "masalah utama",
    "goal": "tujuan"
  },
  "budget_simulation": {
    "kategori_1": angka,
    "kategori_2": angka,
    "total": angka_total
  },
  "content_structure": ["5 langkah struktur konten per episode"],
  "episode_duration": "durasi per konten (contoh: 30-45 detik)",
  "day_plan": {
    "day_1": "Deskripsi hari 1 + fitur yang dipakai",
    "day_2": "...",
    "day_N": "..."
  },
  "casha_features_map": ["Fitur: deskripsi singkat penggunaan"],
  "example_scripts": [
    {
      "day": 1,
      "title": "Judul episode",
      "script": "Script lengkap 8-12 kalimat mengikuti struktur storytelling"
    },
    {
      "day": 2,
      "title": "...",
      "script": "..."
    },
    {
      "day": 3,
      "title": "...",
      "script": "..."
    }
  ],
  "strategy_note": "Catatan strategi (validasi dulu N hari, lalu scale)"
}

RULES:
- Budget simulation WAJIB breakdown realistis yang totalnya = income karakter
- Day plan harus ${duration_days <= 7 ? `${duration_days} entries (day_1 sampai day_${duration_days})` : `dikelompokkan per minggu (week_1 sampai week_${Math.ceil(duration_days / 7)}), masing-masing dengan tema + 7 hari`}
- Example scripts WAJIB 3 buah, masing-masing 8-12 kalimat
- Setiap script WAJIB tutup dengan: "Casha — bantu kamu ambil keputusan keuangan setiap hari."
- Bahasa Indonesia casual, relatable, Gen-Z/millennial friendly
`;
}

// ── GET: Baca config campaign + latest strategy ─────────────
export async function GET() {
  try {
    const config = readConfig();
    const campaignSeries = config?.brand?.campaign_series || null;
    const strategy = latestJson(path.join(ROOT, 'data', 'strategies'));
    return NextResponse.json({ campaignSeries, strategy });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}

// ── POST: Generate or Apply campaign ────────────────────────
export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { action } = body;

    // ── Generate campaign recommendation ──
    if (action === 'generate') {
      const prompt = buildGeneratePrompt(body);
      const raw = await callGemini(prompt);
      // Parse JSON (strip possible markdown fences)
      const cleaned = raw.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
      const recommendation = JSON.parse(cleaned);
      return NextResponse.json({ success: true, recommendation });
    }

    // ── Apply recommendation to config.yaml ──
    if (action === 'apply') {
      const { recommendation } = body;
      if (!recommendation) return NextResponse.json({ error: 'recommendation required' }, { status: 400 });

      const config = readConfig();
      if (!config.brand) config.brand = {};

      // Build series key from title
      const title: string = recommendation.title || 'Campaign';
      const seriesKey = title
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, '')
        .replace(/\s+/g, '_')
        .slice(0, 50);

      // Build day_plan as week_1_setup style
      const dayPlan = recommendation.day_plan || {};

      // Build series entry
      const seriesEntry: any = {
        title,
        hook_options: recommendation.hook_options || [],
        character: recommendation.character || {},
        budget_simulation: recommendation.budget_simulation || {},
        content_structure: recommendation.content_structure || [],
        episode_duration: recommendation.episode_duration || '30-45 detik',
        week_1_setup: dayPlan,
        casha_features_map: recommendation.casha_features_map || [],
      };

      // Write to config
      if (!config.brand.campaign_series) config.brand.campaign_series = {};
      config.brand.campaign_series.active = seriesKey;
      if (!config.brand.campaign_series.series) config.brand.campaign_series.series = {};
      config.brand.campaign_series.series[seriesKey] = seriesEntry;

      // Write example scripts
      const scripts = recommendation.example_scripts || [];
      scripts.forEach((s: any, i: number) => {
        const key = `example_script_day${s.day || i + 1}`;
        config.brand.campaign_series[key] = `**${s.title}**\n${s.script}`;
      });

      // Strategy note
      if (recommendation.strategy_note) {
        config.brand.campaign_series.strategy_note = recommendation.strategy_note;
      }

      writeConfig(config);

      return NextResponse.json({ success: true, seriesKey });
    }

    return NextResponse.json({ error: 'Invalid action. Use "generate" or "apply".' }, { status: 400 });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
