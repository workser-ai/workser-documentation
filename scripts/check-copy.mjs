#!/usr/bin/env node
/**
 * COPY DRIFT GUARD. The facts in these pages once drifted from the product: old prices, a 2 person Team minimum, card
 * checkout that was not on sale, approvals that no longer existed. This catches the words. Run it before publishing:
 *
 *   node scripts/check-copy.mjs
 *
 * It also checks what search engines and AI tools read: every page in the navigation has its own title and description,
 * a redirect never points at a page that is gone, and FAQ structured data matches the page (scripts/faq-schema.mjs).
 *
 * The changelog is history and is left alone, and so are pages with `noindex: true` that only redirect.
 */
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const SCAN = ["index.mdx", "ai-workforce", "code", "using", "workser-desktop", "enterprise-vs-consumer.mdx", "snippets", "docs.json"];
const SKIP = new Set(["changelog.mdx"]);

const BANNED = [
  // Roles and names
  [/\b18 ready-made\b|\b18 roles\b/i, "the hire sheet has 16 roles"],
  [/\b5 teams\b/i, "the hire sheet has 11 teams"],
  [/\bSoftware Developer\b/i, "software work is Workser Code, not a hired role"],
  [/\bCursor Agent\b/i, "Cursor is shown as Grok Build (formerly Cursor); the command stays cursor-agent"],
  // Positioning (decided: "Multiplayer AI workforce to run your company")
  [/proactive AI workforce/i, "the tagline is: Multiplayer AI workforce to run your company"],
  [/AI workforce that runs your business/i, "positioning says company: Multiplayer AI workforce to run your company"],
  // Plans, from web/workser-web/src/constants/pricing.ts and core plan-catalog.ts
  [/\bno free plan\b|\bno free credits\b|\bplans are paid only\b/i, "a first workspace starts with 50 free credits, once"],
  [/\b2 people minimum\b/i, "Team starts at 3 people"],
  [/\b440\b[^|\n]*two people|credits per person/i, "Team shares 1,800 credits with 3 people, 600 for each extra person"],
  [/Team[^|\n]{0,24}\$20 per person|\b6,600\b/i, "Team is $10 per person a month: 1,800 shared credits with 3 people (28 Dec 2026)"],
  [/\bpriced for one person\b/i, "Starter includes up to 2 people"],
  [/chat apps work on every plan|LINE, on every plan/i, "AI agents answer in chat apps on paid plans"],
  [/\bcost \+ 20%/i, "phone calls and texts are cost + 30%"],
  [/\bStarter 20\b|\b10 Automations\b/i, "Starter has 200 Automations"],
  // Not on sale or not live
  [/cards-and-agentcard|Cards and spending|Card and spending/i, "card checkout is not on sale (CARD_CHECKOUT_LIVE is false)"],
  [/\/using\/browser\b/i, "the cloud browser is not on sale; see /using/computer"],
  // Approvals
  [/publish(ing)?[^.\n]{0,40}(waits? for|requires?) your approval|approve publishing|approve the production release/i, "an AI agent publishes once the preview works, then tells you (desktop approval.ts NEVER_AUTO)"],
  [/starts on probation/i, "probation is off unless turned on (core contracts/staff.ts)"],
  // The app's words
  [/\bneeds[- ]you\b/i, "say Requests"],
  [/\bAI assistants?\b/i, "say AI agent"],
];

const problems = [];
const report = (where, why) => problems.push(`${where}  ${why}`);

const files = [];
function walk(path) {
  if (statSync(path).isDirectory()) {
    for (const entry of readdirSync(path)) walk(join(path, entry));
  } else if (/\.(mdx|json)$/.test(path) && !SKIP.has(path.split("/").pop())) files.push(path);
}
for (const entry of SCAN) if (existsSync(join(ROOT, entry))) walk(join(ROOT, entry));

for (const file of files) {
  const text = readFileSync(file, "utf8");
  if (/^noindex: true$/m.test(text)) continue;
  text.split("\n").forEach((line, index) => {
    if (/"source":/.test(line)) return; // an old address that redirects
    for (const [pattern, why] of BANNED) {
      if (pattern.test(line)) report(`${relative(ROOT, file)}:${index + 1}`, `${line.match(pattern)[0]} (${why})`);
    }
  });
}

// Navigation, titles, descriptions, redirects
const docs = JSON.parse(readFileSync(join(ROOT, "docs.json"), "utf8"));
const pages = docs.navigation.tabs.flatMap((tab) => tab.groups.flatMap((group) => group.pages));
const seen = { title: new Map(), description: new Map() };
for (const page of pages) {
  const path = join(ROOT, `${page}.mdx`);
  if (!existsSync(path)) {
    report("docs.json", `${page} is in the navigation but has no file`);
    continue;
  }
  const front = /^---\n([\s\S]*?)\n---/.exec(readFileSync(path, "utf8"))?.[1] ?? "";
  for (const key of ["title", "description"]) {
    const value = new RegExp(`^${key}: *"?(.*?)"?$`, "m").exec(front)?.[1];
    if (!value) report(page, `has no ${key}`);
    else if (seen[key].has(value)) report(page, `has the same ${key} as ${seen[key].get(value)}`);
    else seen[key].set(value, page);
    // Mintlify reads the text between two dollar signs in a description as maths.
    if (key === "description" && (value?.match(/\$/g)?.length ?? 0) > 1) report(page, "description has two dollar signs, which shows as maths; keep one price");
    if (key === "title" && value?.length > 75) report(page, `title is ${value.length} characters; keep it under 75`);
    if (key === "description" && value && (value.length < 90 || value.length > 170)) report(page, `description is ${value.length} characters; aim for 90 to 170`);
  }
}
for (const { source, destination } of docs.redirects) {
  if (!existsSync(join(ROOT, `${destination.replace(/^\/|#.*$/g, "")}.mdx`))) report("docs.json", `${source} redirects to ${destination}, which has no page`);
  if (docs.redirects.some((other) => other.source === destination)) report("docs.json", `${source} redirects to another redirect`);
}

try {
  execFileSync(process.execPath, [join(ROOT, "scripts/faq-schema.mjs"), "--check"], { stdio: "pipe" });
} catch (error) {
  report("FAQ", String(error.stderr).trim());
}

if (problems.length) {
  console.error(problems.join("\n"));
  console.error(`\n${problems.length} problem(s). Fix them before publishing.`);
  process.exit(1);
}
console.log(`No stale copy in ${files.length} files; ${pages.length} pages have their own title and description; ${docs.redirects.length} redirects resolve.`);
