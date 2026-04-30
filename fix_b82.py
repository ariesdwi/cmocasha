import json

path = '/Users/ptsiagaabdiutama/Documents/cmo-casha/data/queue/instagram/B82B9090_20260430.json'
with open(path, 'r') as f:
    data = json.load(f)

# Buat video_production berdasarkan string visual_elements
data['video_production'] = {
    "duration_seconds": 30,
    "fps": 30,
    "aspect_ratio": "9:16",
    "dimensions": "1080 x 1920 px",
    "scene_breakdown": [
        {
            "scene": 1,
            "label": "SEGMENT PROBLEM",
            "duration_sec": 5,
            "timestamp": "0:00 – 0:05",
            "visual": "Stock video orang terlihat bingung/frustrasi saat melihat tumpukan dokumen keuangan atau dompet kosong. Atau animasi ilustrasi aset emas 'tersembunyi' di laci tanpa tercatat.",
            "text_overlay": "Punya emas tapi nggak tahu total kekayaanmu yang sebenarnya?",
            "text_animation": "fade-in",
            "music_or_sfx": "Upbeat, sedikit melankolis",
            "vo": "Punya emas tapi nggak tahu total kekayaanmu yang sebenarnya?",
            "color_palette": ["#212121", "#FFFFFF"],
            "typography": "Plus Jakarta Sans Bold"
        },
        {
            "scene": 2,
            "label": "SEGMENT OVERWHELMED",
            "duration_sec": 5,
            "timestamp": "0:05 – 0:10",
            "visual": "Stock video orang sibuk/terlalu banyak pikiran, metafora uang yang sulit dikelola. Mungkin visual koin atau grafik yang tidak jelas.",
            "text_overlay": "Aset berharga cuma ngendap di laci? GIMANA MAU LIHAT GAMBARAN KEUANGAN BESAR?",
            "text_animation": "slide-in",
            "music_or_sfx": "Intensitas sedikit meningkat",
            "vo": "Aset berharga cuma ngendap di laci? Gimana mau lihat gambaran keuangan besar?",
            "color_palette": ["#212121", "#FFFFFF"],
            "typography": "Plus Jakarta Sans Bold"
        },
        {
            "scene": 3,
            "label": "SEGMENT PATTERN INTERRUPT & SOLUSI",
            "duration_sec": 5,
            "timestamp": "0:10 – 0:15",
            "visual": "Motion Graphic transition yang dinamis. Teks muncul dengan efek bold dan cerah. Background menggunakan gradient #2E7D32 → #4CAF50.",
            "text_overlay": "STOP RIBET! Ada Cara GAMPANG!",
            "text_animation": "punch zoom",
            "music_or_sfx": "Efek suara 'SWISH' atau 'POP' untuk transisi",
            "vo": "Stop ribet! Ada cara gampang!",
            "color_palette": ["#2E7D32", "#4CAF50", "#212121"],
            "typography": "Poppins SemiBold Italic, 24px",
            "retention_hook": True
        },
        {
            "scene": 4,
            "label": "SEGMENT CASHA FEATURE SHOWCASE",
            "duration_sec": 10,
            "timestamp": "0:15 – 0:25",
            "visual": "SCREENCAPTURE aplikasi Casha yang menunjukkan alur.",
            "sub_scenes": [
                {
                    "tip": 1,
                    "duration_sec": 2,
                    "visual": "Buka aplikasi Casha & Navigasi ke menu 'Aset'",
                    "text_overlay": "CATAT EMASMU DI CASHA!",
                    "vo": "Buka Casha dan masuk ke menu aset."
                },
                {
                    "tip": 2,
                    "duration_sec": 3,
                    "visual": "Mengetuk tombol 'Tambah Aset' dan Memilih kategori 'Emas'",
                    "text_overlay": "CATAT EMASMU DI CASHA!",
                    "vo": "Tambah aset emasmu dengan mudah."
                },
                {
                    "tip": 3,
                    "duration_sec": 5,
                    "visual": "Memasukkan detail seperti berat dan harga beli. Menunjukkan total kekayaan otomatis diperbarui.",
                    "text_overlay": "LIHAT NILAI TERKINI SECARA OTOMATIS!",
                    "vo": "Masukkan detailnya, dan Casha otomatis update nilainya sesuai harga pasar!"
                }
            ],
            "music_or_sfx": "Lebih lembut, menenangkan, dan membantu fokus pada demo aplikasi",
            "color_palette": ["#212121", "#FFFFFF"],
            "typography": "Plus Jakarta Sans SemiBold & Inter Regular"
        },
        {
            "scene": 5,
            "label": "SEGMENT BENEFITS & CTA",
            "duration_sec": 5,
            "timestamp": "0:25 – 0:30",
            "visual": "Motion graphic dengan bullet points keuntungan. Logo Casha. Tombol CTA visual.",
            "text_overlay": "KLIK LINK DI BIO UNTUK DOWNLOAD CASHA GRATIS!",
            "text_animation": "bounce-in",
            "music_or_sfx": "Puncak musik yang ceria dan positif, lalu fade out",
            "vo": "Biar nggak lupa, catat emasmu di Casha sekarang! Gratis, klik link di bio!",
            "color_palette": ["#2E7D32", "#FFFFFF"],
            "typography": "Plus Jakarta Sans Bold, 48px"
        }
    ],
    "talent": {
      "type": "no_on_camera_talent",
      "on_screen": False,
      "tone": "Informatif, relatable, energetik"
    },
    "audio": {
      "bgm_mood": "Upbeat, positif, sedikit melankolis di awal lalu ceria",
      "voiceover": True,
      "sfx": ["SWISH", "POP"]
    },
    "post_production": {
      "transition_style": "Motion graphic transition dinamis, smooth screencast",
      "subtitle_style": {
        "font": "Inter Bold",
        "color": "#FFFFFF",
        "position": "center-bottom"
      }
    }
}

# Hapus visual_elements yang panjang karena sudah dipindah ke video_production
if "visual_elements" in data.get("visual_brief", {}):
    data["visual_brief"]["visual_elements"] = {
        "use": "Warna primary/accent hanya untuk CTA dan aksen penting",
        "avoid": "Jangan flood layar dengan hijau solid kecuali scene mid-hook"
    }

with open(path, 'w') as f:
    json.dump(data, f, indent=2)

print("Berhasil diperbaiki!")
