# SyncWrap — AI Wrapped & Cross-AI Sync Hub

**SyncWrap** is **Spotify Wrapped for AI**, paired with a **Cross-AI Memory & Agent Config Sync Engine**.

It works for both **non-technical (Everyday)** and **technical (Dev & Agent)** users across:
- **Chat AIs:** Claude (Free & Paid), ChatGPT, Gemini, DeepSeek
- **Coding Agents:** Claude Code (`CLAUDE.md`), OpenAI Codex (`AGENTS.md`), Antigravity (`GEMINI.md`), GitHub Copilot (`.github/copilot-instructions.md`)

## Architecture
- `web/`: Next.js 15 App Router, Tailwind v4, TanStack Query, Zod, `@supabase/ssr`
- `backend/`: FastAPI, Pydantic v2, HS256 Supabase JWT auth, sliding-window rate limiting, injection sanitization, tier-aware context compiler, `ai_runs` observability, and `pytest` suite
- `backend/schema.sql`: Supabase PostgreSQL schema with UUID keys, strict `TO authenticated` RLS policies, role-escalation protection, and triggers

## Quick Local Run
1. **Backend:**
   ```bash
   cd backend
   pip install -r requirements.txt
   uvicorn app.main:app --reload --port 8000
   ```
2. **Frontend:**
   ```bash
   cd web
   npm install
   npm run dev
   ```
