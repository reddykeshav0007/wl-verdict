import { chromium } from "playwright-core";

const BASE = "http://127.0.0.1:5173";
const EXECUTABLE =
  "/home/daytona/.cache/ms-playwright/chromium_headless_shell-1254/chrome-headless-shell-linux64/chrome-headless-shell";

const ROUTES = [
  "/",
  "/trending",
  "/new",
  "/featured",
  "/top-w",
  "/top-l",
  "/search",
  "/search?q=ai",
  "/idea/does-not-exist",
  "/auth",
  "/submit",
  "/dashboard",
  "/admin",
  "/nope",
];

const WIDTHS = [390, 768, 1440];
const failures = [];
const notes = [];

function fail(label, detail) {
  failures.push(`${label}: ${detail}`);
}

const browser = await chromium.launch({
  executablePath: EXECUTABLE,
  args: ["--no-sandbox"],
});

async function newPage(width) {
  const context = await browser.newContext({
    viewport: { width, height: width === 390 ? 844 : width === 768 ? 1024 : 900 },
    reducedMotion: "no-preference",
    deviceScaleFactor: 1,
  });
  const page = await context.newPage();
  const consoleErrors = [];
  page.on("console", (message) => {
    if (message.type() === "error") consoleErrors.push(message.text());
  });
  page.on("pageerror", (error) => consoleErrors.push(`pageerror: ${error.message}`));
  return { context, page, consoleErrors };
}

// ── Responsive route sweep ───────────────────────────────────────────────────
for (const width of WIDTHS) {
  const { context, page, consoleErrors } = await newPage(width);

  for (const route of ROUTES) {
    consoleErrors.length = 0;
    const response = await page.goto(`${BASE}${route}`, {
      waitUntil: "domcontentloaded",
      timeout: 30000,
    });
    await page.waitForTimeout(900);

    if (!response || !response.ok()) {
      fail(`${width}${route}`, `HTTP ${response?.status() ?? "no response"}`);
      continue;
    }

    const metrics = await page.evaluate(() => {
      const doc = document.documentElement;
      const body = document.body;
      const overflow = [];
      for (const element of document.querySelectorAll("body *")) {
        const style = getComputedStyle(element);
        if (style.display === "none" || style.visibility === "hidden") continue;
        const rect = element.getBoundingClientRect();
        if (rect.width === 0 || rect.height === 0) continue;
        if (rect.right > window.innerWidth + 1.5 || rect.left < -1.5) {
          overflow.push({
            tag: element.tagName,
            text: (element.textContent ?? "").trim().slice(0, 48),
            right: Math.round(rect.right),
            left: Math.round(rect.left),
            width: Math.round(rect.width),
          });
        }
      }
      return {
        scrollWidth: Math.max(doc.scrollWidth, body.scrollWidth),
        clientWidth: doc.clientWidth,
        innerWidth: window.innerWidth,
        overflow: overflow.slice(0, 8),
        h1: document.querySelector("h1")?.innerText?.replace(/\s+/g, " ").trim() ?? "",
      };
    });

    if (metrics.scrollWidth > metrics.clientWidth + 1) {
      fail(
        `${width}${route}`,
        `horizontal overflow ${metrics.scrollWidth} > ${metrics.clientWidth}; ${JSON.stringify(metrics.overflow)}`,
      );
    }

    if (consoleErrors.length) {
      fail(
        `${width}${route}`,
        `console errors: ${consoleErrors.slice(0, 3).join(" | ")}`,
      );
    }

    notes.push(`${width} ${route} → ${metrics.h1 || "(no h1)"}`);
  }

  await context.close();
}

// ── Desktop design + navigation assertions ──────────────────────────────────
{
  const { context, page, consoleErrors } = await newPage(1440);
  await page.goto(`${BASE}/`, { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(1100);
  await page.evaluate(() => document.fonts.ready);

  const design = await page.evaluate(() => {
    const body = getComputedStyle(document.body);
    const h1 = document.querySelector("h1");
    const h1Style = h1 ? getComputedStyle(h1) : null;
    return {
      bodyFont: body.fontFamily,
      bodyBackground: body.backgroundColor,
      bodyColor: body.color,
      h1Font: h1Style?.fontFamily ?? "",
      h1Size: h1Style?.fontSize ?? "",
      h1Weight: h1Style?.fontWeight ?? "",
      h1LetterSpacing: h1Style?.letterSpacing ?? "",
      manropeLoaded: document.fonts.check("16px Manrope"),
      interLoaded: document.fonts.check("16px Inter"),
      instrumentLoaded: document.fonts.check("16px 'Instrument Serif'"),
      headline: h1?.innerText?.replace(/\s+/g, " ").trim() ?? "",
      bodyText: document.body.innerText,
    };
  });

  if (!design.bodyFont.includes("Inter")) fail("Typography", `body font is ${design.bodyFont}`);
  if (!design.h1Font.includes("Manrope")) fail("Typography", `h1 font is ${design.h1Font}`);
  if (!design.headline.includes("Every idea gets a verdict.")) {
    fail("Hero", `headline was “${design.headline}”`);
  }
  if (!design.bodyText.includes("Pitch it. Let the internet decide.")) {
    fail("Hero", "support line missing");
  }
  if (!design.bodyText.includes("Pitch Your Idea")) fail("Hero CTA", "Pitch Your Idea missing");
  if (!design.bodyText.includes("Explore Ideas")) fail("Hero CTA", "Explore Ideas missing");
  if (design.bodyText.toLowerCase().includes("controversial")) {
    fail("Discovery", "Controversial still appears in the interface");
  }
  if (!design.manropeLoaded) notes.push("Font note: Manrope not confirmed loaded");
  if (!design.interLoaded) notes.push("Font note: Inter not confirmed loaded");
  if (!design.instrumentLoaded) notes.push("Font note: Instrument Serif not confirmed loaded");
  notes.push(
    `Design tokens: bg ${design.bodyBackground}, ink ${design.bodyColor}, h1 ${design.h1Size}/${design.h1Weight}, tracking ${design.h1LetterSpacing}`,
  );

  const nav = await page.$$eval('header nav[aria-label="Primary"] a', (links) =>
    links.map((link) => ({ text: link.textContent?.trim(), href: link.getAttribute("href") })),
  );
  const expected = ["Trending", "New", "Featured", "Top W", "Top L"];
  const labels = nav.map((item) => item.text);
  if (JSON.stringify(labels) !== JSON.stringify(expected)) {
    fail("Desktop nav", `expected ${expected.join(", ")}; got ${labels.join(", ")}`);
  }

  const hrefs = await page.evaluate(() => {
    const seen = new Set();
    for (const link of document.querySelectorAll("a[href^='/']")) {
      seen.add(link.getAttribute("href"));
    }
    return [...seen];
  });
  const badRoutes = [];
  for (const href of hrefs) {
    if (href.startsWith("/idea/") || href.startsWith("/profile/")) continue;
    const res = await page.request.get(`${BASE}${href}`);
    if (!res.ok()) badRoutes.push(`${href} (${res.status()})`);
  }
  if (badRoutes.length) fail("Internal links", badRoutes.join(", "));

  // Search dialog opens from the keyboard, focuses input, and closes.
  await page.keyboard.press("/");
  await page.waitForTimeout(300);
  const searchDialog = page.getByRole("dialog");
  if (!(await searchDialog.isVisible())) fail("Search dialog", "did not open with /");
  const searchInput = page.getByRole("textbox", { name: "Search W/L" });
  if (!(await searchInput.isVisible())) fail("Search dialog", "input not visible");
  await page.keyboard.press("Escape");
  await page.waitForTimeout(300);
  const searchClosed = await page
.evaluate(() => {
    const node = document.querySelector("div[role=dialog]");
    if (!node) return true;
    const state = node.dataset.state;
    return state === "closed" || state === "closing";
  });
  if (!searchClosed) fail("Search dialog", "did not close on Escape");

  notes.push(
    `Desktop nav: ${labels.join(" / ")}; ${hrefs.length} internal hrefs checked; console errors ${consoleErrors.length}`,
  );
  if (consoleErrors.length) fail("Desktop console", consoleErrors.join(" | "));
  await context.close();
}

// ── Mobile navigation / touch target checks ─────────────────────────────────
{
  const { context, page, consoleErrors } = await newPage(390);
  await page.goto(`${BASE}/`, { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(900);

  const heroBox = await page.locator("h1").boundingBox();
  if (!heroBox || heroBox.width > 390) fail("Mobile hero", "headline exceeds viewport");

  const menu = page.getByRole("button", { name: "Open menu" });
  if (!(await menu.isVisible())) fail("Mobile nav", "menu trigger missing");
  await menu.click();
  await page.waitForTimeout(400);
  const sheet = page.getByRole("dialog");
  if (!(await sheet.isVisible())) fail("Mobile nav", "sheet did not open");
  const expected = ["Trending", "New", "Featured", "Top W", "Top L"];
  const feedHrefs = ["/trending", "/new", "/featured", "/top-w", "/top-l"];
  const cleaned = await sheet.locator("nav a").evaluateAll(
    (links, hrefs) =>
      links
        .filter((link) => hrefs.includes(link.getAttribute("href")))
        .map((link) => (link.textContent ?? "").replace(/^\d{2}\s*/, "").trim()),
    feedHrefs,
  );
  if (JSON.stringify(cleaned) !== JSON.stringify(expected)) {
    fail("Mobile nav", `expected ${expected.join(", ")}; got ${cleaned.join(" | ")}`);
  }

  const smallTargets = await sheet.evaluate((root) => {
    const targets = [];
    for (const element of root.querySelectorAll("a, button")) {
      const rect = element.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0 && (rect.height < 36 || rect.width < 36)) {
        targets.push({
          text: (element.textContent ?? "").trim().slice(0, 32),
          w: Math.round(rect.width),
          h: Math.round(rect.height),
        });
      }
    }
    return targets;
  });
  if (smallTargets.length) notes.push(`Mobile sheet targets under 36px: ${JSON.stringify(smallTargets)}`);

  await page.keyboard.press("Escape");
  await page.waitForTimeout(250);

  const shot = "scripts/ui-mobile-home.png";
  await page.screenshot({ path: shot, fullPage: false });
  notes.push(`Mobile screenshot captured at ${shot}`);
  if (consoleErrors.length) fail("Mobile console", consoleErrors.join(" | "));
  await context.close();
}

// ── 768 tablet check ────────────────────────────────────────────────────────
{
  const { context, page } = await newPage(768);
  await page.goto(`${BASE}/featured`, { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(900);
  const overview = await page.evaluate(() => ({
    body: document.body.innerText,
    scrollWidth: document.documentElement.scrollWidth,
    width: window.innerWidth,
    menuVisible: !!document.querySelector('button[aria-label="Open menu"]'),
  }));
  if (overview.scrollWidth > overview.width + 1) {
    fail("768 /featured", `overflow ${overview.scrollWidth} > ${overview.width}`);
  }
  if (!overview.menuVisible) fail("768 /featured", "mobile menu trigger not available");
  if (!overview.body.includes("Nothing has been pinned yet")) {
    fail("768 /featured", "featured editorial empty state missing");
  }
  notes.push("768 /featured: tablet menu available and featured empty state rendered");
  await context.close();
}

await browser.close();

console.log("\n=== NOTES ===");
for (const note of notes) console.log(note);
console.log("\n=== FAILURES ===");
if (failures.length === 0) {
  console.log("none");
} else {
  for (const failure of failures) console.log(failure);
  process.exitCode = 1;
}
