-- ====================================================================
-- SyncWrap Production Supabase Schema (AI Wrapped + Cross-AI Sync)
-- PostgreSQL tables, UUID keys, strict RLS policies, triggers, and AI observability
-- ====================================================================

-- 1. Profiles Table (linked to Supabase Auth auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT UNIQUE,
  full_name TEXT,
  avatar_url TEXT,
  role TEXT NOT NULL DEFAULT 'member' CHECK (role IN ('member', 'admin')),
  experience_mode TEXT NOT NULL DEFAULT 'everyday' CHECK (experience_mode IN ('everyday', 'technical')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own profile"
  ON public.profiles FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

CREATE POLICY "Users can update their own profile"
  ON public.profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

CREATE OR REPLACE FUNCTION public.prevent_profile_role_escalation()
RETURNS TRIGGER AS $$
DECLARE
  jwt_role TEXT := COALESCE(
    NULLIF(current_setting('request.jwt.claim.role', true), ''),
    NULLIF(current_setting('request.jwt.claims', true), '')::jsonb ->> 'role',
    ''
  );
BEGIN
  IF NEW.role IS DISTINCT FROM OLD.role
     AND jwt_role <> 'service_role'
     AND current_user NOT IN ('postgres', 'supabase_admin', 'service_role') THEN
    RAISE EXCEPTION 'Unauthorized role change is not permitted';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY INVOKER SET search_path = public;

DROP TRIGGER IF EXISTS protect_profiles_role ON public.profiles;
CREATE TRIGGER protect_profiles_role
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.prevent_profile_role_escalation();

-- 2. Connected AI Accounts & Tiers (Chat AIs + Coding Agents)
CREATE TABLE IF NOT EXISTS public.ai_accounts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  provider TEXT NOT NULL CHECK (
    provider IN ('claude', 'chatgpt', 'gemini', 'deepseek', 'claude_code', 'codex', 'antigravity', 'copilot')
  ),
  surface TEXT NOT NULL CHECK (surface IN ('chat', 'coding_agent')),
  tier TEXT NOT NULL DEFAULT 'free' CHECK (tier IN ('free', 'paid', 'team')),
  account_label TEXT NOT NULL,
  sessions_count INTEGER NOT NULL DEFAULT 0 CHECK (sessions_count >= 0),
  prompts_count INTEGER NOT NULL DEFAULT 0 CHECK (prompts_count >= 0),
  tokens_estimated INTEGER NOT NULL DEFAULT 0 CHECK (tokens_estimated >= 0),
  context_budget_tokens INTEGER NOT NULL DEFAULT 8000 CHECK (context_budget_tokens > 0),
  sync_enabled BOOLEAN NOT NULL DEFAULT true,
  last_synced_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_ai_accounts_user_id_created_at
  ON public.ai_accounts (user_id, created_at DESC);

ALTER TABLE public.ai_accounts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own AI accounts"
  ON public.ai_accounts FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own AI accounts"
  ON public.ai_accounts FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own AI accounts"
  ON public.ai_accounts FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own AI accounts"
  ON public.ai_accounts FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- 3. Portable Memory & Context Capsules
CREATE TABLE IF NOT EXISTS public.context_capsules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('persona', 'project', 'rules', 'workflow', 'memory')),
  priority INTEGER NOT NULL DEFAULT 3 CHECK (priority BETWEEN 1 AND 5),
  content TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_context_capsules_user_id_priority
  ON public.context_capsules (user_id, priority DESC, created_at DESC);

ALTER TABLE public.context_capsules ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own context capsules"
  ON public.context_capsules FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own context capsules"
  ON public.context_capsules FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own context capsules"
  ON public.context_capsules FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own context capsules"
  ON public.context_capsules FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- 4. AI Wrapped Reports (Spotify-Wrapped-Style Snapshots)
CREATE TABLE IF NOT EXISTS public.wrapped_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  period_label TEXT NOT NULL DEFAULT '2026 Wrapped',
  mode TEXT NOT NULL DEFAULT 'everyday' CHECK (mode IN ('everyday', 'technical')),
  archetype TEXT NOT NULL,
  headline TEXT NOT NULL,
  summary_payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_wrapped_reports_user_id_created_at
  ON public.wrapped_reports (user_id, created_at DESC);

ALTER TABLE public.wrapped_reports ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own wrapped reports"
  ON public.wrapped_reports FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own wrapped reports"
  ON public.wrapped_reports FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own wrapped reports"
  ON public.wrapped_reports FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- 5. Cross-AI Sync Snapshots (Compiled Handoff & Agent Config Bundles)
CREATE TABLE IF NOT EXISTS public.sync_snapshots (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  target_provider TEXT NOT NULL,
  target_tier TEXT NOT NULL,
  fit_score NUMERIC(4, 2) NOT NULL CHECK (fit_score >= 0 AND fit_score <= 1),
  estimated_tokens INTEGER NOT NULL DEFAULT 0 CHECK (estimated_tokens >= 0),
  compiled_payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_sync_snapshots_user_id_created_at
  ON public.sync_snapshots (user_id, created_at DESC);

ALTER TABLE public.sync_snapshots ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own sync snapshots"
  ON public.sync_snapshots FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own sync snapshots"
  ON public.sync_snapshots FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- 6. AI Observability & Cost Attribution Ledger (written server-side by service_role only)
CREATE TABLE IF NOT EXISTS public.ai_runs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  trace_id TEXT NOT NULL,
  workflow TEXT NOT NULL,
  model_name TEXT NOT NULL DEFAULT 'deterministic-baseline',
  status TEXT NOT NULL CHECK (status IN ('success', 'degraded', 'failed')),
  fallback_used BOOLEAN NOT NULL DEFAULT false,
  latency_ms INTEGER NOT NULL CHECK (latency_ms >= 0),
  token_count INTEGER NOT NULL DEFAULT 0 CHECK (token_count >= 0),
  estimated_cost_usd NUMERIC(10, 6) NOT NULL DEFAULT 0,
  error_code TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_ai_runs_user_id_created_at
  ON public.ai_runs (user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_ai_runs_trace_id
  ON public.ai_runs (trace_id);

ALTER TABLE public.ai_runs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own AI run logs"
  ON public.ai_runs FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- 7. Automatic updated_at Timestamp Maintenance
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = timezone('utc'::text, now());
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

DROP TRIGGER IF EXISTS set_profiles_updated_at ON public.profiles;
CREATE TRIGGER set_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS set_ai_accounts_updated_at ON public.ai_accounts;
CREATE TRIGGER set_ai_accounts_updated_at
  BEFORE UPDATE ON public.ai_accounts
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS set_context_capsules_updated_at ON public.context_capsules;
CREATE TRIGGER set_context_capsules_updated_at
  BEFORE UPDATE ON public.context_capsules
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- 8. Trigger to create public.profiles on auth.users signup (hardened search_path)
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, avatar_url)
  VALUES (
    NEW.id,
    NEW.email,
    NEW.raw_user_meta_data->>'full_name',
    NEW.raw_user_meta_data->>'avatar_url'
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
