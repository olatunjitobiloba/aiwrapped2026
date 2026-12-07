import test from "node:test";
import assert from "node:assert/strict";
import { AI_LAUNCHERS, buildAILaunchUrl, AIWRAPPED_URL_PROMPT } from "./ai-launchers.ts";

test("AIWRAPPED_URL_PROMPT fits safely under 1800 total URL chars for prefill AIs", () => {
  assert.ok(
    AIWRAPPED_URL_PROMPT.length <= 1100,
    `Raw URL prompt too long: ${AIWRAPPED_URL_PROMPT.length}`
  );

  for (const id of ["chatgpt", "claude", "perplexity", "grok"]) {
    const url = buildAILaunchUrl(id);
    assert.ok(
      url.length <= 1800,
      `${id} launch URL exceeded 1800 chars (${url.length})`
    );
  }

  assert.ok(buildAILaunchUrl("chatgpt").startsWith("https://chatgpt.com/?prompt="));
  assert.ok(buildAILaunchUrl("claude").startsWith("https://claude.ai/new?q="));
  assert.ok(buildAILaunchUrl("perplexity").startsWith("https://www.perplexity.ai/search?q="));
  assert.ok(buildAILaunchUrl("grok").startsWith("https://grok.com/?q="));
});

test("Gemini is flagged supportsPrefill: false and returns clean base URL", () => {
  const gemini = AI_LAUNCHERS.find((l) => l.id === "gemini");
  assert.ok(gemini, "Gemini launcher should exist");
  assert.equal(gemini.supportsPrefill, false);
  assert.equal(buildAILaunchUrl("gemini"), "https://gemini.google.com/app");
});
