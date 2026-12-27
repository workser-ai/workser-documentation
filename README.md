# Workser documentation

Mintlify documentation for Workser, the multiplayer AI workforce to run your company, plus Workser Code, the desktop app and security information. `docs.json` controls navigation, redirects, search metadata and the instructions AI tools read. Product guides use MDX.

Document only what is live to users: the code in `origin/main` of each product repository, not work in progress.

## Preview and validate

Use Node.js 22 LTS. The installed Mintlify CLI rejects Node.js 25 and newer.

```bash
mint dev --no-open
mint validate --telemetry=false
mint broken-links --telemetry=false
node scripts/faq-schema.mjs     # after editing an FAQ page: rewrites its structured data
node scripts/check-copy.mjs
```

`check-copy.mjs` is the drift guard. It fails on stale facts the docs once carried (old positioning, a 2 person Team
minimum, "no free plan", card checkout, publishing that waits for approval), on pages with a missing or repeated title or
description, on redirects that lead nowhere, and on FAQ structured data that no longer matches the page. When a fact changes in
the product, change the page and the rule together.

On a Mac with Homebrew Node 22 installed, select that runtime for the command:

```bash
PATH="/opt/homebrew/opt/node@22/bin:$PATH" mint validate --telemetry=false
```

`mint dev` normally uses port 3000. If the marketing app already uses it, select another available port. Do not stop the existing app just to preview documentation.

## Product sources

When updating a claim, check the current source in the surrounding Workser workspace:

| Documentation | Source to verify |
| --- | --- |
| Plans, prices, credits, add-ons, guarantee | `web/workser-web/src/constants/pricing.ts` (`PLAN_LIMITS`, `PLAN_CREDITS`, `PAID_ONLY_LINE`, add-ons, `FREE_CARD`, `FREE_START_CREDITS`), `src/lib/seo/plan-facts.ts`, and the live `https://workser.ai/api/public/plans` once deployed |
| People per plan and seat messages | `services/workser-core-api-service/src/modules/constants/plan-catalog.ts`, `src/modules/organization/seat-limit.pure.ts` |
| Channels, threads, hand-offs, notifications | `web/workser-web/src/components/computer-web/WorkspaceChatControls.tsx`, `ChannelThreads.tsx`, `MessageHandoff.tsx`, `NotificationsView.tsx` |
| Social | `web/workser-web/src/components/social-studio/` |
| Creative and the video editor | `web/workser-web/src/components/design-studio/` (`DesignHome.tsx`, `VideoEditor.tsx`, `studios.ts`) |
| What an AI agent asks first | Core `src/modules/act-mode/act-mode.pure.ts`, `src/contracts/staff.ts`; web `src/lib/computer-web/act-mode-store.ts` |
| Main and backup, default local agent | `web/workser-web/src/components/computer-web/AgentSetupCard.tsx`, `LocalAgentsSetting.tsx` |
| AI agent roles and teams (16/11, names and members) | `web/workser-web/src/lib/computer-web/workforce-templates.pure.ts` (`WORKFORCE_TEMPLATES`, `HIDDEN_FROM_HIRE`) and `src/app/(marketing)/ai-agents/ai-agents-copy.ts` |
| Settings rows, groups and what each page does | `web/workser-web/src/lib/computer-web/usage.pure.ts` (`settingsEntries`, `linkOnlySettings`, `SETTINGS_ALIASES`) and `src/components/computer-web/SettingsSheet.tsx` |
| Workspace tabs and the "+" launcher | `web/workser-web/src/components/computer-web/workspace/registry.tsx`, `src/lib/computer-web/workspace-tabs.pure.ts`, `workspace-openers.pure.ts` |
| The agent side panel and its tabs | `web/workser-web/src/design/one/react/chat/side-tabs.pure.ts` |
| What is live vs held | `web/workser-web/src/lib/computer-web/room-hold.ts` and the feature flags in `src/constants/pricing.ts` (`CARD_CHECKOUT_LIVE`, `CLOUD_BROWSER_LIVE`) |
| AI workforce positioning, FAQ and key facts | `web/workser-web/src/constants/faq.ts`, `src/lib/seo/llms-text.ts` (the site's `/llms-full.txt`) and `src/app/(marketing)/blog/posts.ts` |
| Use cases and comparisons | `web/workser-web/src/app/(marketing)/for/segments.ts` and `compare/competitors.ts` (dated, sourced facts: link, don't copy) |
| Automations, Company knowledge, side panel tabs | `web/workser-web/src/lib/computer-web/automation-browse.pure.ts`, `brain-thread.pure.ts` and `src/design/one/react/chat/side-tabs.pure.ts` |
| Workser Code positioning and role groups | `web/workser-web/src/app/code/page.tsx`, `feature-sections.tsx`, `data.ts` and `faq.tsx` |
| Supported agents and app creation options | `on-device/computer-use-ai-agent/workser-desktop-ai-agent/src/app/orbit/lib/agents.ts` and `useAppTypes.ts`; `src-electron/computer-use/core/acp-agents.ts` for the agents that connect over ACP |
| Mobile store availability | Desktop `src/app/orbit/components/PublishMobileDialog.tsx` |
| Role configuration and approvals | Desktop `src-electron/orbit/daemon/agent-roles.ts` and `approval.ts` |
| CLI syntax and owner-only refusals | `workser-packages/workser-cli/src/commands/` |
| SDK methods | `workser-packages/workser-sdk/src/resources/connect.ts`, `agents.ts` and `src/index.ts` |
| Built-in coding-agent billing | Core API `src/modules/orbit/orbit-agent-gateway.service.ts` and `gateway-pricing-catalog.ts` |
| Live statistics definitions | Core API `src/modules/public-stats/` and web `src/lib/platform-stats.ts` |
| Cloud overage activation | Core API `src/modules/subscription/subscription-usage-reconciliation.service.ts` and the configured organization billing meters |

The detailed public plan documentation lives in `ai-workforce/plans-and-credits.mdx`; `code/pricing.mdx` covers only what is specific to building and hosting apps. Other pages should link to them rather than maintain another full allowance table. Use the owner's words: Task (not job), Automations (the plan table's "routines"), Company knowledge, Logins, Stuck, and "AI agent", never "assistant". Keep the published offer separate from live account entitlements, provider terms and Enterprise agreements.

## September 6, 2026 audit follow-ups

This update documents current product source and published marketing data. It does not change backend entitlements, deploy services or activate billing.

- The earlier read-only billing audit in this work session found Spark file storage missing in live configuration (falling back to 0 GB), against the published 5 GB. It also found Spark and Starter app limits of 2 and 4 against published 5 and 10. Those discrepancies still need an explicit product decision and a separate backend change; do not silently rewrite live customer allowances as part of a docs edit.
- The database and file overage meter price configuration was empty in that audit. Publishing $1.25/GB and $0.15/GB rates does not activate automatic Stripe charging. Egress is published at $0.50/GB; verify its metering path separately before claiming it is actively charged.
- Store submission remains disabled in the desktop's `STORE_ROUTE_ENABLED` flag. Hidden app types are not launch promises.
- Platform totals are aggregate operational evidence, not Workser Code-only adoption, revenue, active users or paying customers. Keep counts on the dated live product display rather than copying a quickly stale number into prose.
- Existing web AI Employee controls, local coding-agent controls and deployed SDK authorization are different execution paths. Do not describe one as covering all three.

Recheck these observations before resolving them; live configuration can change independently of this repository. Never store credentials, customer records or environment values in documentation.

## Publishing

The repository's Mintlify integration may publish pushes to its configured branch. Validate and review before pushing. Editing or locally validating these files does not publish them.
