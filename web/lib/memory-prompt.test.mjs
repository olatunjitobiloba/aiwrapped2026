import test from "node:test";
import assert from "node:assert/strict";
import { isMissingMonthTopic, sanitizeMemoryTree } from "./month-sanitizer.ts";

test("isMissingMonthTopic catches 'outside memory', 'outside of memory window', and all variants", () => {
  const blocked = [
    "",
    "   ",
    "outside memory",
    "outside of memory window",
    "Outside of my memory window",
    "Outside memory window",
    "Memory out of context window",
    "memory cutoff",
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

test("sanitizeMemoryTree recursively strips leaked phrases from all nested fields", () => {
  const poisoned = {
    first_seen_label: "outside memory",
    throwback_memories: ["Outside of memory window", "Built FastAPI backend"],
    seasonal_eras: [
      {
        quarter: "Q1",
        headline_category: "not in my memory",
        highlight: "Memory out of context window",
        month_breakdown: [
          { month: "Jan", topic: "outside memory" },
          { month: "Feb", topic: "Python scripts" },
        ],
      },
    ],
    life_categories: [
      {
        name: "Coding",
        highlights: ["outside of my context", "React Native UI"],
      },
    ],
  };

  const cleaned = sanitizeMemoryTree(poisoned);
  const serialized = JSON.stringify(cleaned);
  assert.equal(
    /outside|memory window|context window|not in my memory/i.test(serialized),
    false,
    `Leaked string survived: ${serialized}`
  );
  assert.deepEqual(cleaned.seasonal_eras[0].month_breakdown, [
    { month: "Feb", topic: "Python scripts" },
  ]);
  assert.deepEqual(cleaned.life_categories[0].highlights, ["React Native UI"]);
});
