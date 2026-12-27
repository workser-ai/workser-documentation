#!/usr/bin/env node
/**
 * FAQ STRUCTURED DATA. Writes the FAQPage JSON-LD in a page's frontmatter from the questions people can read on
 * that page (a `###` heading that ends in "?", or an Accordion title that does), so the two never differ.
 *
 *   node scripts/faq-schema.mjs           rewrite the frontmatter
 *   node scripts/faq-schema.mjs --check   fail if a page changed and its structured data did not
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
export const PAGES = ["ai-workforce/faq.mdx", "code/faq.mdx"];

/** Markdown to one plain line, as a reader sees it. */
function plain(text) {
  return text
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/[*`]/g, "")
    .replace(/\\([<>])/g, "$1")
    .replace(/\s+/g, " ")
    .trim();
}

function questions(body) {
  const found = [];
  const add = (name, answer) => {
    // The first paragraph is the answer, without the "read more" link that ends it.
    const text = plain((answer.trim().split(/\n\s*\n/)[0] ?? "").replace(/(?<=[.?!])\s*\[[^\]]+\]\([^)]+\)\.?$/, ""));
    if (name.trim().endsWith("?") && text) found.push([name.trim(), text]);
  };
  for (const [, name, answer] of body.matchAll(/^### (.+)\n([\s\S]*?)(?=^#{2,3} |$(?![\s\S]))/gm)) add(name, answer);
  for (const [, name, answer] of body.matchAll(/<Accordion title="([^"]+)"[^>]*>([\s\S]*?)<\/Accordion>/g)) add(name, answer);
  return found;
}

const check = process.argv.includes("--check");
let stale = 0;
for (const page of PAGES) {
  const path = join(ROOT, page);
  const file = readFileSync(path, "utf8");
  const [, front, body] = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/.exec(file);
  const kept = front.replace(/\nstructuredData:\n(?: .*\n?)*/g, "").trimEnd();
  const list = questions(body);
  const yaml = ["structuredData:", '  "@type": FAQPage', "  mainEntity:"];
  for (const [name, text] of list) {
    yaml.push('    - "@type": Question', `      name: ${JSON.stringify(name)}`, "      acceptedAnswer:", '        "@type": Answer', `        text: ${JSON.stringify(text)}`);
  }
  const next = `---\n${kept}\n${yaml.join("\n")}\n---\n${body}`;
  if (next === file) continue;
  if (check) {
    stale += 1;
    console.error(`${page}: the FAQ changed but its structured data did not. Run: node scripts/faq-schema.mjs`);
  } else {
    writeFileSync(path, next);
    console.log(`${page}: ${list.length} questions`);
  }
}
if (stale) process.exit(1);
if (check) console.log(`FAQ structured data matches ${PAGES.length} pages.`);
