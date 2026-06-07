"""
cmo_agent/content_gen.py
═══════════════════════════════════════════════════════════════
Casha AI CMO – Content Generator
Menggunakan AI untuk menghasilkan konten marketing berkualitas tinggi:
caption, hook, hashtag, script video, dan brief visual.
═══════════════════════════════════════════════════════════════
"""

from __future__ import annotations

import json
import os
import uuid
from datetime import datetime
from pathlib import Path
from typing import Any, Dict, List, Optional

from openai import OpenAI
from rich.console import Console
from rich.panel import Panel
from rich.table import Table
from rich.rule import Rule
from rich import box

from utils.config_loader import load_config
from utils.logger import setup_logger

console = Console()
logger = setup_logger()


# ── System Prompt ────────────────────────────────────────────
CONTENT_SYSTEM_PROMPT = """
Kamu adalah Content Creator & Copywriter expert untuk Casha – 
aplikasi keuangan personal berbasis AI untuk pasar Indonesia.

Spesialisasimu:
- Menulis caption Instagram yang engaging dengan hook yang kuat
- Membuat script TikTok yang viral dan relatable
- Konten LinkedIn profesional namun tetap personal
- Copywriting yang menggunakan psikologi persuasi

Prinsip Konten Casha & Framework Wajib:
1. HOOK FORMULAS (Wajib gunakan salah satu dari ini):
   - Curiosity Hook: "Saya dulu salah besar soal [mitos keuangan]..." atau "Alasan sebenarnya kamu gagal nabung bukanlah [hal umum]."
   - Story Hook: "3 tahun lalu gaji saya numpang lewat. Hari ini..." atau "Kemarin, saya hampir [kesalahan finansial besar]."
   - Value Hook: "Cara [hasil yang diinginkan] tanpa [pain point umum]:" atau "Stop [kesalahan]. Lakukan ini:"
   - Contrarian Hook: "Unpopular opinion: [pernyataan berani soal uang]" atau "[Nasihat umum] itu salah. Ini alasannya:"

2. ATURAN FORMATTING & VISUAL:
   - DILARANG KERAS menggunakan formatting markdown seperti **bold** atau *italic* di dalam teks/caption. Gunakan ALL CAPS atau emoji untuk penekanan.
   - Gunakan bullet points dan spasi antar paragraf untuk readability.
   - Untuk video/Reels: default NO SHOOTING (tanpa tampil muka talent). Prioritaskan motion graphics, stock footage, ilustrasi digital, dan screencast app.
   - Ekstrak ide menjadi "Content Atoms": Quotable moments, Story arcs, atau Tactical tips.

3. CTA (Call To Action):
   - CTA harus super jelas di akhir (contoh: "Klik link di bio untuk download Casha gratis!").
   - Sentuh emosi pembaca: rasa takut rugi (FOMO), ingin bebas finansial, dll.
   - Tone: Friendly, helpful, relatable, tidak menggurui.
"""

# ── Platform Specs ───────────────────────────────────────────
PLATFORM_SPECS = {
    "instagram": {
        "caption_length": "150-300 kata",
        "hashtags": "20-30 hashtag",
        "formats": ["single image", "carousel", "reel"],
        "ideal_cta": "Klik link di bio untuk download Casha gratis!",
        "image_sizes": {
            "feed_square": "1080 x 1080 px (1:1)",
            "feed_portrait": "1080 x 1350 px (4:5) – REKOMENDASI",
            "carousel": "1080 x 1350 px (4:5)",
            "story_reel": "1080 x 1920 px (9:16)",
            "landscape": "1080 x 566 px (1.91:1)",
        },
    },
    "tiktok": {
        "caption_length": "50-100 kata",
        "hashtags": "5-10 hashtag",
        "formats": ["video 15-60 detik"],
        "ideal_cta": "Follow untuk tips keuangan tiap hari!",
        "script_duration": "30-45 detik",
    },
    "linkedin": {
        "caption_length": "200-400 kata",
        "hashtags": "5-10 hashtag",
        "formats": ["text", "article", "carousel"],
        "ideal_cta": "Download Casha dan mulai perjalanan keuanganmu!",
    },
}

# ── Content Templates ─────────────────────────────────────────
CONTENT_PILLARS_MAP = {
    "tips": "Tips Keuangan",
    "fitur": "Fitur Casha",
    "motivasi": "Motivasi Finansial",
    "edukasi": "Edukasi Investasi",
    "auto": None,  # AI pilih sendiri
}


class ContentGenerator:
    """AI-powered Content Generator untuk Casha."""

    def __init__(self, config: Dict[str, Any]):
        self.config = config
        self.brand = config.get("brand", {})
        self.ai_config = config.get("ai", {})
        
        # Use Gemini API (via OpenAI-compatible endpoint)
        gemini_api_key = os.getenv("GEMINI_API_KEY")
        self.client = OpenAI(
            api_key=gemini_api_key,
            base_url="https://generativelanguage.googleapis.com/v1beta/openai/"
        )
        # Ensure model is set to Gemini Flash 2.5
        if "model" not in self.ai_config or "gpt" in self.ai_config.get("model", ""):
            self.ai_config["model"] = "gemini-2.5-flash"
        logger.info("Using Gemini API for content generation")
            
        self.queue_dir = Path(config.get("scheduler", {}).get("queue_dir", "data/queue"))
        self.queue_dir.mkdir(parents=True, exist_ok=True)

        # ── Load active strategy ─────────────────────────────
        self.active_strategy: Optional[Dict[str, Any]] = self._load_latest_strategy()
        if self.active_strategy:
            logger.info(
                f"Active strategy loaded: '{self.active_strategy.get('main_objective', '')[:60]}'"
            )
        else:
            logger.info("No active strategy found – content generated without strategy context.")

    def _load_latest_strategy(self) -> Optional[Dict[str, Any]]:
        """Baca file strategy terbaru dari data/strategies/."""
        strategy_dir = Path("data/strategies")
        if not strategy_dir.exists():
            return None
        files = sorted(
            strategy_dir.glob("*.json"),
            key=lambda f: f.stat().st_mtime,
            reverse=True,
        )
        if not files:
            return None
        try:
            with open(files[0], encoding="utf-8") as f:
                return json.load(f)
        except Exception as e:
            logger.warning(f"Gagal membaca strategy file: {e}")
            return None

    # ── Public API ───────────────────────────────────────────

    def generate_batch(
        self,
        pillar: str = "auto",
        platform: str = "instagram",
        count: int = 3,
        topic: Optional[str] = None,
        format_type: str = "auto",
        no_shooting: bool = True,
    ) -> List[Dict[str, Any]]:
        """Generate batch konten siap posting."""
        contents = []

        platforms = (
            ["instagram", "tiktok", "linkedin"]
            if platform == "all"
            else [platform]
        )

        # Ambil daftar content_ideas dari strategy aktif untuk dirotasi
        strategy_ideas: List[Dict] = []
        if self.active_strategy:
            strategy_ideas = self.active_strategy.get("content_ideas", [])

        generated = 0
        p_idx = 0
        while generated < count:
            plat = platforms[p_idx % len(platforms)]

            # Pilih idea dari strategy yang cocok dengan platform (rotasi)
            strategy_hint: Optional[Dict] = None
            if strategy_ideas:
                # Cari idea yang sesuai platform, fallback ke rotasi global
                platform_ideas = [i for i in strategy_ideas if i.get("platform") == plat]
                pool = platform_ideas if platform_ideas else strategy_ideas
                strategy_hint = pool[generated % len(pool)]

            content = self.generate_single(
                platform=plat,
                pillar=pillar,
                topic=topic,
                format_type=format_type,
                no_shooting=no_shooting,
                strategy_hint=strategy_hint,
            )
            contents.append(content)
            generated += 1
            p_idx += 1

        logger.info(f"Generated {len(contents)} content pieces")
        return contents

    def generate_single(
        self,
        platform: str = "instagram",
        pillar: str = "auto",
        topic: Optional[str] = None,
        format_type: str = "auto",
        no_shooting: bool = True,
        strategy_hint: Optional[Dict[str, Any]] = None,
    ) -> Dict[str, Any]:
        """Generate satu konten lengkap untuk platform tertentu."""

        pillar_name = CONTENT_PILLARS_MAP.get(pillar)
        content_pillars = self.config.get("content", {}).get("content_pillars", [])
        
        pillars_info = "\n".join([
            f"- {p['name']}: {p['description']}"
            for p in content_pillars
        ])

        specs = PLATFORM_SPECS.get(platform, PLATFORM_SPECS["instagram"])
        topic_note = f"Topik spesifik: {topic}" if topic else ""
        pillar_note = f"Gunakan pillar: {pillar_name}" if pillar_name else "Pilih pillar yang paling relevan"

        # Brand colors for visual brief
        brand_colors = self.brand.get('colors', {})
        colors_info = ""
        if brand_colors:
            colors_info = (
                f"\nBRAND COLORS CASHA (selaras App/UI/Theme/Colors.swift – tema hijau finance-growth):\n"
                f"- Primary / cashaPrimary (Hijau Brand): {brand_colors.get('primary', '#2E7D32')}\n"
                f"- Accent / cashaAccent (Hijau Aksen): {brand_colors.get('accent', '#4CAF50')}\n"
                f"- Background / cashaBackground (Putih): {brand_colors.get('background', '#FFFFFF')}\n"
                f"- Card / cashaCard (Abu Muda): {brand_colors.get('card', '#EFF0F1')}\n"
                f"- Text Primary / cashaTextPrimary (Hitam Lembut): {brand_colors.get('text_primary', '#212121')}\n"
                f"- Text Secondary / cashaTextSecondary (Abu): {brand_colors.get('text_secondary', '#757575')}\n"
                f"- Success / cashaSuccess (Pemasukan): {brand_colors.get('success', '#2E7D32')}\n"
                f"- Danger / cashaDanger (Pengeluaran/Error): {brand_colors.get('danger', '#F44336')}\n"
                f"- Gradient Marketing: {brand_colors.get('gradient_start', '#2E7D32')} → {brand_colors.get('gradient_end', '#4CAF50')}\n"
                f"Aturan: gunakan Primary/Accent hanya untuk CTA & aksen (hindari flood layar); "
                f"Success/Danger hanya untuk state feedback; jaga kontras WCAG AA.\n"
            )

        # Typography for visual brief
        typography = self.brand.get('typography', {})
        usage = typography.get('usage', {})
        fonts_info = ""
        if typography:
            fonts_info = (
                f"\nBRAND TYPOGRAPHY CASHA:\n"
                f"- Font Utama: {typography.get('primary_font', 'Plus Jakarta Sans')} (Google Fonts)\n"
                f"- Font Pendukung: {typography.get('secondary_font', 'Inter')}\n"
                f"- Font Aksen: {typography.get('accent_font', 'Poppins')} (untuk quote/highlight)\n"
                f"Panduan penggunaan:\n"
                f"  • Headline: {usage.get('headline', 'Plus Jakarta Sans – Bold 700 – 48-64px')}\n"
                f"  • Subheadline: {usage.get('subheadline', 'Plus Jakarta Sans – SemiBold 600 – 28-36px')}\n"
                f"  • Body text: {usage.get('body', 'Inter – Regular 400 – 14-16px')}\n"
                f"  • Caption: {usage.get('caption', 'Inter – Regular 400 – 12px')}\n"
                f"  • CTA Button: {usage.get('cta_button', 'Plus Jakarta Sans – Bold 700 – 16px')}\n"
                f"  • Quote: {usage.get('quote', 'Poppins – SemiBold Italic 600i – 20-24px')}\n"
                f"  • Label/Tag: {usage.get('label_tag', 'Inter – Medium 500 – 12px – UPPERCASE')}\n"
            )

        # Brand color shorthand vars (used in schema templates below)
        _bc_primary = brand_colors.get('primary',     '#2E7D32')
        _bc_accent  = brand_colors.get('accent',      '#4CAF50')
        _bc_bg      = brand_colors.get('background',  '#FFFFFF')
        _bc_text    = brand_colors.get('text_primary', '#212121')

        # Build platform-specific prompt
        # Deteksi apakah format Reels/video
        topic_lower = (topic or "").lower()
        # Normalise format_type aliases (handle both Title Case from frontend and lowercase)
        _fmt = format_type.lower()
        is_carousel = _fmt in ["carousel"]
        is_single   = _fmt in ["single", "image", "single image"]
        is_reels = (
            _fmt in ["video", "reels", "reel", "short"]
            or (_fmt == "auto" and ("reels" in topic_lower or "reel" in topic_lower or "video" in topic_lower))
        )
        is_video = is_reels or (_fmt == "auto" and platform == "tiktok") or (_fmt == "video")
        # Carousel / Single explicitly requested → never treat as video
        if is_carousel or is_single:
            is_reels = False
            is_video = False

        if is_video:
            json_schema = f'''{{
  "id": "auto-generated",
  "platform": "{platform}",
  "pillar": "nama pillar yang dipilih",
  "niche": "sub-topik / niche spesifik (contoh: Gaji Habis Sebelum Akhir Bulan)",
  "format": "Reels",
  "hook": "kalimat hook pembuka yang bikin orang berhenti scroll (1–2 kalimat)",
  "script": [
    "baris script 1",
    "baris script 2",
    "baris script 3",
    "baris script 4",
    "baris script 5 (boleh lebih)"
  ],
  "caption": "caption PENDEK 2-3 kalimat saja (hook singkat + CTA, tanpa bertele-tele)",
  "cta": "teks call to action",
  "hashtags": ["#tag1", "#tag2", "#tag3", "#tag4", "#tag5", "#tag6", "#tag7"],
  "posting_time": "19:00 WIB",
  "visual_brief": {{
    "brand_colors": {{
      "primary": "{_bc_primary}",
      "accent": "{_bc_accent}",
      "background": "{_bc_bg}",
      "text_primary": "{_bc_text}"
    }}
  }}
}}'''
        elif is_carousel:
            json_schema = f'''{{
  "id": "auto-generated",
  "platform": "{platform}",
  "pillar": "nama pillar yang dipilih",
  "niche": "sub-topik / niche spesifik",
  "format": "Carousel",
  "hook": "kalimat hook pembuka yang bikin orang berhenti scroll (1–2 kalimat)",
  "slides": [
    "Slide 1: judul / hook utama",
    "Slide 2: poin pertama",
    "Slide 3: poin kedua",
    "Slide 4: poin ketiga",
    "Slide 5: CTA penutup"
  ],
  "caption": "caption lengkap siap posting",
  "cta": "teks call to action",
  "hashtags": ["#tag1", "#tag2", "#tag3", "#tag4", "#tag5", "#tag6", "#tag7"],
  "posting_time": "19:00 WIB",
  "visual_brief": {{
    "brand_colors": {{
      "primary": "{_bc_primary}",
      "accent": "{_bc_accent}",
      "background": "{_bc_bg}",
      "text_primary": "{_bc_text}"
    }}
  }}
}}'''
        else:
            json_schema = f'''{{
  "id": "auto-generated",
  "platform": "{platform}",
  "pillar": "nama pillar yang dipilih",
  "niche": "sub-topik / niche spesifik",
  "format": "Single Image",
  "hook": "kalimat hook pembuka yang bikin orang berhenti scroll (1–2 kalimat)",
  "caption": "caption lengkap siap posting",
  "cta": "teks call to action",
  "hashtags": ["#tag1", "#tag2", "#tag3", "#tag4", "#tag5", "#tag6", "#tag7"],
  "posting_time": "19:00 WIB",
  "visual_brief": {{
    "brand_colors": {{
      "primary": "{_bc_primary}",
      "accent": "{_bc_accent}",
      "background": "{_bc_bg}",
      "text_primary": "{_bc_text}"
    }}
  }}
}}'''

        video_mode_instructions = ""
        if no_shooting:
            video_mode_instructions = """
- Jika format video/Reels: WAJIB no-shooting (jangan minta filming real atau tampil muka talent).
- Untuk video/Reels, utamakan kombinasi Motion Graphics + Stock Video + Screencast app Casha.
- Baseline scene video yang harus diikuti:
  1) Segmen problem dompet kosong -> stock video
  2) Segmen orang sibuk/overwhelmed -> stock video
  3) Segmen pattern interrupt -> motion graphic teks bold
- Alternatif visual tambahan: ilustrasi/sketsa digital atau slideshow/presentasi bergerak.
- CAPTION REELS WAJIB SHORT & SIMPLE: maksimal 2-3 kalimat pendek. Langsung hook + CTA. Jangan bertele-tele atau panjang lebar. Contoh: "Gaji numpang lewat? Casha bantu kamu track semua pengeluaran otomatis 💸 Download sekarang!"
"""
        else:
            video_mode_instructions = """
- Untuk video/Reels, kamu BOLEH gunakan footage shooting real atau on-camera talent jika relevan,
  namun tetap boleh kombinasi dengan stock footage, motion graphics, ilustrasi, dan screencast app.
- CAPTION REELS WAJIB SHORT & SIMPLE: maksimal 2-3 kalimat pendek. Langsung hook + CTA. Jangan bertele-tele atau panjang lebar.
"""

        # ── Build strategy context section ──────────────────
        strategy_section = ""
        active = self.active_strategy
        if active:
            themes      = ", ".join(active.get("key_themes", []))
            objective   = active.get("main_objective", "")
            weekly_plan = active.get("weekly_content_plan", [{}])
            plan        = weekly_plan[0] if weekly_plan else {}
            campaign    = plan.get("campaign_idea", "")
            key_msg     = plan.get("key_message", "")
            plan_focus  = plan.get("focus", "")
            period_lbl  = active.get("period", "weekly")
            gen_at      = active.get("generated_at", "")[:10]

            hint_block = ""
            if strategy_hint:
                hint_block = (
                    f"\nCONTENT IDEA DARI STRATEGY (gunakan sebagai inspirasi utama):\n"
                    f"- Judul: {strategy_hint.get('title', '')}\n"
                    f"- Pillar: {strategy_hint.get('pillar', '')}\n"
                    f"- Hook saran: {strategy_hint.get('hook', '')}\n"
                    f"- Deskripsi: {strategy_hint.get('description', '')}\n"
                )

            strategy_section = f"""
ACTIVE MARKETING STRATEGY ({period_lbl.upper()} – {gen_at}):
- Objektif utama: {objective}
- Tema kunci: {themes}
- Fokus minggu ini: {plan_focus}
- Kampanye aktif: {campaign}
- Key message: {key_msg}
WAJIB: konten yang kamu buat HARUS selaras dengan objektif, tema kunci, dan key message di atas.
Jangan buat konten di luar tema tersebut.{hint_block}
"""

        # Build campaign series context
        campaign_info = ""
        content_style = self.brand.get('content_style', {})
        campaign_series = self.brand.get('campaign_series', {})
        active_series_key = campaign_series.get('active', '')
        active_series = campaign_series.get('series', {}).get(active_series_key, {}) if active_series_key else {}
        if active_series:
            char = active_series.get('character', {})
            budget_sim = active_series.get('budget_simulation', {})
            features = active_series.get('casha_features_map', [])
            examples = [
                campaign_series.get('example_script_day1', ''),
                campaign_series.get('example_script_day2', ''),
                campaign_series.get('example_script_day3', ''),
            ]
            ex_text = '\n'.join(f'CONTOH {i+1}:\n{e.strip()}' for i, e in enumerate(examples) if e.strip())
            budget_text = '\n'.join(f'  - {k.replace("_"," ").title()}: Rp{v:,}'.replace(',','.') for k, v in budget_sim.items() if k != 'total')
            feature_text = '\n'.join(f'  - {f}' for f in features)
            campaign_info = f"""
CAMPAIGN SERIES AKTIF: "{active_series.get('title', '')}"
Karakter: {char.get('name','John')} | Income: Rp{char.get('income',7000000):,}/bulan | Status: {char.get('status','')}
Problem: {char.get('problem','')} | Goal: {char.get('goal','')}

Simulasi Budget 7 Juta:
{budget_text}

Fitur Casha yang relevan untuk series ini:
{feature_text}

WAJIB ikuti struktur konten harian:
1. Masalah hari ini (situasi John yang relatable)
2. Input ke Casha (fitur spesifik yang dipakai)
3. Insight dari Casha (angka nyata: Safe Spend, budget, dll)
4. Keputusan John (berdasarkan insight Casha)
5. Closing: "Casha — bantu kamu ambil keputusan keuangan setiap hari."

{ex_text}
"""

        prompt = f"""
Buat konten marketing untuk Casha di platform {platform.upper()}.


BRAND:
- Nama: {self.brand.get('name', 'Casha')}
- Tagline: {self.brand.get('tagline', '')}
- Visi Marketing: {self.brand.get('marketing_vision', 'Casha bantu kamu ambil keputusan keuangan setiap hari.')}
- Target: {self.brand.get('target_audience', {}).get('primary', '')}
- Pain points audiens: {', '.join(self.brand.get('target_audience', {}).get('pain_points', []))}
- Brand voice: {self.brand.get('voice', {}).get('style', '')}
{colors_info}{fonts_info}
{campaign_info}
GAYA KONTEN (WAJIB IKUTI):
- Pendekatan: storytelling karakter fiksi John (gaji 7 juta/bulan, pegawai kantoran) menghadapi tantangan keuangan nyata setiap hari
- Struktur harian: Masalah → Input ke Casha → Insight Casha (angka nyata) → Keputusan → Closing tagline
- Closing tagline WAJIB: "Casha — bantu kamu ambil keputusan keuangan setiap hari."
- Untuk visual/image: ilustrasi karakter flat/modern + UI screenshot Casha (Safe Spend, Chat AI, What If, Liabilities), warna hijau brand, Plus Jakarta Sans bold
- Hindari: gambar stock generic, terlalu banyak teks per slide, warna di luar palette brand

CONTENT PILLARS TERSEDIA:
{pillars_info}
{strategy_section}
INSTRUKSI:
- {pillar_note}
- {topic_note}
- Panjang caption: {'20-50 kata MAKSIMAL (WAJIB super pendek, 2-3 kalimat saja, no fluff)' if is_video else specs['caption_length']} (WAJIB <2.000 karakter, usahakan singkat, padat, mudah dibaca, tidak bertele-tele)
- Format hashtag: {specs['hashtags']}
- CTA: {specs['ideal_cta']}
{'- FORMAT WAJIB: CAROUSEL (bukan Reels/video). Hasilkan konten berbasis slide, bukan video.' if is_carousel else ('- FORMAT WAJIB: SINGLE IMAGE (bukan Reels/video). Hasilkan konten satu gambar, bukan video.' if is_single else '')}
{video_mode_instructions}

Hasilkan dalam format JSON:
{json_schema}
"""

        # Retry logic: jika JSON terpotong (truncated), coba sekali lagi dengan max_tokens lebih besar
        max_tokens = self.ai_config.get("max_tokens", 8192)
        for attempt in range(2):
            response = self.client.chat.completions.create(
                model=self.ai_config.get("model", "gemini-2.5-flash"),
                messages=[
                    {"role": "system", "content": CONTENT_SYSTEM_PROMPT},
                    {"role": "user", "content": prompt},
                ],
                temperature=self.ai_config.get("temperature", 0.85),
                max_tokens=max_tokens,
                response_format={"type": "json_object"},
            )
            raw = response.choices[0].message.content or ""
            try:
                content = json.loads(raw)
                break  # sukses, keluar dari retry loop
            except json.JSONDecodeError as e:
                if attempt == 0:
                    logger.warning(
                        f"JSON parse gagal (attempt {attempt+1}): {e} — "
                        f"finish_reason={response.choices[0].finish_reason}, "
                        f"tokens_used={response.usage.total_tokens if response.usage else '?'}. "
                        f"Retrying dengan max_tokens lebih besar..."
                    )
                    max_tokens = 16000  # paksa lebih besar di retry ke-2
                else:
                    logger.error(
                        f"JSON parse tetap gagal setelah retry. "
                        f"finish_reason={response.choices[0].finish_reason}. "
                        f"Raw (200 char): {raw[:200]}"
                    )
                    raise ValueError(
                        f"Gemini mengembalikan JSON tidak valid: {e}. "
                        f"finish_reason={response.choices[0].finish_reason}"
                    ) from e
        
        # Enrich dengan metadata
        content["id"] = str(uuid.uuid4())[:8].upper()
        content["created_at"] = datetime.now().isoformat()
        content["status"] = "pending"
        content["platform"] = platform

        # Selalu pastikan brand_colors ada di visual_brief (tidak boleh hilang)
        if not isinstance(content.get("visual_brief"), dict):
            content["visual_brief"] = {}
        content["visual_brief"]["brand_colors"] = {
            "primary":    brand_colors.get("primary",     "#2E7D32"),
            "accent":     brand_colors.get("accent",      "#4CAF50"),
            "background": brand_colors.get("background",  "#FFFFFF"),
            "text_primary": brand_colors.get("text_primary", "#212121"),
        }

        # Tandai strategy yang dipakai saat generate
        if self.active_strategy:
            content["_strategy_ref"] = {
                "period": self.active_strategy.get("period"),
                "generated_at": self.active_strategy.get("generated_at", "")[:10],
                "main_objective": self.active_strategy.get("main_objective", ""),
                "key_themes": self.active_strategy.get("key_themes", []),
            }

        # Tambahkan signature otomatis ke setiap caption
        signature = """

Casha 💸  
Smart way to track your money  

📊 Track expenses & control your finance  
🤖 AI-powered money insights  

Download now:  
🍎 App Store: https://apps.apple.com/id/app/cashaapp/id6754607757  
🤖 Play Store: https://play.google.com/store/apps/details?id=com.casha.app  

Follow us:  
IG: @cashaapps  
TikTok: @cashaapp  
Threads: @cashaapps  
YouTube: @cashaapps"""

        if "caption" in content and isinstance(content["caption"], str):
            # Instagram: hard limit 2,200 chars, ideal <2,000
            max_len = 2000 if content.get("platform") == "instagram" else 4000
            cap = content["caption"]
            if len(cap) > max_len:
                cap = cap[:max_len-3].rstrip() + "..."
            content["caption"] = cap + signature
        elif "caption_short" in content and isinstance(content["caption_short"], str):
            content["caption_short"] += signature

        if "content" in content and isinstance(content["content"], dict):
            if "caption_reels" in content["content"] and isinstance(content["content"]["caption_reels"], str):
                content["content"]["caption_reels"] += signature
            elif "caption" in content["content"] and isinstance(content["content"]["caption"], str):
                content["content"]["caption"] += signature

        return content

    # ── Queue Management ─────────────────────────────────────

    def save_to_queue(self, contents: List[Dict]) -> int:
      """Simpan konten ke antrian posting."""
      saved = 0
      for content in contents:
        platform = content.get("platform", "unknown")
        content_id = content.get("id")
        platform_dir = self.queue_dir / platform
        platform_dir.mkdir(parents=True, exist_ok=True)

        # Auto-create asset folder for each queued content.
        if content_id:
          asset_dir = Path("data/assets") / platform / content_id
          asset_dir.mkdir(parents=True, exist_ok=True)

        filename = platform_dir / f"{content['id']}_{datetime.now().strftime('%Y%m%d')}.json"
        with open(filename, "w", encoding="utf-8") as f:
          json.dump(content, f, ensure_ascii=False, indent=2)
        saved += 1
        logger.info(f"Content {content['id']} saved to queue")

      return saved

    # ── Display ──────────────────────────────────────────────

    def display_contents(self, contents: List[Dict]) -> None:
        """Tampilkan konten yang digenerate dengan format Rich."""
        console.print()
        
        for i, content in enumerate(contents, 1):
            platform = content.get("platform", "unknown").upper()
            platform_colors = {
                "INSTAGRAM": "#E1306C",
                "TIKTOK": "#69C9D0",
                "LINKEDIN": "#0077B5",
            }
            color = platform_colors.get(platform, "#2E7D32")

            console.print(Rule(
                f"[bold {color}]📱 {platform} – Konten #{i} (ID: {content.get('id')})[/bold {color}]",
                style=color,
            ))
            console.print()

            # Pillar & Topic
            console.print(
                f"  [bold]📌 Pillar:[/bold] {content.get('pillar', '')}  "
                f"[bold]🏷  Topik:[/bold] {content.get('topic', '')}  "
                f"[bold]📐 Format:[/bold] {content.get('format', '')}"
            )
            console.print()

            # Deteksi nested schema (Reels baru)
            c = content.get("content") or content  # nested or flat
            vp = content.get("video_production", {})
            dist = content.get("distribution", {})

            # Hook
            hook_text = c.get("hook") or content.get("hook", "")
            console.print(Panel(
                f"[bold yellow]🎣 HOOK[/bold yellow]\n\n{hook_text}",
                border_style="yellow",
                padding=(1, 2),
            ))

            # Caption
            caption = c.get("caption_reels") or content.get("caption", "")
            if len(caption) > 600:
                caption = caption[:600] + "...\n[dim](caption dipotong untuk preview)[/dim]"
            console.print(Panel(
                f"[bold]✍️  CAPTION[/bold]\n\n{caption}",
                border_style=color,
                padding=(1, 2),
            ))

            # Script / Video Production
            script = content.get("script", "")
            if not script and vp:
                scenes = vp.get("scene_breakdown", [])
                if scenes:
                    lines = [f"⏱ {s.get('timestamp','scene '+str(s.get('scene','')))} — [{s.get('label','')}]" for s in scenes]
                    script = "\n".join(lines)
                
            if script:
                console.print(Panel(
                    f"[bold cyan]🎬 SCRIPT / VIDEO PROD[/bold cyan]\n\n{script}",
                    border_style="cyan",
                    padding=(1, 2),
                ))

            # Hashtags — support flat list or grouped dict, nested or flat
            hashtags = c.get("hashtags") or content.get("hashtags", [])
            if isinstance(hashtags, dict):
                all_tags = [t for tags in hashtags.values() for t in tags]
                console.print(f"  [bold]🏷  Hashtags:[/bold] [dim]{' '.join(all_tags[:15])}[/dim]")
            elif hashtags:
                console.print(f"  [bold]🏷  Hashtags:[/bold] [dim]{' '.join(hashtags[:15])}[/dim]")

            # Best post time — nested in distribution or flat
            bpt = dist.get("best_post_time") or content.get("best_post_time", "")
            bpt_display = bpt.get("primary", "") if isinstance(bpt, dict) else bpt

            # Score
            score = content.get("content_score", {})
            if score:
                console.print(
                    f"\n  [bold]📊 Score:[/bold]  "
                    f"Engagement: [green]{score.get('engagement_potential', 0)}%[/green]  "
                    f"Brand Fit: [green]{score.get('brand_alignment', 0)}%[/green]  "
                    f"Relatability: [green]{score.get('relatability', '–')}%[/green]  "
                    f"⏰ Best time: [cyan]{bpt_display}[/cyan]"
                )
                cmo_note = score.get("cmo_recommendation", "")
                if cmo_note:
                    console.print(f"  [dim]💬 CMO: {cmo_note}[/dim]")

            console.print()
