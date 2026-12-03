-- ============================================================================
-- CodeVerse 2.0 — Production Supabase PostgreSQL Schema & RLS Policies
-- ============================================================================
-- Run this script once in a fresh Supabase project:
--   Supabase Dashboard -> SQL Editor -> New Query -> Paste & Run
-- Also create a public Storage bucket named: receipts
-- ============================================================================

-- 1. VIT Internal Teams
CREATE TABLE IF NOT EXISTS public.vit_teams (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    registration_id TEXT UNIQUE NOT NULL,
    team_name TEXT NOT NULL,
    track TEXT,
    project_title TEXT,
    member_count INTEGER DEFAULT 2,
    status TEXT DEFAULT 'PENDING_PAYMENT',
    leader_name TEXT,
    leader_reg_number TEXT,
    leader_email TEXT,
    leader_phone TEXT,
    leader_residence_type TEXT DEFAULT 'HOSTELLER',
    leader_hostel_block TEXT,
    leader_room_no TEXT,
    leader_day_scholar_location TEXT,
    referral TEXT,
    total_fee NUMERIC DEFAULT 250,
    payment_status TEXT DEFAULT 'PENDING_PAYMENT',
    utr_number TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. External (Non-VIT) Teams
CREATE TABLE IF NOT EXISTS public.non_vit_teams (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    registration_id TEXT UNIQUE NOT NULL,
    team_name TEXT NOT NULL,
    track TEXT,
    project_title TEXT,
    member_count INTEGER DEFAULT 2,
    status TEXT DEFAULT 'PENDING_PAYMENT',
    leader_name TEXT,
    leader_college_name TEXT,
    leader_email TEXT,
    leader_phone TEXT,
    leader_year_of_study TEXT,
    leader_degree TEXT,
    has_food BOOLEAN DEFAULT false,
    food_count INTEGER DEFAULT 0,
    food_amount NUMERIC DEFAULT 0,
    total_fee NUMERIC DEFAULT 250,
    referral TEXT,
    payment_status TEXT DEFAULT 'PENDING_PAYMENT',
    utr_number TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Unified Participants Directory
CREATE TABLE IF NOT EXISTS public.all_participants (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    team_id UUID NOT NULL,
    registration_id TEXT NOT NULL,
    team_name TEXT NOT NULL,
    category TEXT NOT NULL,
    is_leader BOOLEAN DEFAULT false,
    role TEXT DEFAULT 'Member',
    full_name TEXT NOT NULL,
    college_name TEXT,
    reg_number TEXT,
    college_email TEXT NOT NULL,
    phone TEXT,
    year_of_study TEXT,
    degree TEXT,
    residence_type TEXT,
    hostel_block TEXT,
    room_no TEXT,
    day_scholar_location TEXT,
    residence_address TEXT,
    wants_food BOOLEAN DEFAULT false,
    payment_status TEXT DEFAULT 'PENDING_PAYMENT',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. Payment Receipts & Verification Ledger
CREATE TABLE IF NOT EXISTS public.payments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    team_id UUID,
    registration_id TEXT,
    payment_method TEXT,
    utr_number TEXT,
    transaction_date TEXT,
    amount_paid NUMERIC,
    currency TEXT DEFAULT 'INR',
    proof_file_path TEXT,
    status TEXT DEFAULT 'PENDING',
    admin_notes TEXT,
    submitted_at TIMESTAMPTZ DEFAULT NOW(),
    verified_at TIMESTAMPTZ,
    verified_by TEXT
);

-- 5. Campus Referral Attribution
CREATE TABLE IF NOT EXISTS public.team_referrals (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    team_name TEXT NOT NULL,
    referral TEXT,
    registration_id TEXT,
    team_id UUID,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 6. Dynamic Event Configuration (Registration & Edit Deadlines)
CREATE TABLE IF NOT EXISTS public.app_settings (
    key TEXT PRIMARY KEY,
    value TEXT,
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_all_participants_team_id ON public.all_participants(team_id);
CREATE INDEX IF NOT EXISTS idx_all_participants_email ON public.all_participants(LOWER(college_email));
CREATE INDEX IF NOT EXISTS idx_payments_team_id ON public.payments(team_id);
CREATE INDEX IF NOT EXISTS idx_payments_utr ON public.payments(utr_number);
CREATE INDEX IF NOT EXISTS idx_team_referrals_referral ON public.team_referrals(referral);

-- Enable Row Level Security (RLS)
ALTER TABLE public.vit_teams ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.non_vit_teams ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.all_participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.team_referrals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.app_settings ENABLE ROW LEVEL SECURITY;

-- Policies: Full access for backend service_role, read-only for public anon/authenticated
DROP POLICY IF EXISTS "vit_teams_service_role" ON public.vit_teams;
CREATE POLICY "vit_teams_service_role" ON public.vit_teams FOR ALL TO service_role USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "vit_teams_public_read" ON public.vit_teams;
CREATE POLICY "vit_teams_public_read" ON public.vit_teams FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "non_vit_teams_service_role" ON public.non_vit_teams;
CREATE POLICY "non_vit_teams_service_role" ON public.non_vit_teams FOR ALL TO service_role USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "non_vit_teams_public_read" ON public.non_vit_teams;
CREATE POLICY "non_vit_teams_public_read" ON public.non_vit_teams FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "all_participants_service_role" ON public.all_participants;
CREATE POLICY "all_participants_service_role" ON public.all_participants FOR ALL TO service_role USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "all_participants_public_read" ON public.all_participants;
CREATE POLICY "all_participants_public_read" ON public.all_participants FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "payments_service_role" ON public.payments;
CREATE POLICY "payments_service_role" ON public.payments FOR ALL TO service_role USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "payments_public_read" ON public.payments;
CREATE POLICY "payments_public_read" ON public.payments FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "team_referrals_service_role" ON public.team_referrals;
CREATE POLICY "team_referrals_service_role" ON public.team_referrals FOR ALL TO service_role USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "team_referrals_public_read" ON public.team_referrals;
CREATE POLICY "team_referrals_public_read" ON public.team_referrals FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "app_settings_service_role" ON public.app_settings;
CREATE POLICY "app_settings_service_role" ON public.app_settings FOR ALL TO service_role USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "app_settings_public_read" ON public.app_settings;
CREATE POLICY "app_settings_public_read" ON public.app_settings FOR SELECT TO anon, authenticated USING (true);
