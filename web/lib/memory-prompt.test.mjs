import test from "node:test";
import assert from "node:assert/strict";
import { isMissingMonthTopic } from "./month-sanitizer.ts";

test("isMissingMonthTopic catches 'outside of memory window' and all variants", () => {
  const blocked = [
    "",
    "   ",
    "outside of memory window",
    "Outside of my memory window",
    "Outside memory window",
    "Memory out of context window",
    "not in memory",
    "Not in my memory",
    "cannot see that month",
    "no chats that month",
    "light chats",
  ];
  for (const sample of blocked) {
    assert.equal(isMissingMonthTopic(sample), true, `Should block: "${sample}"`);
  }

  const valid = [
    "Python automation scripts",
    "Inverter box design",
    "Course notes & exam prep",
  ];
  for (const sample of valid) {
    assert.equal(isMissingMonthTopic(sample), false, `Should allow: "${sample}"`);
  }
});
