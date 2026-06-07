# Casha — Complete Feature Flow Documentation

Dokumentasi lengkap user flow, data model, dan API untuk semua fitur utama Casha.

---

## Feature Map

```
┌─────────────────────────────────────────────────────────────────────┐
│                         CASHA APP                                   │
│                                                                     │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐             │
│  │   Dashboard   │  │   Budget     │  │   Profile    │             │
│  │ Safe Spend ✓  │  │  Budgets ✓   │  │  Wallet ✓    │             │
│  │ Wallet Cards  │  │  AI Advisor  │  │  Liabilities │             │
│  │ Cashflow      │  │  Budget Rec. │  │  Portfolio   │             │
│  └──────┬───────┘  └──────┬───────┘  │  Goal Tracker│             │
│         │                 │          └──────┬───────┘             │
│         │                 │                  │                      │
│         └─────────────────┼──────────────────┘                     │
│                           │                                         │
│                    ┌──────▼───────┐                                 │
│                    │   Chat AI    │                                 │
│                    │  (AddMessage) │                                │
│                    └──────┬───────┘                                 │
│                           │                                         │
│         ┌─────────────────┼──────────────────┐                     │
│         ▼                 ▼                  ▼                      │
│    EXPENSE/INCOME    WHAT IF          FINANCIAL_SUMMARY             │
│    MULTI_EXPENSE     BUDGET_REC       (display-only)                │
│                                                                     │
│  ┌────────────────────────────────────────────────┐                │
│  │             HOME / LOCK SCREEN WIDGETS         │                │
│  │  Safe Spend · Budget Ring · Balance · Actions  │                │
│  └────────────────────────────────────────────────┘                │
└─────────────────────────────────────────────────────────────────────┘
```

---

## 1. Wallet (Dompet / Akun)

### Overview
Wallet mewakili akun keuangan user (rekening bank, e-wallet, tunai). Menjadi sumber transaksi dan input kalkulasi Safe Spend Today.

### User Flow
```
Profile Tab
└── Wallet List
    ├── Tambah Wallet (+)
    │   ├── Pilih tipe: Cash / Savings / Checking / E-Wallet / Credit Card / Other
    │   ├── Isi nama, saldo awal, currency
    │   └── Set sebagai default (opsional)
    ├── Tap wallet → Wallet Detail
    │   ├── Riwayat transaksi
    │   ├── Edit saldo / info
    │   └── Transfer ke wallet lain
    └── Dashboard menampilkan Wallet Card Deck (swipe)
```

### Wallet Types
| Type | API Value | Keterangan |
|------|-----------|------------|
| Cash | `CASH` | Uang tunai |
| Savings Account | `SAVINGS_ACCOUNT` | Rekening tabungan |
| Checking Account | `CHECKING_ACCOUNT` | Rekening giro |
| E-Wallet | `E_WALLET` | OVO, GoPay, DANA, dll |
| Credit Card | `CREDIT_CARD` | Kartu kredit |
| Other | `OTHER` | Lainnya |

### API Endpoints
| Method | Endpoint | Action |
|--------|----------|--------|
| `GET` | `/wallets` | List semua wallet |
| `GET` | `/wallets/summary` | Ringkasan total aset |
| `POST` | `/wallets` | Tambah wallet baru |
| `PATCH` | `/wallets/default` | Set default wallet |
| `DELETE` | `/wallets/default` | Hapus default wallet |
| `POST` | `/wallets/transfer` | Transfer antar wallet |

### Koneksi ke Fitur Lain
- **Safe Spend Today**: total aset wallet digunakan sebagai acuan cashflow
- **Transactions**: setiap transaksi terhubung ke wallet
- **Widget**: total saldo dari wallet ditampilkan di Balance Ring widget

---

## 2. Liabilities (Utang & Cicilan)

### Overview
Liabilities mewakili semua kewajiban keuangan user: KPR, pinjaman, kartu kredit, paylater, hutang teman. Data ini digunakan untuk kalkulasi free cashflow dan debt payoff plan di Budget Recommendation.

### User Flow
```
Profile Tab
└── Liabilities
    ├── Summary Card (total utang, cicilan bulanan, status)
    ├── Overdue Section (jatuh tempo terlewat) — merah
    ├── Active Section (cicilan aktif)
    └── Tambah Utang (+)
        ├── Pilih Kategori
        │   ├── Mortgage (KPR)
        │   ├── Personal Loan
        │   ├── Auto Loan
        │   ├── Student Loan
        │   ├── Business Loan
        │   ├── Credit Card
        │   ├── Pay Later
        │   └── Other
        ├── Isi Detail (sesuai kategori)
        └── Simpan → masuk ke list
```

### Liability Categories & Fields

#### Loan-based (Mortgage, Personal, Auto, Student, Business Loan)
| Field | Type | Keterangan |
|-------|------|------------|
| name | String | Nama pinjaman (e.g., "KPR BCA") |
| principal | Double | Pokok pinjaman |
| currentBalance | Double | Sisa hutang |
| interestRate | Double | Bunga per tahun (%) |
| monthlyPayment | Double | Cicilan per bulan |
| tenor | Int | Tenor dalam bulan |
| startDate | Date | Tanggal mulai |
| endDate | Date | Tanggal lunas |
| gracePeriodMonths | Int | Masa tenggang |

#### Credit Card / Pay Later
| Field | Type | Keterangan |
|-------|------|------------|
| name | String | Nama kartu/paylater |
| bankName | String | Penerbit |
| creditLimit | Double | Limit kredit |
| currentBalance | Double | Tagihan saat ini |
| billingDay | Int | Tanggal cut-off |
| dueDay | Int | Tanggal jatuh tempo |
| minPaymentPercentage | Double | % minimum payment |
| minimumPayment | Double | Minimum payment nominal |
| lateFee | Double | Denda keterlambatan |
| interestType | String | flat / effective |

### Liability Summary Output
- Total utang keseluruhan
- Total cicilan bulanan
- Jumlah liabilitas overdue
- Estimasi bebas hutang
- Insight per liability

### API Endpoints
| Method | Endpoint | Action |
|--------|----------|--------|
| `POST` | `/liabilities` | Tambah utang baru |
| `GET` | `/liabilities` | List semua utang |
| `GET` | `/liabilities/summary` | Ringkasan total & cicilan |
| `GET` | `/liabilities/{id}` | Detail satu utang |
| `POST` | `/liabilities/{id}/payments` | Catat pembayaran |
| `POST` | `/liabilities/{id}/transactions` | Catat transaksi cicilan |
| `GET` | `/liabilities/{id}/transactions` | Riwayat transaksi |
| `GET` | `/liabilities/{id}/statements` | Statements (kartu kredit) |
| `GET` | `/liabilities/{id}/statements/latest` | Statement terbaru |

### Koneksi ke Fitur Lain
- **Budget Recommendation**: `totalDebtObligation` + debt payoff plan menggunakan data liabilities
- **Safe Spend Today**: `pendingObligations` (cicilan) dikurangi dari free cashflow
- **Budget AI Advisor**: menampilkan ringkasan total debts vs assets

---

## 3. Safe Spend Today

### Overview
Fitur utama Casha. Menghitung berapa uang yang aman dibelanjakan hari ini berdasarkan income, pengeluaran, kewajiban, dan sisa hari di bulan berjalan.

### Formula
```
Safe Spend Today = (Monthly Income - Spent So Far - Pending Obligations) / Days Remaining
```

### User Flow
```
Dashboard (Home Tab)
└── Safe Spend Card (teratas)
    ├── Nominal aman hari ini (besar, bold)
    ├── Status badge: Aman / Hati-hati / Over Budget
    ├── Progress bar (budget terpakai)
    └── Days remaining in month

Widget (Home Screen / Lock Screen)
└── Real-time sync via App Group
    ├── Safe Spend inline (lock screen)
    ├── Budget ring circular (lock screen)
    ├── Budget bar rectangular (lock screen)
    ├── Home Small: safe spend + add expense button
    └── Home Medium: safe spend + quick actions
```

### Status
| Status | Condition | Color |
|--------|-----------|-------|
| `comfortable` / Aman | Spending in budget | Green `#2E7D32` |
| `caution` / Hati-hati | Approaching limit | Orange `#FF9800` |
| `over_budget` / Over Budget | Exceeded | Red `#F44336` |
| `no_income` | No income recorded | Gray |

### API Endpoints
| Method | Endpoint | Action |
|--------|----------|--------|
| `GET` | `/cashflow/safe-spend-today` | Kalkulasi safe spend |
| `GET` | `/cashflow/summary` | Ringkasan cashflow bulanan |
| `GET` | `/cashflow/history` | Riwayat cashflow |

### Response Fields
```json
{
  "safeSpendToday": 250000,
  "currency": "IDR",
  "daysRemaining": 12,
  "monthlyIncome": 10000000,
  "spentSoFar": 7500000,
  "pendingObligations": 2000000,
  "freeRemaining": 3500000,
  "status": "comfortable",
  "statusLabel": "Aman",
  "budgetPctUsed": 75
}
```

### Koneksi ke Fitur Lain
- **Widget**: WidgetDataWriter menulis `WidgetSummary` ke App Group → widget baca setiap 15 menit
- **Liabilities**: `pendingObligations` berasal dari total cicilan aktif
- **Budget**: `budgetPctUsed` berasal dari budget module

---

## 4. Chat AI

### Overview
Interface utama untuk input transaksi dan query keuangan. User mengetik (atau upload foto struk) → AI parsing → return intent + structured data.

### User Flow
```
Add (+) Button atau Tab Chat
└── Chat Interface
    ├── Welcome View (intents available)
    │   ├── 💸 Expense — "50rb kopi tadi pagi"
    │   ├── 💰 Income — "Terima gaji 5jt hari ini"
    │   ├── ✨ What If — "What if beli iPhone 20 juta?"
    │   ├── 📊 Summary — "Rangkum keuangan bulan ini"
    │   ├── 💡 Budget AI — "Rekomendasi budget untuk nabung rumah"
    │   └── 📷 Upload Struk (kamera / galeri)
    │
    ├── User kirim pesan / foto
    ├── Loading state (isSending = true)
    ├── API response → intent detected
    └── Confirmation Card tampil
        ├── EXPENSE/INCOME → generic card + state refresh
        ├── WHAT_IF → WhatIfResultCard (rich)
        ├── BUDGET_RECOMMENDATION → BudgetRecommendationCard (rich)
        └── FINANCIAL_SUMMARY → generic card (display-only)
```

### Intent Routing
| Intent | Icon | Color | Card Type | State Refresh |
|--------|------|-------|-----------|---------------|
| `EXPENSE` | `arrow.up.circle.fill` | Orange | Generic | ✅ transactions |
| `INCOME` | `arrow.down.circle.fill` | Green | Generic | ✅ transactions + income |
| `PAYMENT` | `creditcard.fill` | Blue | Generic | ✅ transactions |
| `MULTI_EXPENSE` | `cart.fill` | Purple | Generic | ✅ transactions |
| `WHAT_IF` | `wand.and.stars` | Primary | WhatIfResultCard | ❌ display-only |
| `FINANCIAL_SUMMARY` | `chart.bar.doc.horizontal.fill` | Teal | Generic | ❌ display-only |
| `BUDGET_RECOMMENDATION` | `lightbulb.fill` | Indigo | BudgetRecommendationCard | ❌ display-only |

### API Endpoints
| Method | Endpoint | Action |
|--------|----------|--------|
| `POST` | `/chat/parse` | Parse teks → intent + data |
| `POST` | `/chat/parse-image` | Parse foto struk → intent + data |

### Request
```json
{
  "input": "50rb kopi tadi pagi",
  "language": "id"
}
```

### Headers
```
Authorization: Bearer <token>
Accept-Language: id
```

---

## 5. What If (Simulasi)

### Overview
User bertanya "What If" — simulasi dampak pengeluaran besar terhadap cashflow, budget, dan goals tanpa benar-benar mencatatnya.

### User Flow
```
Chat AI
└── User ketik: "What if beli iPhone 20 juta?"
    ├── API parsing → intent = WHAT_IF
    └── WhatIfResultCard tampil di chat
        ├── Title + subtitle
        ├── Cashflow sebelum vs sesudah
        ├── Financial health score
        ├── Budget yang terdampak (per kategori)
        ├── Goal delays (jika ada goal tracker)
        ├── Verdict (Aman / Risiko / Tidak Disarankan)
        └── Rekomendasi alternatif
```

### WhatIfSimulation Data Model
```kotlin
data class WhatIfSimulation(
    val title: String,           // "Beli iPhone 20 Juta"
    val subtitle: String,        // "Dampak terhadap keuangan kamu"
    val cashflow: CashflowImpact,
    val financialHealth: FinancialHealth,
    val impactedBudgets: List<BudgetImpact>,
    val goalImpacts: List<GoalImpact>,
    val verdict: String          // "caution" | "safe" | "not_recommended"
)
```

### No Action Required
What If adalah simulation murni — tidak ada tombol apply, tidak ada data yang disimpan.

---

## 6. Budget Recommendation (AI)

### Overview
AI menganalisis income, pengeluaran, dan liabilities user lalu menghasilkan rekomendasi alokasi budget yang optimal + debt payoff plan.

### User Flow
```
Chat AI
└── User ketik: "Rekomendasi budget untuk nabung rumah"
    ├── API parsing → intent = BUDGET_RECOMMENDATION
    └── BudgetRecommendationCard tampil
        ├── Header: title + summary (AI-generated)
        ├── Income Stats: Pemasukan | Cicilan | Free Cashflow
        ├── Alokasi Budget (per kategori)
        │   ├── Priority dot (essential/debt/saving/lifestyle)
        │   ├── Nama kategori + nominal + persentase
        │   └── Progress bar + catatan
        ├── Debt Payoff Plan (jika ada hutang)
        │   ├── Strategi: Avalanche / Snowball
        │   ├── Per loan: nama, sisa, cicilan/bln, estimasi lunas
        │   └── Estimasi bebas hutang: X bulan
        ├── Coaching Note (saran personal AI)
        └── Action Buttons
            ├── [Terapkan Budget] → POST /budgets/apply-recommendations
            └── [Tanya Lagi] → Reset chat
```

### Priority Colors
| Priority | Color | Contoh Kategori |
|----------|-------|----------------|
| essential | Blue | Food, Transport, Utilities |
| debt | Red | KPR, KTA, Cicilan |
| saving | Green | Tabungan, Investasi |
| lifestyle | Orange | Entertainment, Shopping |

### Apply Budget API
```
POST /budgets/apply-recommendations
Body: { "month": "2026-05", "budgets": [{ "category": "...", "amount": ... }] }
```

### Koneksi ke Fitur Lain
- **Liabilities**: `totalDebtObligation` & `debtPayoffPlan` dari data liabilities user
- **Budget module**: setelah apply, budget list ter-update
- **Safe Spend Today**: budget baru mempengaruhi kalkulasi safe spend

---

## 7. Financial Summary (via Chat)

### Overview
User meminta ringkasan keuangan bulan ini. AI mengambil data dari semua module (income, expense, budget, asset) dan mengembalikan narasi + structured data.

### User Flow
```
Chat AI
└── User ketik: "Rangkum keuangan bulan ini"
    ├── API parsing → intent = FINANCIAL_SUMMARY
    └── Generic card tampil
        ├── Badge: [📊 FINANCIAL_SUMMARY] (teal)
        └── AI-generated narrative text:
            "Total pemasukan Rp10jt,
             pengeluaran Rp7.5jt,
             budget terpakai 75%.
             Safe to spend: Rp250rb/hari..."
```

### FinancialSummaryData (structured, tersedia untuk rich display)
| Field | Keterangan |
|-------|------------|
| period.month | Nama bulan (sudah dilokal backend) |
| period.year | Tahun |
| period.daysPassed | Hari yang sudah lewat |
| period.daysRemaining | Sisa hari |
| totalIncome | Total income bulan ini |
| totalSpending | Total pengeluaran |
| budgetTotal | Total budget ditetapkan |
| budgetSpent | Budget terpakai |
| budgetRemaining | Budget tersisa |
| budgetPercentage | % budget digunakan |
| safeToSpendDaily | Safe spend per hari |
| safeToSpendRemaining | Safe spend tersisa bulan ini |
| totalAssets | Total aset semua wallet |
| accounts[] | Daftar wallet + saldo |
| currency | Kode mata uang |

> **Display-only**: tidak ada state refresh, tidak ada data yang disimpan.

---

## 8. Home Screen & Lock Screen Widgets

### Overview
6 widget yang menampilkan data keuangan real-time dari App Group shared storage. Diperbarui setiap 15 menit dan setelah setiap transaksi.

### Data Flow
```
Main App
└── WidgetDataWriter
    ├── Calls GET /cashflow/safe-spend-today
    └── Writes WidgetSummary to UserDefaults (group.com.casha.shared)
                │
                ▼
        Widget Extension reads every 15 min
        → Displays in all 6 widget configurations
```

### Widget Catalog

| Widget | Ukuran | Menampilkan | Tap Action |
|--------|--------|-------------|------------|
| Safe Spend Inline | Lock screen inline | "Safe spend Rp250rb" (1 baris) | Buka budget |
| Budget Ring | Lock screen circular | % budget terpakai (gauge hijau) | Buka budget |
| Balance Ring | Lock screen circular | Saldo bebas (gauge ungu) | Buka wallet |
| Budget Bar | Lock screen rectangular | Safe spend + progress + status | Buka budget |
| Quick Action | Home 2×2 (Small) | Safe spend + add expense button | Buka add expense |
| Budget + Actions | Home 4×2 (Medium) | Safe spend + budget ring + 3 quick buttons | Buka budget |

### Quick Action Buttons (Medium Widget)
| Button | Icon | Warna | Deep Link |
|--------|------|-------|-----------|
| AI Chat | ✨ wand.and.stars | Blue `#3389E6` | `casha://add-transaction` |
| Report | 📊 chart.xyaxis.line | Purple `#7F77DD` | `casha://report` |
| Budget | 📈 chart.bar.fill | Green `#2E7D32` | `casha://budget` |

### Premium Gate
- Jika `isPremium = false` → tampilkan upsell view (crown icon)
- Tap → `casha://subscription`

### Widget States
| State | Kondisi | Tampilan |
|-------|---------|----------|
| Normal | Login + premium + ada data | Konten penuh |
| Logged Out | `isLoggedIn = false` | "Login ke Casha" |
| No Data | `lastUpdatedAt = distantPast` | "Buka Casha" |
| Not Premium | `isPremium = false` | Crown + "Upgrade" |
| Hidden | `hideBalance = true` | "••••" + kunci |

---

## 9. Feature Interconnection Map

```
                    ┌──────────────┐
                    │   INCOME     │
                    │ POST /income │
                    └──────┬───────┘
                           │ feeds
                           ▼
┌──────────────┐    ┌──────────────┐    ┌──────────────┐
│  LIABILITIES │───▶│  SAFE SPEND  │◀───│    WALLET    │
│  /liabilities│    │    TODAY     │    │   /wallets   │
│  (cicilan)   │    │ /cashflow/   │    │  (saldo)     │
└──────┬───────┘    │ safe-spend   │    └──────────────┘
       │            └──────┬───────┘
       │                   │ writes
       │                   ▼
       │            ┌──────────────┐
       │            │   WIDGET     │
       │            │ App Group    │
       │            │ (15 min)     │
       │            └──────────────┘
       │
       │ feeds debt data
       ▼
┌──────────────┐    ┌──────────────┐
│   BUDGET     │◀───│  BUDGET AI   │
│   /budgets   │    │ RECOMMENDATION│
│  (alokasi)   │    │ /budgets/    │
└──────┬───────┘    │ recommendations│
       │            └──────┬───────┘
       │                   │ triggered via
       │                   ▼
       │            ┌──────────────┐
       └───────────▶│   CHAT AI    │
                    │ /chat/parse  │
                    └──────┬───────┘
                           │
              ┌────────────┼────────────┐
              ▼            ▼            ▼
         EXPENSE/       WHAT IF    FINANCIAL
          INCOME       (simulate)   SUMMARY
        (save tx)      (no save)   (display)
```

---

## 10. Deep Link Schema

| URL | Aksi |
|-----|------|
| `casha://add-expense` | Buka add expense |
| `casha://add-income` | Buka add income |
| `casha://add-transaction` | Buka AI chat |
| `casha://budget` | Buka budget |
| `casha://wallet` | Buka wallet |
| `casha://report` | Buka laporan |
| `casha://login` | Buka login |
| `casha://subscription` | Buka premium |

---

## 11. API Endpoint Summary

| Module | Endpoints |
|--------|-----------|
| **Income** | `POST /income`, `GET /income`, `GET /income/summary` |
| **Transactions** | `POST /transactions/create`, `GET /transactions`, `PATCH /cashflow/{type}/{id}`, `DELETE /cashflow/{type}/{id}` |
| **Budget** | `GET /budgets/`, `POST /budgets/`, `PUT /budgets/{id}`, `DELETE /budgets/{id}`, `GET /budgets/summary` |
| **Budget AI** | `GET /budgets/recommendations`, `POST /budgets/apply-recommendations` |
| **Liabilities** | `GET /liabilities`, `POST /liabilities`, `GET /liabilities/summary`, `GET /liabilities/{id}`, `POST /liabilities/{id}/payments`, `POST /liabilities/{id}/transactions` |
| **Wallet** | `GET /wallets`, `POST /wallets`, `GET /wallets/summary`, `PATCH /wallets/default`, `POST /wallets/transfer` |
| **Cashflow** | `GET /cashflow/safe-spend-today`, `GET /cashflow/summary`, `GET /cashflow/history` |
| **Chat** | `POST /chat/parse`, `POST /chat/parse-image` |
| **Portfolio** | `POST /assets`, `PATCH /assets/{id}`, `DELETE /assets/{id}`, `GET /assets/portfolio-summary`, `POST /assets/{id}/transactions`, `GET /assets/{id}/transactions` |
| **Goal Tracker** | `POST /goals`, `GET /goals`, `GET /goals/summary`, `GET /goals/{id}`, `PATCH /goals/{id}`, `DELETE /goals/{id}`, `POST /goals/{id}/contributions`, `GET /goals/{id}/contributions`, `GET /goals/categories`, `POST /goals/categories` |

---

## 12. Portfolio / Asset (Kekayaan)

### Overview
Portfolio mencatat semua aset yang dimiliki user — mulai dari rekening tabungan, saham, emas, properti, hingga crypto. Memberikan gambaran net worth dan return investasi.

### User Flow
```
Profile Tab
└── Portfolio
    ├── Portfolio Summary Card
    │   ├── Total Aset (semua kategori)
    │   ├── Breakdown per kategori (liquid, equity, dll)
    │   └── Return / unrealized gain
    ├── Asset List (per tipe)
    └── Tambah Aset (+)
        ├── Pilih Kategori & Tipe
        ├── Isi detail (nama, jumlah, tanggal beli, dll)
        ├── Untuk quantity-based (saham, emas): isi unit + harga/unit
        └── Simpan → masuk portfolio
            └── Tap aset → Asset Detail
                ├── Info detail + edit
                ├── Riwayat transaksi aset
                └── Unrealized return (jika ada harga pasar)
```

### Asset Categories & Types

| Kategori | Tipe Aset |
|----------|-----------|
| **Liquid** | Cash, Savings Account, Checking Account, Deposit |
| **Equity** | Stock, Mutual Fund, ETF |
| **Fixed Income** | Government Bond, Corporate Bond, Sukuk |
| **Commodities** | Gold Physical, Gold Digital, Silver Physical |
| **Crypto** | Cryptocurrency |
| **Real Estate** | Land, Residential Property, Commercial Property |
| **Vehicles** | Car, Motorcycle, Other Vehicle |
| **Business** | Business Ownership |
| **Others** | Insurance Cash Value, Pension Fund, Receivables, Other |

### Asset Data Fields

| Field | Type | Keterangan |
|-------|------|------------|
| name | String | Nama aset (e.g., "BBCA", "Rumah Cilegon") |
| type | AssetType | Salah satu dari 26 tipe di atas |
| amount | Double | Nilai total aset |
| currency | String | Kode mata uang |
| quantity | Double? | Jumlah unit (saham, emas gram, dll) |
| unit | String? | Satuan (lembar, gram, lot) |
| pricePerUnit | Double? | Harga beli per unit |
| currentPricePerUnit | Double? | Harga pasar saat ini |
| unrealizedReturn | Double? | Return belum direalisasi |
| returnPercentage | Double? | % return |
| acquisitionDate | Date? | Tanggal pembelian |
| location | String? | Lokasi (untuk properti) |
| purity | Int? | Kadar emas (e.g., 24, 22) |
| description | String? | Catatan tambahan |

### API Endpoints

| Method | Endpoint | Action |
|--------|----------|--------|
| `POST` | `/assets` | Tambah aset baru |
| `GET` | `/assets/portfolio-summary` | Ringkasan portfolio total |
| `PATCH` | `/assets/{id}` | Update aset |
| `DELETE` | `/assets/{id}` | Hapus aset |
| `POST` | `/assets/{id}/transactions` | Catat transaksi aset (buy/sell) |
| `GET` | `/assets/{id}/transactions` | Riwayat transaksi aset |

### Koneksi ke Fitur Lain
- **Financial Summary**: `totalAssets` + `accounts[]` dari portfolio ditampilkan di ringkasan
- **Goal Tracker**: Goal bisa di-link ke aset tertentu (`assetId`) — progress goal bisa mengikuti nilai aset
- **Budget AI Advisor**: ringkasan assets vs debts ditampilkan di advisor view

---

## 13. Goal Tracker (Target Keuangan)

### Overview
Goal Tracker membantu user menetapkan dan melacak target keuangan (DP rumah, dana darurat, liburan, dll). Mendukung kontribusi manual dan link ke aset.

### User Flow
```
Profile Tab
└── Goal Tracker
    ├── Summary (total goals, progress rata-rata)
    ├── Goal List (per kategori / status)
    └── Tambah Goal (+)
        ├── Pilih Kategori (sistem / custom)
        ├── Isi nama goal
        ├── Target amount
        ├── Deadline (opsional)
        ├── Link ke aset (opsional) → progress otomatis dari nilai aset
        ├── Icon + warna
        └── Simpan → goal aktif
            └── Tap goal → Goal Detail
                ├── Progress bar (currentAmount / targetAmount)
                ├── Persentase + sisa nominal
                ├── Monthly savings needed
                ├── Days remaining
                ├── Riwayat kontribusi
                └── [Tambah Kontribusi]
                    ├── Masukkan nominal
                    ├── Tambah catatan
                    └── Simpan → update currentAmount
```

### Goal Data Model

| Field | Type | Keterangan |
|-------|------|------------|
| name | String | Nama goal (e.g., "DP Rumah 2027") |
| targetAmount | Double | Target nominal |
| currentAmount | Double | Dana terkumpul saat ini |
| currency | String | Kode mata uang |
| category | GoalCategory | Kategori goal |
| icon | String? | SF Symbol / emoji icon |
| color | String? | Warna hex |
| deadline | Date? | Batas waktu target |
| status | GoalStatus | ACTIVE / PAUSED / COMPLETED / CANCELLED |
| assetId | String? | ID aset yang di-link |
| assetName | String? | Nama aset yang di-link |
| note | String? | Catatan goal |
| progress.percentage | Double | % tercapai (0–100) |
| progress.daysRemaining | Int? | Sisa hari ke deadline |
| progress.monthlySavingsNeeded | Double? | Nabung berapa/bln agar tercapai |
| recentContributions | [GoalContribution] | Riwayat setoran terakhir |

### Goal Status

| Status | Keterangan |
|--------|------------|
| `ACTIVE` | Sedang berjalan |
| `PAUSED` | Dijeda sementara |
| `COMPLETED` | Sudah tercapai |
| `CANCELLED` | Dibatalkan |

### GoalContribution Fields

| Field | Type | Keterangan |
|-------|------|------------|
| id | String | ID kontribusi |
| goalId | String | ID goal |
| amount | Double | Nominal setoran |
| note | String? | Catatan |
| datetime | Date | Waktu setoran |

### Progress Calculation
```
percentage = (currentAmount / targetAmount) × 100
monthlySavingsNeeded = (targetAmount - currentAmount) / monthsToDeadline
daysRemaining = deadline - today
```

### API Endpoints

| Method | Endpoint | Action |
|--------|----------|--------|
| `POST` | `/goals` | Buat goal baru |
| `GET` | `/goals` | List semua goal |
| `GET` | `/goals/summary` | Ringkasan (total, progress avg) |
| `GET` | `/goals/{id}` | Detail satu goal |
| `PATCH` | `/goals/{id}` | Update goal |
| `DELETE` | `/goals/{id}` | Hapus goal |
| `POST` | `/goals/{id}/contributions` | Tambah kontribusi |
| `GET` | `/goals/{id}/contributions` | Riwayat kontribusi |
| `GET` | `/goals/categories` | List kategori goal |
| `POST` | `/goals/categories` | Buat kategori custom |
| `PATCH` | `/goals/categories/{id}` | Update kategori |

### Koneksi ke Fitur Lain
- **Portfolio / Asset**: Goal bisa di-link ke aset — progress mengikuti nilai aset secara otomatis
- **What If**: simulasi What If mempertimbangkan dampak pengeluaran besar terhadap goals (goal delay)
- **Budget Recommendation**: coaching note dari AI bisa merujuk ke goals user (e.g., "untuk mencapai DP rumah, alokasikan 20% ke savings")
