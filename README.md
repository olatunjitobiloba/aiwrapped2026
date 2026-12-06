# AIwrapped

**AIwrapped** gives you a Spotify Wrapped style yearly story across every AI account you use, with no login required.

Add multiple emails and AI services (ChatGPT, Claude Free, Claude Paid, Gemini, DeepSeek, Claude Code, OpenAI Codex, Antigravity, and GitHub Copilot) to see all your AI activity in one place.

## Stack
- `web/`: Next.js 15 App Router, Tailwind v4, Framer Motion, TanStack Query, Zod
- `backend/`: FastAPI, Pydantic v2, HS256 JWT verification, rate limiting, conversation parser, and `pytest` suite
- `backend/schema.sql`: Supabase PostgreSQL schema with UUID keys and strict RLS policies

## Local Development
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
