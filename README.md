# CodeVerse 2.0 — Hackathon Registration, Payment Verification & Operations Platform

> **Production Full-Stack Web Application** built and deployed for **CodeVerse 2.0** (National Flagship Hackathon at VIT Bhopal University).  
> Successfully managed end-to-end team onboarding, OTP verification, payment receipt auditing, automated transactional emails, and participant logistics for **195 verified teams (779 participants)** across internal and external colleges, processing **₹82,990** in verified registration & meal-pass revenue with zero downtime.

---

## Key Engineering Highlights & Production Impact

- **End-to-End Scale:** Handled **195+ verified squads (779 participants)**—including **177 internal teams** and **18 external university teams**—plus **237+ receipt/asset uploads** with zero data loss.
- **Resilient Transactional Email Pipeline:** Designed a dual-path email service (`mailer.js`) using a **Google Apps Script HTTP webhook** primary channel with automatic **3-stage Nodemailer SMTP fallback** (Port 465 SSL → Port 587 TLS → Gmail service) to guarantee OTP and verification email delivery on cloud hosting.
- **Multi-Layered Security & Anti-Abuse:** Integrated **Cloudflare Turnstile** bot verification, tiered **IP rate limiting** (`express-rate-limit`), **HMAC-SHA256** signed email-verification tokens, leader-authorized team updates, duplicate UTR detection, and **PostgreSQL Row Level Security (RLS)**.
- **Automated Operations & Reporting:** Built an authenticated Admin Portal (`/admin`) featuring real-time revenue/status telemetry, receipt image inspection, 1-click verification triggers (with instant HTML status emails), dynamic registration/edit deadline locks, and multi-sheet styled **ExcelJS** ledger exports.

---

## System Architecture

```mermaid
flowchart TB
    subgraph Client["Frontend (Vanilla JS, HTML5, CSS3)"]
        LP["Landing & Track/Edit Modals (index.html)"]
        VIT["VIT Registration Wizard (register.html)"]
        NVIT["External Registration & Meal Cart (register-non-vit.html)"]
        ADM["Admin Audit Dashboard (admin.html)"]
    end

    subgraph Security["API & Security Layer (server.js — Express 5)"]
        RL["Rate Limiters (Global / Registration / OTP)"]
        CF["Cloudflare Turnstile Siteverify"]
        HMAC["HMAC-SHA256 Session & OTP Tokens"]
        MUL["Multer Memory Upload (10MB JPG/PNG/PDF)"]
    end

    subgraph Services["Backend Services"]
        DB["Data Access Layer (db.js)"]
        MAIL["Email Engine (mailer.js)"]
        XLS["Excel Report Generator (excelExport.js)"]
        QR["Dynamic UPI QR Generator (qrcode)"]
    end

    subgraph Cloud["Cloud Infrastructure"]
        PG[("Supabase PostgreSQL\n(RLS Enabled)")]
        ST[("Supabase Storage\n('receipts' Bucket)")]
        GAS["Google Apps Script Webhook"]
        SMTP["Gmail SMTP (465 / 587)"]
        SQLITE[("Local SQLite Sync\n(node:sqlite)")]
    end

    Client --> Security
    Security --> Services
    DB --> PG
    DB -.-> SQLITE
    MUL --> ST
    MAIL --> GAS
    MAIL -. "Fallback" .-> SMTP
```

---

## Tech Stack

| Layer | Technology | Purpose |
| :--- | :--- | :--- |
| **Runtime & Backend** | Node.js, Express `^5.2.1` | REST API, static hosting, security middleware, reverse-proxy support |
| **Database** | Supabase (PostgreSQL), `node:sqlite` | Primary cloud database with RLS policies + optional local SQLite mirror |
| **Object Storage** | Supabase Storage (`receipts` bucket) | Publicly addressable cloud storage for payment proof screenshots/PDFs |
| **Authentication & Security** | `crypto` (HMAC-SHA256), Cloudflare Turnstile, `express-rate-limit` | Bot protection, signed verification tokens, admin Bearer sessions, brute-force throttling |
| **File & QR Processing** | `multer ^2.4.0`, `qrcode ^1.5.4` | In-memory receipt validation/streaming & dynamic `upi://pay` QR generation |
| **Email Automation** | Google Apps Script, `nodemailer ^10.0.16` | OTP verification, Pay-Later resume links, and styled verification/rejection badges |
| **Reporting & Exports** | `exceljs ^4.4.0` | Multi-sheet color-coded `.xlsx` workbooks & sanitized CSV exports |
| **Frontend** | HTML5, CSS3, Vanilla ES6+ JavaScript | Multi-step registration wizards, live fee calculator, admin inspection UI |
| **Deployment** | Render | Managed Node.js cloud hosting (`trust proxy` configured) |

---

## Core Features

### 1. Dual Registration Flows (Internal & External Teams)
- **Dynamic Squad Builder (`2–5` members):** Automatically adjusts tiered pricing (**Duo ₹250**, **Trio ₹330**, **Quartet ₹400**, **Quintet ₹470**).
- **Internal VIT Portal (`register.html`):** Collects VIT registration numbers, `@vitbhopal.ac.in` / college emails, and residential logistics (Hostel Block & Room No. vs. Day Scholar Local/PG address).
- **External Non-VIT Portal (`register-non-vit.html`):** Collects external institution names, degree/year details, and an interactive **Optional Dinner & Meal Pass Cart** (₹200 per member) with per-member food tracking.
- **UPI / Bank Payment & "Save & Pay Later":** Generates dynamic UPI QR payloads (`upi://pay`), validates non-duplicate 12-digit UTR numbers, accepts proof uploads (JPG/PNG/WEBP/PDF up to 10 MB), and lets squads save progress to resume via Registration ID or Leader Email.

### 2. Self-Service Team Tracking & Deadline-Gated Editing
- **Status Lookup:** Teams can verify live approval status (`PENDING_PAYMENT`, `PENDING_VERIFICATION`, `VERIFIED`, `REJECTED`) using their Registration ID (`CV26-TM-XXXXX`) or Leader Email.
- **Authorized Roster Edits:** Team leaders can update team names, tracks, member details, hostel blocks, and meal flags via `/api/team/update`, gated by leader-email verification and configurable database deadlines (`edit_deadline` & `registration_deadline`).

### 3. Admin Operations & Audit Dashboard (`/admin`)
- **Live Telemetry:** Displays Total Teams, Pending Verification, Verified Teams, Rejected Teams, and Total Verified Revenue (`₹`).
- **Receipt Inspection & 1-Click Decisions:** Built-in proof image/PDF viewer modal with instant `VERIFIED` / `REJECTED` actions that update database tables atomically and dispatch styled confirmation emails asynchronously.
- **Admin Overrides & Referral Analytics:** Edit any team's roster, fee, or payment status directly; track campus ambassador/referral code usage (`team_referrals`).
- **Multi-Sheet ExcelJS Export (`/api/admin/export-excel`):** Generates a 5-sheet styled workbook:
  1. `VIT Registrations` — Team-level VIT ledger with hostel/day-scholar breakdown
  2. `Non-VIT Registrations` — External team ledger with college & meal pass summary
  3. `VIT Participants` — Individual student directory for campus/hostel coordination
  4. `Non-VIT Participants` — Individual external attendee directory
  5. `Summary & Statistics` — High-level cohort & revenue audit

---

## Database Schema Design

Data is structured across **6 normalized PostgreSQL tables** in Supabase with **Row Level Security (RLS)** enabled:

- **`vit_teams`** — Internal VIT team metadata, leader residence summary, referral code, fee, and verification status.
- **`non_vit_teams`** — External team metadata, college details, meal cart totals (`has_food`, `food_count`, `food_amount`), and status.
- **`all_participants`** — Unified participant directory linking every student (`team_id`) with role (`Leader` / `Member`), academic info, residence details, and meal flags.
- **`payments`** — Payment method, unique `utr_number`, transaction date, `amount_paid`, Supabase Storage `proof_file_path`, audit notes, and verification timestamps.
- **`team_referrals`** — Dedicated referral attribution log per team.
- **`app_settings`** — Key-value store managing dynamic `registration_deadline` and `edit_deadline` timestamps.

---

## Security Architecture

1. **Bot & Spam Prevention:** `/api/send-otp` requires a valid **Cloudflare Turnstile** challenge token verified server-side against `challenges.cloudflare.com/turnstile/v0/siteverify`.
2. **Tiered Rate Limiting:**
   - Global `/api/*`: `120 requests / min / IP`
   - Registration & Payment submission: `8 attempts / 15 min / IP`
   - OTP generation & verification: `5 attempts / 15 min / IP`
3. **Stateless Signed Tokens:** Verified leader emails receive an **HMAC-SHA256 signed token** (`vtok_<payload>.<sig>`, 4-hour expiry) verified on registration submission.
4. **Input & File Hardening:** Rejects HTML/script injection patterns across inputs, enforces unique team names and unique UTR numbers, and restricts receipt uploads by MIME type and 10 MB size ceiling.
5. **Protected Admin Routes:** All `/api/admin/*` management and export routes require Bearer token authentication validated by `requireAdminAuth`.

---

## API Overview

| Scope | Method & Endpoint | Description |
| :--- | :--- | :--- |
| **Public** | `GET /api/config` | Returns event config, pricing tiers, tracks, bank/UPI details, deadlines, and Turnstile site key |
| **Public** | `GET /api/upi-qr` | Generates a dynamic PNG/DataURL UPI QR code for custom team + meal amounts |
| **Auth / OTP** | `POST /api/send-otp` | Validates Cloudflare Turnstile token and emails a 6-digit OTP to the team leader |
| **Auth / OTP** | `POST /api/verify-otp` | Validates OTP and issues an HMAC-SHA256 signed verification token |
| **Registration** | `POST /api/register` | Creates VIT or Non-VIT team, participant records, and referral tracking |
| **Registration** | `POST /api/payment/submit` | Uploads receipt proof to Supabase Storage and records UTR payment for audit |
| **Registration** | `POST /api/registration/pay-later` | Saves incomplete registration and emails a direct payment-resume URL |
| **Team Self-Service** | `GET /api/registration/:registrationId` | Looks up team verification status and receipt summary |
| **Team Self-Service** | `GET /api/team/edit-info/:registrationId` | Fetches editable team/roster payload after leader-email or token check |
| **Team Self-Service** | `PUT /api/team/update` | Updates team/member details before `edit_deadline` |
| **Admin** | `POST /api/admin/login` / `logout` / `check-auth` | Manages organizer admin sessions |
| **Admin** | `GET /api/admin/metrics`, `/teams`, `/referrals` | Real-time dashboard statistics, filtered team queries, and referral counts |
| **Admin** | `POST /api/admin/verify` | Marks team `VERIFIED` or `REJECTED` and triggers status email |
| **Admin** | `PUT /api/admin/teams/:id`, `DELETE /api/admin/teams/:id` | Full admin override edit or permanent deletion |
| **Admin** | `GET /api/admin/export-excel`, `/export-csv` | Downloads formatted 5-sheet `.xlsx` workbook or `.csv` report |
| **Admin** | `GET/POST /api/admin/settings/*` | Views and updates live registration and team-edit deadlines |

---

## Project Structure

```text
CodeVerse 2.0/
├── server.js                        # Express 5 API server, rate limiters, Turnstile, auth & routes
├── db.js                            # Supabase PostgreSQL data access layer & SQLite sync
├── mailer.js                        # Google Apps Script + Nodemailer SMTP transactional emailer
├── excelExport.js                   # Multi-sheet styled ExcelJS workbook generator
├── migrate_database.js              # Data migration & snapshot backup utility
├── schema_migration_clean_final.sql # Production Supabase tables & RLS policies
├── package.json                     # Dependencies and runtime scripts
└── public/                          # Static frontend assets
    ├── index.html                   # Event landing page, schedule, FAQ, Track & Edit modals
    ├── register.html / app.js       # VIT internal multi-step registration & payment flow
    ├── register-non-vit.html / app-non-vit.js # External college flow + dynamic meal pass cart
    ├── admin.html / admin.js        # Organizer verification & payment audit dashboard
    └── styles.css / admin.css / print.css     # Responsive UI & printable receipt stylesheets
```

---

## Local Setup & Environment Variables

### 1. Prerequisites
- **Node.js** `v18+` (tested on `v24.13.0`)
- **Supabase** project with the 6 tables from [`schema_migration_clean_final.sql`](schema_migration_clean_final.sql) and a public Storage bucket named `receipts`

### 2. Installation
```bash
git clone <your-repository-url>
cd "CodeVerse 2.0"
npm install
```

### 3. Environment Configuration (`.env`)
Create a `.env` file in the project root:
```env
PORT=3000

# Supabase Configuration
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_ANON_KEY=your-supabase-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-supabase-service-role-key

# Email Automation (Apps Script primary + Gmail SMTP fallback)
EMAIL_USER=your-email@gmail.com
EMAIL_PASS=your-16-char-gmail-app-password
GOOGLE_SCRIPT_URL=https://script.google.com/macros/s/your-deployment-id/exec

# Admin Portal Credentials
ADMIN_USERNAME=your-admin-username
ADMIN_PASSWORD=your-strong-password

# Security & Bot Protection
SESSION_SECRET=your-hmac-signing-secret
TURNSTILE_SITE_KEY=your-cloudflare-turnstile-site-key
TURNSTILE_SECRET_KEY=your-cloudflare-turnstile-secret-key
```

### 4. Run Locally
```bash
# Production server
npm start

# Development server with file watch
npm run dev
```

Access locally:
- **Main Portal:** `http://localhost:3000`
- **Admin Dashboard:** `http://localhost:3000/admin`
