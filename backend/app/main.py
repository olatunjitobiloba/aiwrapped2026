"""FastAPI AI backend starter following IKSF and Meta-Blueprint standards."""

from __future__ import annotations

import base64
import hashlib
import hmac
import json
import logging
import os
import re
import time
from collections import defaultdict, deque
from threading import Lock
from typing import Any
from uuid import UUID, uuid4

from dotenv import load_dotenv
from fastapi import Depends, FastAPI, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from pydantic import BaseModel, Field, field_validator

from app.sync_engine import (
    ModeType,
    ProviderName,
    SurfaceType,
    TierType,
    build_wrapped_report,
    compile_sync_pack,
    parse_exported_conversations,
)

load_dotenv()

LOG_LEVEL = os.getenv("LOG_LEVEL", "INFO").upper()
logging.basicConfig(
    level=getattr(logging, LOG_LEVEL, logging.INFO),
    format="%(asctime)s %(levelname)s %(name)s %(message)s",
)
logger = logging.getLogger("iksf.ai_backend")

MAX_PAYLOAD_KEYS = 50
MAX_DEPTH = 5
MAX_NODES = 200
MAX_TEXT_LENGTH = 2000
MAX_PAYLOAD_BYTES = 32768

# Defense-in-depth marker detection; primary safety relies on strict JSON separation and schema checks.
INJECTION_PATTERN = re.compile(
    r"(ignore\s+(?:all\s+|any\s+|previous\s+)+instructions|disregard\s+prior|"
    r"(?:^|\s)(?:system|developer)\s*:|<\s*/?\s*system\s*>|<\|im_start\|>)",
    re.IGNORECASE,
)

bearer_scheme = HTTPBearer(auto_error=False)
_rate_limit_lock = Lock()
_request_timestamps: dict[str, deque[float]] = defaultdict(deque)


def _parse_allowed_origins(raw: str) -> list[str]:
    origins = [origin.strip() for origin in raw.split(",") if origin.strip()]
    # Never combine wildcard '*' with allow_credentials=True.
    return [origin for origin in origins if origin != "*"]


app = FastAPI(
    title=os.getenv("APP_NAME", "IKSF AI Engine"),
    version="1.2.0",
    description="Python AI backend deployed on Render, integrated with Supabase and Vercel.",
)

allowed_origins = _parse_allowed_origins(os.getenv("ALLOWED_ORIGINS", "http://localhost:3000"))

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type"],
)


class HealthResponse(BaseModel):
    status: str
    service: str
    version: str


class AnalysisRequest(BaseModel):
    payload: dict[str, Any] = Field(..., description="Structured input payload for AI evaluation")

    @field_validator("payload")
    @classmethod
    def validate_payload_bounds(cls, value: dict[str, Any]) -> dict[str, Any]:
        """Enforce key count, recursion depth, total node count, string length, and byte caps."""
        if not value:
            raise ValueError("payload must include at least one field")
        if len(value) > MAX_PAYLOAD_KEYS:
            raise ValueError(f"payload exceeds max top-level key limit ({MAX_PAYLOAD_KEYS})")

        serialized_size = len(json.dumps(value, separators=(",", ":"), default=str).encode("utf-8"))
        if serialized_size > MAX_PAYLOAD_BYTES:
            raise ValueError(f"payload exceeds max serialized size ({MAX_PAYLOAD_BYTES} bytes)")

        node_count = 0

        def walk(node: Any, depth: int) -> None:
            nonlocal node_count
            if depth > MAX_DEPTH:
                raise ValueError(f"payload exceeds max nesting depth ({MAX_DEPTH})")
            node_count += 1
            if node_count > MAX_NODES:
                raise ValueError(f"payload exceeds max node count ({MAX_NODES})")

            if isinstance(node, dict):
                for k, v in node.items():
                    if not isinstance(k, str) or len(k) > MAX_TEXT_LENGTH:
                        raise ValueError(f"dict key exceeds max length ({MAX_TEXT_LENGTH})")
                    walk(v, depth + 1)
            elif isinstance(node, list):
                for item in node:
                    walk(item, depth + 1)
            elif isinstance(node, str) and len(node) > MAX_TEXT_LENGTH:
                raise ValueError(f"string value exceeds max length ({MAX_TEXT_LENGTH})")

        walk(value, 1)
        return value


class AnalysisResponse(BaseModel):
    status: str
    trace_id: str
    user_id: str
    latency_ms: int
    fallback_used: bool
    prediction_score: float = Field(..., ge=0.0, le=1.0)
    summary: str
    recommendations: list[str]


def _b64url_decode(segment: str) -> bytes:
    padding = "=" * (-len(segment) % 4)
    return base64.urlsafe_b64decode(segment + padding)


def verify_supabase_jwt(token: str, secret: str) -> UUID:
    """Verify HS256 Supabase JWT signature and expiration, returning the authenticated UUID sub claim."""
    parts = token.split(".")
    if len(parts) != 3:
        raise ValueError("Invalid token format")

    header_b64, payload_b64, sig_b64 = parts
    try:
        header = json.loads(_b64url_decode(header_b64))
        claims = json.loads(_b64url_decode(payload_b64))
        signature = _b64url_decode(sig_b64)
    except Exception as exc:
        raise ValueError("Malformed token encoding") from exc

    if not isinstance(header, dict) or not isinstance(claims, dict):
        raise ValueError("Invalid token JSON structure")

    if header.get("alg") != "HS256":
        raise ValueError("Unsupported JWT algorithm")

    signing_input = f"{header_b64}.{payload_b64}".encode("ascii")
    expected_sig = hmac.new(secret.encode("utf-8"), signing_input, hashlib.sha256).digest()
    if not hmac.compare_digest(signature, expected_sig):
        raise ValueError("Invalid token signature")

    exp = claims.get("exp")
    if isinstance(exp, bool) or not isinstance(exp, (int, float)) or exp <= time.time():
        raise ValueError("Token expired")

    sub = claims.get("sub")
    if not isinstance(sub, str):
        raise ValueError("Missing subject claim")

    return UUID(sub)


def get_current_user_id(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
) -> UUID:
    """Authenticate caller using verified Supabase JWT; fail closed if server secret is absent."""
    jwt_secret = os.getenv("SUPABASE_JWT_SECRET", "").strip()
    if not jwt_secret:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Authentication verifier is not configured.",
        )

    if credentials is None or credentials.scheme.lower() != "bearer":
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Missing or invalid Authorization Bearer token.",
        )

    try:
        return verify_supabase_jwt(credentials.credentials, jwt_secret)
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired authentication token.",
        ) from exc


def enforce_rate_limit(user_id: UUID = Depends(get_current_user_id)) -> UUID:
    """Enforce per-user sliding-window request rate limiting."""
    max_requests = int(os.getenv("RATE_LIMIT_MAX_REQUESTS", "60"))
    window_seconds = int(os.getenv("RATE_LIMIT_WINDOW_SECONDS", "60"))
    now = time.monotonic()
    key = str(user_id)

    with _rate_limit_lock:
        bucket = _request_timestamps[key]
        while bucket and now - bucket[0] >= window_seconds:
            bucket.popleft()
        if len(bucket) >= max_requests:
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail="Rate limit exceeded. Retry shortly.",
            )
        bucket.append(now)

    return user_id


def sanitize_untrusted_text(raw_text: str) -> tuple[str, bool]:
    """Neutralize prompt-injection directive markers in untrusted user text."""
    had_marker = bool(INJECTION_PATTERN.search(raw_text))
    cleaned = INJECTION_PATTERN.sub("[redacted-directive]", raw_text) if had_marker else raw_text
    return cleaned.strip(), had_marker


def _sanitize_recursive(node: Any) -> tuple[Any, bool, int]:
    """Recursively inspect dict keys, nested dicts, and lists; returns (clean, flagged, leaf_count)."""
    if isinstance(node, dict):
        flagged = False
        populated_leaves = 0
        clean_dict: dict[str, Any] = {}
        for k, v in node.items():
            clean_key, key_flagged = sanitize_untrusted_text(k)
            clean_val, val_flagged, val_count = _sanitize_recursive(v)
            flagged = flagged or key_flagged or val_flagged
            populated_leaves += val_count
            clean_dict[clean_key] = clean_val
        return clean_dict, flagged, populated_leaves

    if isinstance(node, list):
        flagged = False
        populated_leaves = 0
        clean_list: list[Any] = []
        for item in node:
            clean_item, item_flagged, item_count = _sanitize_recursive(item)
            flagged = flagged or item_flagged
            populated_leaves += item_count
            clean_list.append(clean_item)
        return clean_list, flagged, populated_leaves

    if isinstance(node, str):
        clean_str, str_flagged = sanitize_untrusted_text(node)
        count = 1 if clean_str != "" else 0
        return clean_str, str_flagged, count

    count = 0 if node is None else 1
    return node, False, count


def evaluate_payload_with_fallback(payload: dict[str, Any]) -> tuple[float, list[str], bool]:
    """Compute a normalized signal score across nested fields with degraded fallback signaling."""
    clean_payload, flagged_injection, populated_count = _sanitize_recursive(payload)
    total_top_keys = max(1, len(clean_payload))
    baseline_score = min(1.0, round(populated_count / total_top_keys, 2))

    recommendations = [
        "Payload schema, recursion depth, and byte boundaries verified.",
        f"Evaluated {populated_count} populated leaf attribute(s) across payload.",
    ]
    if flagged_injection:
        baseline_score = max(0.0, round(baseline_score - 0.25, 2))
        recommendations.append(
            "Degraded safety fallback active: instruction-like directives neutralized from untrusted fields."
        )

    return baseline_score, recommendations, flagged_injection


@app.get("/health", response_model=HealthResponse)
def health_check() -> HealthResponse:
    """Return service liveness metadata for Render health probes."""
    return HealthResponse(
        status="healthy",
        service=app.title,
        version=app.version,
    )


@app.post("/api/v1/analyze", response_model=AnalysisResponse)
def run_analysis(
    request: AnalysisRequest,
    user_id: UUID = Depends(enforce_rate_limit),
) -> AnalysisResponse:
    """Authenticate caller, sanitize nested untrusted inputs, and emit structured trace telemetry."""
    trace_id = str(uuid4())
    started_at = time.perf_counter()

    try:
        score, recommendations, degraded = evaluate_payload_with_fallback(request.payload)
        latency_ms = int((time.perf_counter() - started_at) * 1000)
        response_status = "degraded" if degraded else "success"
        logger.info(
            "analysis_completed trace_id=%s status=%s latency_ms=%d fallback_used=%s",
            trace_id,
            response_status,
            latency_ms,
            degraded,
        )
        return AnalysisResponse(
            status=response_status,
            trace_id=trace_id,
            user_id=str(user_id),
            latency_ms=latency_ms,
            fallback_used=degraded,
            prediction_score=score,
            summary=(
                "Completed with degraded safety sanitization."
                if degraded
                else f"Validated and scored {len(request.payload)} top-level payload field(s)."
            ),
            recommendations=recommendations,
        )
    except HTTPException:
        raise
    except Exception:
        # Never expose raw exception messages or stack traces to API callers.
        logger.exception("analysis_failed trace_id=%s", trace_id)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Analysis service unavailable. Reference trace_id={trace_id}.",
        )


class AIAccountInput(BaseModel):
    provider: ProviderName
    surface: SurfaceType = "chat"
    tier: TierType = "free"
    account_label: str = Field(..., min_length=1, max_length=100)
    sessions_count: int = Field(0, ge=0, le=1000000)
    prompts_count: int = Field(0, ge=0, le=10000000)
    tokens_estimated: int = Field(0, ge=0, le=500000000)


class ContextCapsuleInput(BaseModel):
    title: str = Field(..., min_length=1, max_length=120)
    category: str = Field("memory", pattern=r"^(persona|project|rules|workflow|memory)$")
    priority: int = Field(3, ge=1, le=5)
    content: str = Field(..., min_length=1, max_length=MAX_TEXT_LENGTH)
    is_active: bool = True


class WrappedRequest(BaseModel):
    mode: ModeType = "everyday"
    period_label: str = Field("2026 Wrapped", min_length=1, max_length=60)
    accounts: list[AIAccountInput] = Field(default_factory=list, max_length=30)
    capsules: list[ContextCapsuleInput] = Field(default_factory=list, max_length=50)


class WrappedResponse(BaseModel):
    status: str
    trace_id: str
    user_id: str
    latency_ms: int
    fallback_used: bool
    report: dict[str, Any]


class SyncCompileRequest(BaseModel):
    target_provider: ProviderName
    target_tier: TierType = "free"
    mode: ModeType = "everyday"
    include_agent_files: bool = False
    capsules: list[ContextCapsuleInput] = Field(default_factory=list, max_length=50)


class SyncCompileResponse(BaseModel):
    status: str
    trace_id: str
    user_id: str
    latency_ms: int
    fallback_used: bool
    compiled: dict[str, Any]


def _record_ai_run(
    *,
    user_id: UUID,
    trace_id: str,
    workflow: str,
    run_status: str,
    fallback_used: bool,
    latency_ms: int,
    token_count: int,
) -> None:
    """Best-effort server-side observability write to public.ai_runs via service_role."""
    url = os.getenv("SUPABASE_URL", "").strip()
    key = os.getenv("SUPABASE_KEY", "").strip()
    if not url or not key:
        return
    try:
        from supabase import create_client

        client = create_client(url, key)
        client.table("ai_runs").insert(
            {
                "user_id": str(user_id),
                "trace_id": trace_id,
                "workflow": workflow,
                "model_name": "syncwrap-deterministic-v1",
                "status": run_status,
                "fallback_used": fallback_used,
                "latency_ms": latency_ms,
                "token_count": token_count,
                "estimated_cost_usd": 0.0,
            }
        ).execute()
    except Exception:
        logger.warning("ai_runs_insert_skipped trace_id=%s", trace_id)


@app.post("/api/v1/wrapped/generate", response_model=WrappedResponse)
def generate_wrapped(
    request: WrappedRequest,
    user_id: UUID = Depends(enforce_rate_limit),
) -> WrappedResponse:
    """Generate a Spotify-Wrapped-style AI report across chat AIs and coding agents."""
    trace_id = str(uuid4())
    started_at = time.perf_counter()

    try:
        raw_accounts = [a.model_dump() for a in request.accounts]
        raw_capsules = [c.model_dump() for c in request.capsules]
        clean_accounts, acc_flagged, _ = _sanitize_recursive(raw_accounts)
        clean_capsules, cap_flagged, _ = _sanitize_recursive(raw_capsules)
        clean_label, label_flagged = sanitize_untrusted_text(request.period_label)
        degraded = acc_flagged or cap_flagged or label_flagged

        report = build_wrapped_report(
            mode=request.mode,
            period_label=clean_label or "2026 Wrapped",
            accounts=clean_accounts,
            capsules=clean_capsules,
        )
        latency_ms = int((time.perf_counter() - started_at) * 1000)
        run_status = "degraded" if degraded else "success"
        _record_ai_run(
            user_id=user_id,
            trace_id=trace_id,
            workflow="wrapped_generate",
            run_status=run_status,
            fallback_used=degraded,
            latency_ms=latency_ms,
            token_count=report.get("total_tokens", 0),
        )
        return WrappedResponse(
            status=run_status,
            trace_id=trace_id,
            user_id=str(user_id),
            latency_ms=latency_ms,
            fallback_used=degraded,
            report=report,
        )
    except HTTPException:
        raise
    except Exception:
        logger.exception("wrapped_generate_failed trace_id=%s", trace_id)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Wrapped generator unavailable. Reference trace_id={trace_id}.",
        )


@app.post("/api/v1/sync/compile", response_model=SyncCompileResponse)
def compile_cross_ai_sync(
    request: SyncCompileRequest,
    user_id: UUID = Depends(enforce_rate_limit),
) -> SyncCompileResponse:
    """Compile active Memory Capsules into a tier-aware handoff pack and coding-agent config files."""
    trace_id = str(uuid4())
    started_at = time.perf_counter()

    try:
        raw_capsules = [c.model_dump() for c in request.capsules]
        clean_capsules, degraded, _ = _sanitize_recursive(raw_capsules)
        compiled = compile_sync_pack(
            target_provider=request.target_provider,
            target_tier=request.target_tier,
            mode=request.mode,
            capsules=clean_capsules,
            include_agent_files=request.include_agent_files,
        )
        latency_ms = int((time.perf_counter() - started_at) * 1000)
        run_status = "degraded" if degraded else "success"
        _record_ai_run(
            user_id=user_id,
            trace_id=trace_id,
            workflow="sync_compile",
            run_status=run_status,
            fallback_used=degraded,
            latency_ms=latency_ms,
            token_count=compiled.get("estimated_tokens", 0),
        )
        return SyncCompileResponse(
            status=run_status,
            trace_id=trace_id,
            user_id=str(user_id),
            latency_ms=latency_ms,
            fallback_used=degraded,
            compiled=compiled,
        )
    except HTTPException:
        raise
    except Exception:
        logger.exception("sync_compile_failed trace_id=%s", trace_id)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Sync compiler unavailable. Reference trace_id={trace_id}.",
        )


class ConversationImportRequest(BaseModel):
    provider: ProviderName
    items: list[dict[str, Any]] = Field(..., min_length=1, max_length=200)


class ConversationImportResponse(BaseModel):
    status: str
    trace_id: str
    user_id: str
    latency_ms: int
    fallback_used: bool
    summary: dict[str, Any]


@app.post("/api/v1/import/conversations", response_model=ConversationImportResponse)
def import_conversations(
    request: ConversationImportRequest,
    user_id: UUID = Depends(enforce_rate_limit),
) -> ConversationImportResponse:
    """Parse exported ChatGPT/Claude/Gemini/DeepSeek conversations and classify AI usage purpose."""
    trace_id = str(uuid4())
    started_at = time.perf_counter()

    try:
        clean_items, degraded, _ = _sanitize_recursive(request.items)
        summary = parse_exported_conversations(
            provider=request.provider,
            raw_items=clean_items,
        )
        latency_ms = int((time.perf_counter() - started_at) * 1000)
        run_status = "degraded" if degraded else "success"
        _record_ai_run(
            user_id=user_id,
            trace_id=trace_id,
            workflow="import_conversations",
            run_status=run_status,
            fallback_used=degraded,
            latency_ms=latency_ms,
            token_count=summary.get("total_tokens", 0),
        )
        return ConversationImportResponse(
            status=run_status,
            trace_id=trace_id,
            user_id=str(user_id),
            latency_ms=latency_ms,
            fallback_used=degraded,
            summary=summary,
        )
    except HTTPException:
        raise
    except Exception:
        logger.exception("import_conversations_failed trace_id=%s", trace_id)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Conversation importer unavailable. Reference trace_id={trace_id}.",
        )
