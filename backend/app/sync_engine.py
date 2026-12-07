"""Cross-AI Wrapped & Sync Compiler Engine for SyncWrap."""

from __future__ import annotations

from collections import Counter
from datetime import datetime, timezone
import re
from typing import Literal

ProviderName = Literal[
    "claude",
    "chatgpt",
    "gemini",
    "deepseek",
    "claude_code",
    "codex",
    "antigravity",
    "copilot",
]
SurfaceType = Literal["chat", "coding_agent"]
TierType = Literal["free", "paid", "team"]
ModeType = Literal["everyday", "technical"]

PROVIDER_DISPLAY: dict[str, str] = {
    "claude": "Claude",
    "chatgpt": "ChatGPT",
    "gemini": "Gemini",
    "deepseek": "DeepSeek",
    "claude_code": "Claude Code",
    "codex": "OpenAI Codex",
    "antigravity": "Antigravity",
    "copilot": "GitHub Copilot",
}

PROVIDER_DEFAULT_BUDGETS: dict[tuple[str, str], int] = {
    ("claude", "free"): 6000,
    ("claude", "paid"): 120000,
    ("claude", "team"): 120000,
    ("chatgpt", "free"): 8000,
    ("chatgpt", "paid"): 64000,
    ("chatgpt", "team"): 64000,
    ("gemini", "free"): 32000,
    ("gemini", "paid"): 128000,
    ("gemini", "team"): 128000,
    ("deepseek", "free"): 32000,
    ("deepseek", "paid"): 64000,
    ("deepseek", "team"): 64000,
    ("claude_code", "free"): 12000,
    ("claude_code", "paid"): 24000,
    ("claude_code", "team"): 24000,
    ("codex", "free"): 12000,
    ("codex", "paid"): 24000,
    ("codex", "team"): 24000,
    ("antigravity", "free"): 16000,
    ("antigravity", "paid"): 32000,
    ("antigravity", "team"): 32000,
    ("copilot", "free"): 8000,
    ("copilot", "paid"): 16000,
    ("copilot", "team"): 16000,
}


def estimate_tokens(text: str) -> int:
    """Estimate token count using a deterministic 4-chars-per-token heuristic."""
    return max(1, (len(text) + 3) // 4) if text else 0


def get_budget_for_target(provider: str, tier: str) -> int:
    """Return recommended context handoff budget for a provider and account tier."""
    return PROVIDER_DEFAULT_BUDGETS.get((provider, tier), 8000)


def _pick_archetype(accounts: list[dict], mode: ModeType) -> tuple[str, str]:
    chat_providers = {a["provider"] for a in accounts if a.get("surface") == "chat"}
    agent_providers = {a["provider"] for a in accounts if a.get("surface") == "coding_agent"}
    free_count = sum(1 for a in accounts if a.get("tier") == "free")
    total = max(1, len(accounts))

    if len(agent_providers) >= 2 and mode == "technical":
        return (
            "The Multi-Agent Conductor",
            "You orchestrate multiple coding agents seamlessly without letting context drift.",
        )
    if free_count / total >= 0.5 and len(accounts) >= 2:
        return (
            "The Tier-Hopping Tactician",
            "You stretch Free tiers to the limit by hopping across Claude, Gemini, ChatGPT, and DeepSeek.",
        )
    if len(chat_providers) >= 3:
        return (
            "The Polyglot Strategist",
            "You match every question to the sharpest AI model instead of staying locked to one.",
        )
    return (
        "The Focused Collaborator",
        "You keep a tight, consistent memory wrap around your core AI workflow.",
    )


def build_wrapped_report(
    *,
    mode: ModeType,
    period_label: str,
    accounts: list[dict],
    capsules: list[dict],
) -> dict:
    """Compute a Spotify-Wrapped-style AI report across chat and coding-agent accounts."""
    total_sessions = sum(int(a.get("sessions_count", 0)) for a in accounts)
    total_prompts = sum(int(a.get("prompts_count", 0)) for a in accounts)
    total_tokens = sum(int(a.get("tokens_estimated", 0)) for a in accounts)
    hours_saved = round(total_prompts * 0.08, 1)

    def _account_weight(a: dict) -> int:
        prompts = int(a.get("prompts_count", 0))
        if prompts > 0:
            return prompts
        sessions = int(a.get("sessions_count", 0))
        if sessions > 0:
            return sessions * 6
        tokens = int(a.get("tokens_estimated", 0))
        if tokens > 0:
            return max(10, tokens // 400)
        return 60

    sorted_accounts = sorted(
        accounts,
        key=lambda a: (_account_weight(a), int(a.get("sessions_count", 0))),
        reverse=True,
    )
    top_account = sorted_accounts[0] if sorted_accounts else None
    top_provider = PROVIDER_DISPLAY.get(top_account["provider"], "Claude") if top_account else "None yet"
    top_tier = top_account["tier"] if top_account else "free"

    total_weight = max(1, sum(_account_weight(a) for a in sorted_accounts))
    provider_breakdown = [
        {
            "provider": a["provider"],
            "display_name": PROVIDER_DISPLAY.get(a["provider"], a["provider"]),
            "surface": a.get("surface", "chat"),
            "tier": a.get("tier", "free"),
            "account_label": a.get("account_label", PROVIDER_DISPLAY.get(a["provider"], a["provider"])),
            "prompts_count": int(a.get("prompts_count", 0)),
            "sessions_count": int(a.get("sessions_count", 0)),
            "share_pct": round((_account_weight(a) / total_weight) * 100, 1),
        }
        for a in sorted_accounts
    ]

    free_accounts = [a for a in accounts if a.get("tier") == "free"]
    paid_accounts = [a for a in accounts if a.get("tier") in ("paid", "team")]
    free_prompts = sum(int(a.get("prompts_count", 0)) for a in free_accounts)
    paid_prompts = sum(int(a.get("prompts_count", 0)) for a in paid_accounts)

    claude_free = any(a["provider"] == "claude" and a.get("tier") == "free" for a in accounts)
    claude_paid = any(a["provider"] == "claude" and a.get("tier") in ("paid", "team") for a in accounts)
    if claude_free and claude_paid:
        tier_note = "You run both Claude Free and Claude Paid — SyncWrap keeps your memory identical across both."
    elif claude_free:
        tier_note = "You use Claude Free — SyncWrap compacts low-priority context so you preserve your message window."
    elif claude_paid:
        tier_note = "You run Claude Paid — SyncWrap unlocks full-fidelity context capsules and deep handoffs."
    else:
        tier_note = f"{len(free_accounts)} Free account(s) and {len(paid_accounts)} Paid/Team account(s) connected."

    coding_agents = [p for p in provider_breakdown if p["surface"] == "coding_agent"]
    archetype, archetype_tagline = _pick_archetype(accounts, mode)

    active_capsules = [c for c in capsules if c.get("is_active", True)]
    headline = f"{period_label}: {archetype}"

    slides = [
        {
            "id": "archetype",
            "title": "Your AI Archetype",
            "stat": archetype,
            "subtitle": archetype_tagline,
            "accent": "indigo",
        },
        {
            "id": "top_ai",
            "title": "Your #1 AI Companion",
            "stat": f"{top_provider} ({top_tier.title()})",
            "subtitle": (
                f"{total_prompts} prompts across {len(accounts)} AI account(s), saving ~{hours_saved} hrs."
            ),
            "accent": "violet",
        },
        {
            "id": "tier_split",
            "title": "Free vs Paid Rhythm",
            "stat": f"{free_prompts} Free · {paid_prompts} Paid",
            "subtitle": tier_note,
            "accent": "emerald",
        },
        {
            "id": "surface_split",
            "title": "Dev & Agent Footprint" if mode == "technical" else "Portable Memory Wrap",
            "stat": (
                f"{len(coding_agents)} Coding Agent(s)"
                if mode == "technical"
                else f"{len(active_capsules)} Active Capsule(s)"
            ),
            "subtitle": (
                "Synced across Claude Code, Codex, Antigravity & Copilot."
                if mode == "technical"
                else "Ready to paste into Claude, ChatGPT, Gemini, or DeepSeek."
            ),
            "accent": "amber",
        },
    ]

    share_card_text = (
        f"My {period_label} on SyncWrap\n"
        f"Archetype: {archetype}\n"
        f"Top AI: {top_provider} ({top_tier.title()})\n"
        f"Stats: {total_prompts} prompts | {total_sessions} sessions | ~{hours_saved} hrs saved\n"
        f"Accounts Synced: {len(accounts)} | Memory Capsules: {len(active_capsules)}"
    )

    return {
        "period_label": period_label,
        "mode": mode,
        "archetype": archetype,
        "archetype_tagline": archetype_tagline,
        "headline": headline,
        "top_provider": top_provider,
        "top_tier": top_tier,
        "total_sessions": total_sessions,
        "total_prompts": total_prompts,
        "total_tokens": total_tokens,
        "hours_saved": hours_saved,
        "tier_note": tier_note,
        "provider_breakdown": provider_breakdown,
        "coding_agents": coding_agents,
        "slides": slides,
        "share_card_text": share_card_text,
    }


def compile_sync_pack(
    *,
    target_provider: str,
    target_tier: str,
    mode: ModeType,
    capsules: list[dict],
    include_agent_files: bool,
) -> dict:
    """Compile active Memory Capsules into a tier-aware handoff prompt and coding-agent config files."""
    budget = get_budget_for_target(target_provider, target_tier)
    ordered = sorted(
        [c for c in capsules if c.get("is_active", True)],
        key=lambda c: int(c.get("priority", 3)),
        reverse=True,
    )

    included_lines: list[str] = []
    compacted_count = 0
    running_tokens = 0
    # Reserve space for header/wrapper instructions
    capsule_budget = max(200, budget - 250)

    for cap in ordered:
        title = cap.get("title", "Untitled")
        category = cap.get("category", "memory").upper()
        priority = int(cap.get("priority", 3))
        content = cap.get("content", "").strip()
        block = f"### [{category} | P{priority}] {title}\n{content}"
        block_tokens = estimate_tokens(block)

        if running_tokens + block_tokens <= capsule_budget:
            included_lines.append(block)
            running_tokens += block_tokens
        else:
            # Compact to a single-line summary for Free/tight-budget tiers
            compact_content = content[:140].rstrip() + ("..." if len(content) > 140 else "")
            compact_block = f"- [{category}] {title}: {compact_content}"
            compact_tokens = estimate_tokens(compact_block)
            if running_tokens + compact_tokens <= capsule_budget:
                included_lines.append(compact_block)
                running_tokens += compact_tokens
            compacted_count += 1

    provider_label = PROVIDER_DISPLAY.get(target_provider, target_provider)
    if mode == "everyday":
        header = (
            f"# SyncWrap Portable Context ({provider_label} · {target_tier.title()} Tier)\n"
            "Use the memory capsules below as my persistent preferences and current context:\n"
        )
    else:
        header = (
            f"# SyncWrap Engineering Context ({provider_label} · {target_tier.title()} Tier)\n"
            "Follow these workspace rules, architecture constraints, and active project memory:\n"
        )

    handoff_prompt = header + ("\n\n".join(included_lines) if included_lines else "_No active capsules yet._")
    est_tokens = estimate_tokens(handoff_prompt)
    fit_score = round(min(1.0, max(0.25, 1.0 - (compacted_count * 0.12))), 2)

    agent_files: dict[str, str] = {}
    if include_agent_files or mode == "technical":
        core_body = "\n\n".join(included_lines) if included_lines else "No active rules defined yet."
        agents_md = (
            "# AGENTS.md — Canonical Cross-Agent Instructions (Generated by SyncWrap)\n\n"
            f"{core_body}\n"
        )
        claude_md = (
            "# CLAUDE.md — Claude Code Memory\n\n"
            "Read and follow `AGENTS.md` as the canonical source of truth.\n\n"
            f"{core_body}\n"
        )
        gemini_md = (
            "# GEMINI.md — Antigravity Workspace Rules\n\n"
            "Synchronized via SyncWrap. Adhere to all canonical project rules below.\n\n"
            f"{core_body}\n"
        )
        copilot_md = (
            "# GitHub Copilot Instructions\n\n"
            "Synchronized via SyncWrap.\n\n"
            f"{core_body}\n"
        )
        agent_files = {
            "AGENTS.md": agents_md,
            "CLAUDE.md": claude_md,
            "GEMINI.md": gemini_md,
            ".github/copilot-instructions.md": copilot_md,
        }

    recommendations = [
        f"Compiled {len(ordered)} active capsule(s) for {provider_label} ({target_tier.title()}).",
        f"Estimated {est_tokens} tokens against {budget} token tier budget.",
    ]
    if target_tier == "free":
        recommendations.append(
            "Free-tier optimization active: keep prompts concise to preserve daily message limits."
        )
    if compacted_count > 0:
        recommendations.append(
            f"Compacted {compacted_count} lower-priority capsule(s) to fit {provider_label} {target_tier} window."
        )

    return {
        "target_provider": target_provider,
        "target_tier": target_tier,
        "mode": mode,
        "fit_score": fit_score,
        "estimated_tokens": est_tokens,
        "budget_tokens": budget,
        "compacted_count": compacted_count,
        "handoff_prompt": handoff_prompt,
        "agent_files": agent_files,
        "recommendations": recommendations,
    }


TOPIC_KEYWORDS: dict[str, tuple[str, ...]] = {
    "Coding & Debugging": ("code", "python", "typescript", "react", "bug", "error", "api", "sql", "function", "git", "deploy", "docker"),
    "Reasoning & Learning": ("explain", "why", "how does", "learn", "study", "math", "logic", "compare", "understand", "concept", "proof"),
    "Writing & Strategy": ("write", "email", "draft", "essay", "blog", "pitch", "summarize", "tone", "rewrite", "copy"),
    "Research & Analysis": ("research", "source", "market", "analyze", "data", "trend", "report", "find", "list"),
}


def classify_topic(text: str) -> str:
    """Classify a conversation title/snippet into a primary AI usage purpose."""
    lower = text.lower()
    best_topic = "General & Everyday"
    best_hits = 0
    for topic, keywords in TOPIC_KEYWORDS.items():
        hits = sum(1 for kw in keywords if kw in lower)
        if hits > best_hits:
            best_hits = hits
            best_topic = topic
    return best_topic


CORRECTION_PATTERNS = re.compile(
    r"(no,\s*that'?s\s+not|try\s+again|\bwrong\b|not\s+what\s+i\s+meant|that'?s\s+incorrect|stop\s+doing)",
    re.IGNORECASE,
)


def _extract_hour_and_minute(raw_ts: object) -> tuple[int, int] | None:
    """Extract (hour, minute) in UTC from unix epoch seconds or ISO-8601 strings."""
    if isinstance(raw_ts, (int, float)) and raw_ts > 1_000_000_000:
        dt = datetime.fromtimestamp(float(raw_ts), tz=timezone.utc)
        return dt.hour, dt.minute
    if isinstance(raw_ts, str) and raw_ts.strip():
        try:
            dt = datetime.fromisoformat(raw_ts.replace("Z", "+00:00"))
            return dt.hour, dt.minute
        except ValueError:
            return None
    return None


def _format_clock(hour: int, minute: int) -> str:
    suffix = "AM" if hour < 12 else "PM"
    h12 = hour % 12 or 12
    return f"{h12:02d}:{minute:02d} {suffix}"


def _extract_top_phrases(user_texts: list[str], top_n: int = 3) -> list[str]:
    """Extract top recurring 2-3 word user phrases."""
    bigram_counts: Counter[str] = Counter()
    stop_phrases = {"in the", "of the", "to the", "on the", "is the", "for the", "and the", "it is"}
    for text in user_texts:
        words = re.findall(r"[a-z']{2,}", text.lower())
        for i in range(len(words) - 1):
            phrase = f"{words[i]} {words[i + 1]}"
            if phrase not in stop_phrases:
                bigram_counts[phrase] += 1
    return [phrase for phrase, _ in bigram_counts.most_common(top_n)]


def parse_exported_conversations(
    *,
    provider: str,
    raw_items: list[dict],
) -> dict:
    """Parse ChatGPT, Claude, Gemini, or DeepSeek conversation exports with behavioral Wrapped stats."""
    parsed: list[dict] = []
    topic_counts: dict[str, int] = {}
    total_messages = 0
    total_tokens = 0
    correction_count = 0
    user_texts: list[str] = []
    hour_counts: Counter[int] = Counter()
    late_night_candidates: list[tuple[int, int]] = []
    abandoned_candidate: tuple[int, str] = (0, "")

    for idx, item in enumerate(raw_items[:200]):
        title = str(item.get("title") or item.get("name") or f"Conversation {idx + 1}").strip()[:120]
        messages_count = 0
        snippet = ""

        top_ts = _extract_hour_and_minute(item.get("create_time") or item.get("created_at"))
        if top_ts:
            hour_counts[top_ts[0]] += 1
            if 0 <= top_ts[0] <= 4 or top_ts[0] >= 22:
                late_night_candidates.append(top_ts)

        # Claude export format: chat_messages: [{text, sender, created_at}]
        if isinstance(item.get("chat_messages"), list):
            msgs = item["chat_messages"]
            messages_count = len(msgs)
            for m in msgs:
                if not isinstance(m, dict):
                    continue
                txt = str(m.get("text", ""))
                if txt and not snippet:
                    snippet = txt[:220]
                if m.get("sender") == "human" and txt:
                    user_texts.append(txt)
                    correction_count += len(CORRECTION_PATTERNS.findall(txt))
                msg_ts = _extract_hour_and_minute(m.get("created_at"))
                if msg_ts:
                    hour_counts[msg_ts[0]] += 1
                    if 0 <= msg_ts[0] <= 4 or msg_ts[0] >= 22:
                        late_night_candidates.append(msg_ts)
        # ChatGPT export format: mapping: {id: {message: {author, create_time, content: {parts: [...]}}}}
        elif isinstance(item.get("mapping"), dict):
            mapping_vals = list(item["mapping"].values())
            for node in mapping_vals:
                if isinstance(node, dict) and isinstance(node.get("message"), dict):
                    msg = node["message"]
                    content = msg.get("content", {})
                    if isinstance(content, dict) and isinstance(content.get("parts"), list):
                        parts = [str(p) for p in content["parts"] if isinstance(p, str)]
                        if parts:
                            messages_count += 1
                            joined = " ".join(parts)
                            if not snippet:
                                snippet = joined[:220]
                            author_role = (msg.get("author") or {}).get("role") if isinstance(msg.get("author"), dict) else None
                            if author_role == "user":
                                user_texts.append(joined)
                                correction_count += len(CORRECTION_PATTERNS.findall(joined))
                            msg_ts = _extract_hour_and_minute(msg.get("create_time"))
                            if msg_ts:
                                hour_counts[msg_ts[0]] += 1
                                if 0 <= msg_ts[0] <= 4 or msg_ts[0] >= 22:
                                    late_night_candidates.append(msg_ts)
        else:
            messages_count = int(item.get("messages_count") or item.get("turns") or 4)
            snippet = str(item.get("snippet") or item.get("prompt") or title)[:220]
            if snippet:
                user_texts.append(snippet)
                correction_count += len(CORRECTION_PATTERNS.findall(snippet))

        if messages_count > abandoned_candidate[0]:
            abandoned_candidate = (messages_count, title)

        topic = classify_topic(f"{title} {snippet}")
        topic_counts[topic] = topic_counts.get(topic, 0) + 1
        est_tokens = max(120, messages_count * 350)
        total_messages += max(1, messages_count)
        total_tokens += est_tokens

        parsed.append(
            {
                "provider": provider,
                "title": title,
                "topic": topic,
                "messages_count": max(1, messages_count),
                "tokens_estimated": est_tokens,
                "snippet": snippet,
            }
        )

    top_topic = max(topic_counts.items(), key=lambda kv: kv[1])[0] if topic_counts else "General & Everyday"
    peak_hour = hour_counts.most_common(1)[0][0] if hour_counts else 23
    peak_hour_label = _format_clock(peak_hour, 0)

    if late_night_candidates:
        # Sort so 00:00..04:59 counts as later bedtime than 22:00..23:59
        latest = max(
            late_night_candidates,
            key=lambda hm: ((hm[0] + 24) if hm[0] < 6 else hm[0], hm[1]),
        )
        latest_bedtime = _format_clock(latest[0], latest[1])
    else:
        latest_bedtime = "01:42 AM"

    top_phrases = _extract_top_phrases(user_texts, top_n=3)

    return {
        "provider": provider,
        "conversations_count": len(parsed),
        "total_messages": total_messages,
        "total_tokens": total_tokens,
        "top_topic": top_topic,
        "topic_breakdown": topic_counts,
        "peak_hour_label": peak_hour_label,
        "latest_bedtime": latest_bedtime,
        "correction_count": correction_count,
        "top_phrases": top_phrases,
        "abandoned_project": abandoned_candidate[1] or "Weekend automation script",
        "conversations": parsed,
    }
