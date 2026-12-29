# CLAUDE.md — Teselia

> Write all code, comments, commits, docs and README in **English** (public, international project).
>
> Maintainer's personal context (not in the repo, ignored if missing): @~/.claude/teselia.md

## What this project is

**Teselia** ("by caicesardev") is an open source suite of accessible micro components: small, single-purpose form inputs built with Vue 3 and shipped as framework-agnostic Web Components.

- Name story: _tessera_ = the small tile of a Roman mosaic (small pieces forming a whole) and, in ancient Rome, a token granting access. Ties to the personal brand (César) and to the core value: accessibility.
- Differentiators: **WCAG 2.2 AA by default**, strong design quality, European Accessibility Act awareness, keyboard-first ("Tested with Shift+Tab").
- Every component, name and design must be **original**.

## Project principles

- Public from the first commit (built in the open).
- **Fully open source, MIT.**
- Ship v1 of the first component before anything else. No gold-plating of infra or tooling.

## Hard rules

- **Clean room**: all code is written from scratch. Never reuse or recreate proprietary or third-party code.
- Don't introduce new tools or services without asking.

### Git, publishing and permissions — ALWAYS ask first

- **Everything stays local.** Never run `git commit`, `git push`, create branches on the remote, open pull requests or create/modify issues without my explicit permission for that specific action. Prepare the change, show me a summary and a proposed commit message, and wait.
- **Never publish anything** without asking first: no `npm publish`, `pnpm publish`, `changeset publish`, docs deploys, GitHub releases or tags.
- A permission applies only to the action I approved. It never carries over to later actions.

### Databases

- Read-only by default: only `SELECT` / read queries.
- Never run `DROP`, `DELETE`, `TRUNCATE`, `ALTER` or any other destructive or schema-changing statement unless I explicitly ask for it.

### Destructive actions

- **Warn me before anything that could permanently delete or overwrite project resources**: deleting files or folders, `rm -rf`, `git reset --hard`, `git clean`, `git checkout -- <file>` over uncommitted work, force pushes, rewriting history, overwriting config, clearing caches or build outputs that can't be regenerated, deleting packages or database data.
- Explain what will be lost and wait for my confirmation. If in doubt, ask.

## Decided

| Topic       | Decision                                                                                                |
| ----------- | ------------------------------------------------------------------------------------------------------- |
| Suite name  | Teselia (brand, capitalized) / `teselia` (npm, lowercase)                                               |
| npm         | Org `@teselia` already created (free, public packages). First package: `@teselia/phone`                 |
| GitHub      | `caicesardev/teselia` on my personal account (may move to an org later)                                 |
| License     | MIT                                                                                                     |
| Repo layout | Monorepo with **pnpm workspaces**                                                                       |
| Stack       | Vue 3, Composition API, TypeScript, Vite (library mode), Vitest                                         |
| Delivery    | Custom elements via Vue `defineCustomElement` (Shadow DOM, style isolation)                             |
| Builds      | **ESM** (Vue as peer dependency) + **IIFE** (Vue bundled) for `<script>`/CDN use                        |
| CDN         | jsDelivr / unpkg straight from npm (`unpkg` / `jsdelivr` fields → IIFE)                                 |
| Theming     | CSS custom properties + `::part()`                                                                      |
| Forms       | Native `<form>` integration via `ElementInternals` (form-associated custom element)                     |
| Versioning  | Changesets (independent versions per package)                                                           |
| Docs        | VitePress in `docs/`, deployed to **teselia.caicesardev.com**                                           |
| Hosting     | Cloudflare Workers static assets via Workers Builds (Git integration): `main` → production, PRs → preview URLs. Config in `wrangler.jsonc` (assets dir, custom domain) |
| Docs engine | VitePress `2.0.0-alpha` pinned exactly (1.x is frozen on Vite 5); aliases `@teselia/phone` to its source |
| Tasks       | GitHub Issues + GitHub Projects                                                                         |
| Testing     | Vitest (Node) for pure logic; Vitest browser mode + Playwright (Chromium, Firefox, WebKit) + `axe-core` |
| Line ending | LF everywhere, enforced by `.gitattributes`                                                             |

## Repo structure (target)

```
teselia/
├── package.json            # "private": true, workspace root, never published
├── pnpm-workspace.yaml     # packages/*, docs
├── tsconfig.base.json
├── .changeset/
├── design/                 # design docs ("memoria") per component, e.g. design/phone.md
├── docs/                   # VitePress site (private package)
├── scripts/                # repo scripts, e.g. check-public-types.mjs
└── packages/
    ├── phone/              # @teselia/phone (published)
    ├── otp/                # @teselia/otp (published)
    ├── password/           # @teselia/password (published, light DOM: see design/password.md D2)
    ├── date/               # @teselia/date (published)
    ├── file/               # @teselia/file (published)
    ├── amount/             # @teselia/amount (published)
    ├── select/             # @teselia/select (published)
    ├── multiselect/        # @teselia/multiselect (published)
    ├── shared/             # @teselia/shared (private, bundled into each component)
    └── typecheck/          # @teselia/typecheck (private, TypeScript 7.1 and `tes-tsc`)
```

- **`packages/shared`** holds code used by two or more components: composables (announcer, custom states, implicit submission, combobox, option search), search helpers, the reading of `<option>` children (select and multiselect), `base.css` (tokens, host styles, `.visually-hidden`), `combobox.css` (the field and list of phone, select and multiselect) and test support (`@teselia/shared/test`: axe helper, token contrast checks, `emulateMedia` command). Move code there only when a second component needs it. The form-associated element class stays in each component (see design/otp.md D8: a shared mixin inlines the whole `HTMLElement` type into the public `.d.ts`).
  - It is **private and never published**. Components list it as a **devDependency** (`"workspace:*"`), and Vite bundles it into their builds. It must never become a runtime `dependency`.
  - Types: its `exports` have a `teselia-source` condition. Each component's `tsconfig.json` sets `customConditions: ["teselia-source"]`, so typechecking and tests use the source. `tsconfig.build.json` resets it to `[]`, so declaration builds use `packages/shared/dist` (built first by `pnpm build`).
  - Every component build ends with `node ../../scripts/check-public-types.mjs`. It fails if the published declarations reachable from `types` import anything consumers cannot install, such as `@teselia/shared`, or if a relative import has no extension. `scripts/add-declaration-extensions.mjs` adds the extensions right before it: without them, every type becomes `any` in projects with `moduleResolution: nodenext`.
- Layout inside a component package (`packages/phone`):

  ```
  src/
  ├── index.ts, element.ts   # public entry and the form-associated custom element class
  ├── TesPhone.ce.vue        # template + wiring only
  ├── tes-phone.css          # component styles (<style src>, inlined into the shadow root)
  ├── props.ts               # props interface and default texts
  ├── composables/           # one responsibility each (combobox, number field, validation, events…)
  └── core/                  # pure, framework-free logic, unit tested in Node
  test/
  ├── unit/                  # Node tests for src/core
  ├── browser/               # Vitest browser mode: Chromium, Firefox, WebKit (files run sequentially)
  └── support/               # component helpers (generic ones live in @teselia/shared/test)
  ```

  New logic goes into `core/` when it has no Vue or DOM dependency, otherwise into a focused composable. Keep the SFC thin.
- `packages/phone/package.json` essentials: `"files": ["dist"]`, `exports` with `"."` (ESM + types) and `"./iife"` (no `"./style.css"`: `.ce.vue` styles are inlined into the shadow root, so there is no external stylesheet; add one only if a light-DOM stylesheet becomes necessary, e.g. `:not(:defined)` FOUC rules); `unpkg`/`jsdelivr` pointing to the IIFE; `peerDependencies: { vue: "^3.5.0" }`; `publishConfig.access: "public"`; `repository.directory: "packages/phone"`; `homepage: https://teselia.caicesardev.com/phone`.
- Root scripts: `build`, `test`, `docs:dev`, `docs:build`, `changeset`, `version-packages`, `release` (`pnpm build && changeset publish`).

## First component: `@teselia/phone`

Accessible international phone input with country dial code.

**`design/phone.md` is the source of truth** for scope, public API, accessibility spec, definition of done and milestones. Read it before working on the component, and update it in the same change when a decision changes.

Summary: `<tes-phone>`, `libphonenumber-js` (min metadata), country names via `Intl.DisplayNames`, no flags in v1, APG editable combobox, E.164 form value. **Released `1.0.0` on 2026-09-27.** VoiceOver testing is still pending (#27).

## Second component: `@teselia/otp`

Accessible one-time code input. **`design/otp.md` is the source of truth.**

Summary: `<tes-otp>`, one real `<input>` drawn as cells (not one input per character), digits by default and `type="alphanumeric"` as an option, `autosubmit` opt-in, no runtime dependency besides Vue. Shared code lives in the private, bundled `packages/shared`. **Released `1.0.0` on 2026-10-07**, ahead of the 2026-10-24 target, together with `@teselia/phone` `1.0.1`. VoiceOver testing is still pending, like phone (#27).

## Third component: `@teselia/password`

Accessible password input. **`design/password.md` is the source of truth.**

Summary: `<tes-password>`, a native `<input>` in the **light DOM** (not shadow DOM) so password managers work in every browser (Firefox does not fill inside a shadow root, D2). It is not form-associated: the native input carries `name` and submits, resets and validates natively. Show/hide button, live requirements (length only by default, NIST SP 800-63B-4), Caps Lock warning, `purpose="new"` with `passwordrules`. Styles are adopted into `document.adoptedStyleSheets` with zero-specificity `:where()` selectors and documented `tes-password__*` classes instead of `::part()`. **Released `1.0.0` on 2026-11-05**, one day after the 2026-11-04 target, together with `@teselia/phone` `1.0.2` and `@teselia/otp` `1.0.1`. VoiceOver testing is still pending (#27).

## Fourth component: `@teselia/date`

Accessible input for a date people already know. **`design/date.md` is the source of truth.**

Summary: `<tes-date>`, three text fields (day, month, year) in the shadow DOM, no calendar. Field order and names come from the page language through `Intl`, always Gregorian. The value is `YYYY-MM-DD`. Focus never moves by itself, and two-digit years are an error. **Released `1.0.0` on 2026-12-24**, ahead of the 2027-01-20 target, together with `@teselia/phone` `1.0.4`, `@teselia/otp` `1.0.3` and `@teselia/password` `1.0.2`. Manual testing with NVDA, high contrast in Edge and Safari on iOS is in progress (#170), and VoiceOver is still pending (#27).

## Fifth component: `@teselia/file`

Accessible field to attach files to a form. **`design/file.md` is the source of truth.**

Summary: `<tes-file>`, a real button in front of a hidden native file input, an optional drop area and a list with a "Remove" button per file. Choosing again adds instead of replacing. A file with a problem stays in the list with its error and blocks the submission. It does not upload anything. **Released `1.0.0` on 2026-12-25**, ahead of the 2027-01-27 target. Manual testing with NVDA, high contrast in Edge and Safari on iOS is in progress (#195), and VoiceOver is still pending (#27).

## Sixth component: `@teselia/amount`

Accessible input for an amount of money. **`design/amount.md` is the source of truth.**

Summary: `<tes-amount>`, one text field with the currency next to it, in the shadow DOM. It reads the whole text (points and commas in any country's style), never filters characters and never guesses an ambiguous amount. The amount is formatted on leaving the field, and the first edit removes the thousands separators. The value is a string such as `1234.50`. The decimals of each currency come from its own ISO 4217 list, because browsers disagree. **Released `1.0.0` on 2026-12-25**, ahead of the 2027-02-10 target, together with `@teselia/phone` `1.0.5`, `@teselia/otp` `1.0.4`, `@teselia/password` `1.0.3`, `@teselia/date` `1.0.1` and `@teselia/file` `1.0.1`. Manual testing with NVDA, high contrast in Edge and Safari on iOS is in progress (#216), and VoiceOver is still pending (#27).

## Seventh component: `@teselia/select`

Accessible select with search, for long lists. **`design/select.md` is the source of truth.**

Summary: `<tes-select>`, an editable combobox in the shadow DOM that reads native `<option>` and `<optgroup>` children and watches them. The search ignores accents and finds any part of the name. Nothing is chosen by default, and leaving with a text that is not an option keeps it with an error and no value. The combobox code is shared with phone (`useCombobox`, `combobox.css`). **Released `1.0.0` on 2026-12-25**, ahead of the 2027-03-03 target, together with `@teselia/phone` `1.0.6`. Manual testing with NVDA, high contrast in Edge and Safari on iOS is in progress (#235), and VoiceOver is still pending (#27).

## Eighth component: `@teselia/multiselect`

Accessible select with search to choose several options. **`design/multiselect.md` is the source of truth.**

Summary: `<tes-multiselect>`, the field and list of select with a checkbox drawn in each option. The chosen options are a list of buttons below the field, so nothing moves while choosing, and each button removes its option without losing the focus. The list stays open, searching only adds, and neither `Tab` nor `Backspace` changes the choice. `value` is an array and the form gets one entry per option. Going over `max-options` is an error, not a block. **Released `1.0.0` on 2026-12-25**, ahead of the 2027-03-24 target, together with `@teselia/amount` `1.0.1`, `@teselia/file` `1.0.2` and `@teselia/otp` `1.0.5`. Manual testing with NVDA, high contrast in Edge and Safari on iOS is in progress (#253), and VoiceOver is still pending (#27).

**Members marked `/** @internal */` stay out of the published types** (`stripInternal` in the `tsconfig.build.json` of select and multiselect), because they use types from `@teselia/shared`.

**When a new component is released, also add it to the table in the README of the GitHub profile** (repository `caicesardev/caicesardev`). It is maintained by hand and has no version numbers, so patch releases do not touch it.

**Before any release, run `pnpm pack` in each component** to catch packing errors: the first `pnpm release` for these versions failed because `@teselia/shared` had no `version` for `workspace:*` (#107).

**Tests and docs run the source, not `dist`.** Builds set `build.cssTarget` from `scripts/build-targets.ts` (the supported browsers), and `scripts/check-built-css.mjs` fails the build if `light-dark()` is lowered: until phone 1.0.2, otp 1.0.1 and password 1.0.0, every published build shipped with invalid colors because of that. Before a release, also load the built IIFE in a plain HTML page and look at it.

## How we work

- Break work into small issues (1–2 hours each) with acceptance criteria.
- Every session should end with something visible: a merged PR on `main`, an updated demo, a new green test.
- Commits: Conventional Commits (`feat:`, `fix:`, `docs:`, `chore:`...).
- Code style: self-documenting code with minimal or no comments. Prefer clear names and small functions; comment only a non-obvious *why* that code cannot express.
- `main` is protected: every change lands through a pull request (squash merge only), and the `Verify` CI check (typecheck, builds, tests in Chromium/Firefox/WebKit) must pass with the branch up to date.
- Roadmaps: phone #31 / `v1.0.0`, otp #84 / `otp v1.0.0` and password #126 / `password v1.0.0`, all done; date #172 / `date v1.0.0`, released, with only the manual testing left (#170); file #197 / `file v1.0.0`, released, with only the manual testing left (#195); amount #218 / `amount v1.0.0`, released, with only the manual testing left (#216); select #237 / `select v1.0.0`, released, with only the manual testing left (#235); multiselect #255 / `multiselect v1.0.0`, released, with only the manual testing left (#253). Pick the next open issue from the current roadmap, in order; when there is none, ask what comes next.
- Branching: trunk-based. `main` is the only long-lived branch and is always releasable. Work happens in short-lived branches named after the change (`feat/phone-combobox`, `chore/monorepo-scaffold`), merged into `main` through a pull request with squash merge. No `dev` branch.
- **Two TypeScript versions, on purpose.** `packages/typecheck` holds TypeScript 7.1 and Vue's `@vue/content-mapper` (an alpha, pinned exactly) and offers `tes-tsc [tsconfig]`, which checks types and emits the declarations, `.vue` files included. Everything else stays on `~6.0`: `@vue/compiler-sfc` reads imported prop types through the JavaScript API that TypeScript 7 no longer has, so the builds fail with it.
  - Every package that uses Vue lists `typescript: ~6.0.3` itself. Without it, pnpm gives Vue the 7.1 copy and the build breaks.
  - `tes-tsc` fails if a `.vue` file was not checked, and `pnpm typecheck` fails if the mapper misses the known errors in `packages/typecheck/fixture`.
  - Update the mapper one version at a time, in its own pull request, and compare the emitted declarations.
  - Attributes that Vue's types do not know yet (`popover`, `passwordrules`) are declared in the component's `src/html-attributes.d.ts`.

## First steps

1. ~~Help me write `design/phone.md` (the "memoria") resolving the open decisions.~~ Done.
2. ~~Scaffold the monorepo (pnpm workspaces, TS base config, Changesets, Vitest).~~ Done.
3. ~~Scaffold `packages/phone` with Vite library mode (ESM + IIFE) and a minimal `defineCustomElement` component.~~ Done, including the form-association spike.
4. ~~Scaffold the VitePress docs site importing the local package.~~ Done.
5. Turn the v1 scope into GitHub issues.
