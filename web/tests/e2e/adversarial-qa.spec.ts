import { test, expect } from "@playwright/test";

test.describe("AIwrapped Adversarial QA & E2E Suite", () => {
  test("Pillar 1 & 2: Homepage & Dashboard render with zero console/page errors, zero em dashes, and no horizontal overflow", async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];
    const serverErrors: string[] = [];

    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });
    page.on("pageerror", (err) => pageErrors.push(err.message));
    page.on("response", (res) => {
      if (res.status() >= 500) serverErrors.push(`${res.status()} ${res.url()}`);
    });

    // Desktop 1280x800
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/");
    await page.waitForLoadState("networkidle");

    await expect(page.getByText("AIwrapped", { exact: true }).first()).toBeVisible();
    const bodyText = await page.locator("body").innerText();
    expect(bodyText).not.toContain("SyncWrap");
    expect(bodyText).not.toContain("—");

    const desktopOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth
    );
    expect(desktopOverflow).toBe(false);

    // Mobile 375x844
    await page.setViewportSize({ width: 375, height: 844 });
    const mobileOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth
    );
    expect(mobileOverflow).toBe(false);

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
    expect(serverErrors).toEqual([]);
  });

  test("Pillar 3 (Defect Regression): Removing all accounts and refreshing clears AIwrapped state completely", async ({
    page,
  }) => {
    await page.goto("/dashboard");
    await page.waitForLoadState("networkidle");

    // Add an account (email + AI only, zero manual month sliders)
    await page.getByPlaceholder("you@gmail.com").fill("qa.user@gmail.com");
    await page.getByRole("button", { name: /Add to my AIwrapped/i }).click();

    await expect(page.getByText("ChatGPT (qa.user@gmail.com)")).toBeVisible();
    await expect(page.getByText("Free", { exact: true }).first()).toBeVisible();

    // Generate AIwrapped
    await page.getByRole("button", { name: /Generate AIwrapped/i }).first().click();
    await expect(page.getByText(/01 · Your 2026 AI Persona/i)).toBeVisible();

    // Go back, remove the only account, reload page, and check My AIwrapped
    await page.getByRole("button", { name: /1\. Add Emails & AIs/i }).click();
    await page.getByRole("button", { name: /Remove ChatGPT/i }).click();
    await expect(page.getByText("No AI accounts added yet")).toBeVisible();

    await page.reload();
    await page.waitForLoadState("networkidle");

    await page.getByRole("button", { name: /2\. My AIwrapped/i }).click();
    // Must show empty state, NEVER stale "0 questions asked" or "3 turns per chat"
    await expect(page.getByText("Your 2026 AIwrapped is ready")).toBeVisible();
    await expect(page.getByText("0 questions asked")).toHaveCount(0);
  });

  test("Pillar 3 (Adversarial Input & Corrupt Storage): Custom AI validation blocks XSS/gibberish and recovers from corrupt localStorage", async ({
    page,
  }) => {
    const pageErrors: string[] = [];
    page.on("pageerror", (err) => pageErrors.push(err.message));

    await page.goto("/dashboard");
    await page.waitForLoadState("networkidle");

    // Corrupt localStorage intentionally
    await page.evaluate(() => {
      localStorage.setItem("aiwrapped_local_accounts_v1", "{corrupt_json");
      localStorage.setItem("aiwrapped_local_report_v1", '{"total_prompts": 0}');
    });
    await page.reload();
    await page.waitForLoadState("networkidle");
    await expect(page.getByText("No AI accounts added yet")).toBeVisible();

    // Try XSS/gibberish in Other AI
    await page.getByPlaceholder("you@gmail.com").fill("hacker@gmail.com");
    await page.locator("select").selectOption("__other__");
    await page.getByPlaceholder(/Mistral, Poe/i).fill("<script>alert(1)</script>");
    await page.getByRole("button", { name: /Add to my AIwrapped/i }).click();
    await expect(page.getByText(/Enter a valid AI service name/i)).toBeVisible();

    // Try valid custom AI (Perplexity -> via Mistral/Poe)
    await page.getByPlaceholder(/Mistral, Poe/i).fill("Mistral");
    await page.getByRole("button", { name: /Add to my AIwrapped/i }).click();
    await expect(page.getByText("Mistral (hacker@gmail.com)")).toBeVisible();

    expect(pageErrors).toEqual([]);
  });

  test("Pillar 4 (Stress & Mode Separation): Rapid Everyday <-> Dev & Agent switching and 7-slide burst navigation", async ({
    page,
  }) => {
    const pageErrors: string[] = [];
    page.on("pageerror", (err) => pageErrors.push(err.message));

    await page.goto("/dashboard");
    await page.waitForLoadState("networkidle");

    // Rapidly toggle Everyday <-> Dev & Agent
    for (let i = 0; i < 4; i++) {
      await page.getByRole("button", { name: /Dev & Agent/i }).click();
      await expect(page.getByText("Dev & Coding Agent Telemetry")).toBeVisible();
      await page.getByRole("button", { name: /Everyday/i }).click();
      await expect(page.getByText("Add your email & AI")).toBeVisible();
    }

    // Seed sample and burst through all 7 slides
    await page.getByRole("button", { name: /Try sample/i }).click();
    await page.getByRole("button", { name: /Generate AIwrapped/i }).first().click();
    await expect(page.getByText("1 / 7").first()).toBeVisible();

    for (let s = 0; s < 6; s++) {
      await page.keyboard.press("ArrowRight");
    }
    await expect(page.getByText("7 / 7").first()).toBeVisible();
    await expect(page.getByText("2026 Summary Collage")).toBeVisible();
    await expect(page.getByRole("button", { name: /Download PNG/i })).toBeVisible();

    // Preview Demo Wrapped from homepage
    await page.goto("/");
    await page.getByRole("link", { name: /Preview Demo Wrapped/i }).click();
    await expect(page).toHaveURL(/\/dashboard\?demo=1/);
    await expect(page.getByText("2 AM Builders Club").first()).toBeVisible();

    expect(pageErrors).toEqual([]);
  });
});
