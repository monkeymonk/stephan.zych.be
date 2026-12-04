---
layout: post.njk
title: "Diagnosing an AI-Built Codebase"
description: "What I look for before deciding what to keep, refactor, replace or rebuild in an AI-built codebase: dead code, competing implementations, dependency clutter, coupling and missing guarantees, and the evidence that confirms them."
date: 2026-12-03
tags: [ai, refactoring, software-modernization, tooling]
poster: /assets/content/unslop-diagnose-codebase.webp
ogImage: /assets/content/unslop-diagnose-codebase.jpg
series: from-vibe-coding-to-software-engineering
order: 2
---

> **TL;DR:** Before deciding what to keep, refactor, replace or rebuild in an AI-built application, I start by finding out what it actually does: every way execution enters it, then dead code, competing implementations, redundant dependencies and coupling, but also features that only look finished and guarantees nobody enforces. None of it is specific to AI, but prompt-by-prompt development without guidance and checks can let it pile up unnoticed. Tools produce candidates, findings stay hypotheses until evidence confirms them, deletion needs evidence proportionate to the risk, and decisions are made part by part with explicit criteria; the sequence is collected at the end into a reusable assessment playbook.

The practical reference at the end is the part to bookmark: [Reference: the codebase assessment playbook](#reference-the-codebase-assessment-playbook).

Run a plain import-based dead-code analyzer on an AI-built application and you get a tidy list of files nothing imports. Say `app/billing/page.tsx` is on it. Nothing imports that file, and every customer who opens the billing screen uses it, because the framework finds it by its path. Further down, `jobs/renewals.ts` looks just as orphaned, until someone finds the cron entry in the infrastructure repo that runs it every night. The report didn't lie. It listed what the tool could not reach from the entry points it knows about, which is a different statement from "the application no longer needs this".

That gap, between what a tool reports and what is true of the application, is most of what diagnosis deals with. None of what follows is specific to AI-built code; all of it exists in software written entirely by hand. What changes is how fast it accumulates and how easily it goes unnoticed. Without architectural guidance, persistent context and effective verification, each prompt can produce something that looks reasonable on its own, in a session that never saw what the previous ones decided, and nobody checks whether the whole still makes sense. The result can work and still resist change: several answers to the same question, code nobody can say is still used, screens that look finished and connect to nothing, rules that only some paths enforce. Each tool finds one kind of problem, and none of them knows which copy the business relies on. So I start from how execution enters the system, and every finding stays a hypothesis until evidence confirms it.

This article belongs to the series *From Vibe Coding to Software Engineering*; the first article, *How to Unslop a Vibe-Coded Project*, describes the transformation as a whole.

## Start from entry points, not from folders

Before trusting any analyzer I need a stable starting point, so I recover the baseline: install dependencies as declared (lockfile matching the stated package manager), check runtime and framework versions against what the code expects, and run the build, type checker, linter and existing tests, recording what already fails. Expect failures that predate you. A later change must not get blamed for breakage that was already there, nor hide behind it. Note whether the application can be started, since the runtime evidence below depends on having something to run. Part 6, *Refactor, Replace or Rebuild: Modernizing a Working Product*, returns to this baseline when comparing behavior before and after a change.

Reachability analysis is only as good as its list of roots. Before running any tool, write down how execution enters the system:

- HTTP routes and RPC handlers, including webhooks.
- Scheduled jobs, queue consumers and their schedules.
- CLI commands and one-off scripts that are still run.
- Framework conventions that load code by name: file-based routing, plugin registries, DI containers configured by string, ORM lifecycle hooks, templates.
- Database triggers, functions and anything that writes to the same tables from outside the application.

Static analysis sees only what it models, and each of the items above can be invisible to it. Knip ships plugins for many frameworks' conventions, but a handler resolved from a container by a string built at runtime, a cron entry in infrastructure code, or an endpoint a partner calls twice a year can all look unused. The same blind spot applies to framework-discovered exports - file-system routes, page and layout files, scripts, generated code, plugin hooks - which a plain import scan never sees, so those findings need a framework-aware adapter. Reachability traces from the roots above, not from grep: an unused import can make the code it pulls in look referenced, and an import inside an unreachable file does not make that code live. A folder's name says what it was meant for, not what it holds: `legacy/` may hold the code that runs payouts, and `billing/` may hold a date formatter. Treat every raw dead-code finding as a hypothesis until it is checked against these roots and, where the risk justifies it, runtime evidence: access logs, job history, coverage from a production-like run.

## What to look for and how to find it

| Problem | What it looks like | How to detect it |
|---|---|---|
| Dead and unreachable code | Files, exports or routes nothing calls | [Knip](https://knip.dev/) (TS/JS), [Vulture](https://github.com/jendrikseipp/vulture) (Python), Psalm's unused-code analysis or PHPStan with a dead-code extension such as ShipMonk's (PHP); the output is a list of candidates, to confirm with the entry points, logs and coverage |
| Unused dependencies | Packages no source file seems to import | Knip, [deptry](https://deptry.com/) (Python), [composer-unused](https://github.com/composer-unused/composer-unused) (PHP); candidates only (see below) |
| Redundant dependencies | Several used packages for one capability | Manifest review grouped by capability (see below) |
| Duplicated functionality | The same logic copied with renamed variables | [jscpd](https://github.com/kucherenko/jscpd) (renamed clones with `--ignore-identifiers`, available from jscpd 5.2); grep for domain terms |
| Competing implementations | Two validation styles, two state stores, three permission checks | `grep` for each alternative; count call sites per alternative |
| Circular dependencies | Module A imports B imports A | [dependency-cruiser](https://github.com/sverweij/dependency-cruiser) or madge (TS); [Import Linter](https://import-linter.readthedocs.io/) (Python), [Deptrac](https://deptrac.github.io/deptrac/) (PHP) once you declare the modules |
| Excessive coupling and shotgun surgery | One business change touches eight files in unrelated folders | Fan-in/fan-out from a dependency graph; co-change analysis from git history as a lead to investigate |
| God objects | `UserService` with 60 methods and 15 injected dependencies | File length, method count, constructor parameters, churn |
| Feature envy | A function mostly computes on another object's data | Methods that take an entity and call five of its getters |
| Primitive obsession | `amount: number`, `currency: string`, `status: string` passed everywhere | Repeated parameter groups; string literals compared in conditionals |
| Unnecessary abstractions | Methods that only forward, extension points nobody extends, interfaces that mirror one class without marking a boundary | Call graph; implementations per interface, then a judgment call |
| Reinvented framework features | Own router, request validation, session handling, retry or job loop | Compare `lib/` and `utils/` against the framework's documentation |
| Abandoned approaches | Half the models on a new ORM, a `v2/` folder, a feature flag stuck at 100% | Both import styles present; flags never toggled |
| Incomplete or placeholder implementations | A search box with no working backend, a button with an empty handler, a production path returning hardcoded data, an error handler that reports success | Read what each user-facing action actually calls; search production paths for stubs, mocks, hardcoded values and fallbacks that swallow errors; names and static analysis only give leads |
| Disconnected or broken functional paths | An endpoint no screen calls, a screen whose action reaches nothing, a workflow that stops halfway, features that work alone and fail in sequence | Cross-reference routes, services and persistence writes; follow one call across each boundary; run a representative scenario end to end |
| Missing or inconsistent access and data protection | Authorization checked on some routes only, input validated in the form but not in the API, sensitive data in logs or responses | Per responsibility: trace the execution path and compare it with the other paths doing the same job; test with the wrong user and malformed input |
| Missing or inconsistent integrity and failure guarantees | A multi-step write without a transaction, a retried webhook that charges twice, failures swallowed, concurrent updates overwriting each other, no trace of who changed what | Per responsibility: ask what must hold when the call is repeated, fails halfway or runs concurrently, then read and test that path |

A few rows deserve a second look before becoming action items. A dependency relationship the graph reports is an observation, not a violation, until an approved architectural rule says it should not exist; without that rule it is a fact to record, not a reason to refactor. Duplication needs the same caution: similar-looking code is not necessarily duplicated responsibility - fixture data, generated code and different logic that reads alike produce matches a jscpd hit cannot tell from a real one. Every row is only as good as what the tool scanned: confirm which languages, files and directories it covered, what it excluded, and whether adapters this stack needs (ORM, templating, routing) ran at all. A jscpd hit also depends on the version: `--ignore-identifiers` does not exist before 5.2, and from 5.4.2 the default only matches names renamed consistently (`--ignore-identifiers=blind` matches any name with any other).

Agents make several of these rows easy to produce when they work without enough context or guidance. Asked for a validation, an agent can copy the style of the files it can see. Asked for a date calculation, it can add a package without noticing the project already has one. A new feature gets its own implementation next to the old one instead of extending it, or an interface with a single implementation that no requirement asked for. A refactor started in one session is left half done in the next, which never heard of it. And tests written from the implementation tend to assert what the code does rather than what the business expects, so they stay green while the behavior is wrong. Each choice is locally reasonable. What is missing is the context, guidance and verification that would make them consistent with each other.

Competing implementations deserve a closer look than the table suggests, because they are where the contradictions live. Count the call sites per alternative and you learn which one dominates, not which one is right. Say three permission checks turn up, with forty call sites, twelve and two. The two may be the abandoned experiment, or the only one the payment routes go through. Reading who calls each, and what those callers do, is the work.

Two analyses from git history tell you where to start. A **hotspot map** combines two measures. `git log --format= --name-only | sort | uniq -c | sort -rn` counts how many commits touched each path. That is change frequency only: a short config file or a lockfile can top the list, merge commits list no files by default, a renamed file's history splits in two and deleted files still appear. Combine it with size or complexity (line count, or cyclomatic complexity from a linter): messy code nobody touches can wait, messy code every feature passes through is where restructuring pays back first. **Co-change** lists files that repeatedly appear in the same commits. They are candidates for one responsibility, not proof of it: files also change together because of coupling you want to remove, or because one commit bundled unrelated work. Use the clusters as input when drawing module boundaries, not as the boundaries themselves.

## Look for what is missing, not only what is there

Most of the table above looks for what should not be there. Its last four rows look for the opposite: what appears to exist and does not work, and what should hold and does not. A search page can render and query an endpoint that returns a hardcoded list. A "Save" button can have an empty handler. A `catch` block can log the error and answer 200. A webhook handler can work until the provider retries it. Each feature can pass on its own and still fail inside a real journey: sign-up creates the user but never sends the email that the first login depends on.

Finding a suspicious implementation is not the same as establishing that a requirement is unmet. An endpoint with no internal caller may serve a partner, a placeholder may be deliberate, and a name containing `mock` or a `TODO` proves nothing in either direction. Names and static analysis alone cannot establish that a feature is incomplete, because that depends on what it was supposed to do. Once the requirement and the execution path are known, tracing the code can show exactly where it stops. What works in practice is cross-referencing UI actions, routes, services and persistence; following a call across each boundary (front end to API, API to queue, queue to worker); reading the stubs, hardcoded values and fallbacks; and running a representative scenario end to end where I can. Whether the observed behavior falls short is settled against requirements, documentation or what users expect, without inventing expectations to make a gap fit. The diagnosis records the gap and the evidence; understanding what the business needs is the job of Part 3, *Recover the Domain, Reorganize the Architecture*.

Guarantees work the same way. Authentication and authorization, input validation, transaction boundaries, idempotency, error propagation, concurrency, auditability, sensitive data handling, retries and recovery: which ones an application needs, and how firmly they must hold, depends on what it does and where it runs. This is not a security audit, and the absence of a mechanism is not automatically a defect: a prototype used by three colleagues and a payment flow do not need the same things. A detector finds a copied block on its own. Some analyzers can flag a missing control, but only against a rule someone has stated, such as "every route sits behind an authorization check". Finding a missing guarantee starts with knowing which guarantee is expected, which takes understanding the responsibility, the execution path and the risk. So I start from the responsibilities that move money, touch personal data or change state irreversibly, and ask what must hold when the call is repeated, fails halfway, runs twice at once or comes from the wrong user. Then I check whether every path doing that job enforces it, since a guarantee that exists on one route and not on its twin is the typical shape. Anything urgent that turns up (a data leak, an unprotected write, corruption in progress) gets escalated and stabilized now, not after the diagnosis.

## Using AI for the inventory

An agent is good at the tedious part: listing which authorization check every route handler uses, every place that sends email, every function that computes the same thing under a different name. Ask for inventories, not opinions, with a file and line for every entry. "List every write to the `subscriptions` table with file:line" produces something you can verify; "Is the billing code well designed?" does not.

Sort the results more finely than true or not yet known. The status of a finding answers two questions: is it true, and does it call for action. A **hypothesis** is not yet established as true ("the `/api/v1/export` route looks unused"). Once evidence settles it, it becomes one of three things: an **actionable finding** (true, and worth acting on), a **legitimate observation** (true, but no action needed, like two services calling the same internal API by design) or a **false positive** (a closer read contradicts it). Evidence is what a tool or a read of the code shows, and what counts depends on the risk: runtime evidence, an owner's answer, a read of the callers.

Keep that status apart from the decision about what to do. A finding can be fully confirmed while its treatment is still open: it stays an actionable finding, with a proposed treatment and a question attached. Not knowing what to do about something is not the same as not knowing whether it is true.

An agent's summary is a hypothesis by default; its file:line evidence is what lets you move it into one of the other categories. The inventory gets interesting where entries contradict each other: when the agent lists three permission checks, the useful question is which one the paths that move money actually call.

## Consolidate overlapping dependencies

Unused packages are easier, though not trivial. The tools above list candidates, and a package can be consumed without a visible import: through a framework convention, a plugin, a config file, a CLI command called from a script, generated code, runtime resolution or the infrastructure. Check those before removing anything. Redundant packages are harder because each one is used: axios, ky and `fetch`; Zod in forms and Yup in the API; Moment, date-fns and Day.js; two component libraries. Each works. Together they mean several error models, several sets of validation messages, and more code to ship, patch and learn.

1. **Inventory by capability, not by package.** Group the manifest into HTTP, validation, dates, state, UI and testing, and mark every group with more than one entry. Include hand-written equivalents (`lib/http.ts`) and platform features that make a package unnecessary (`fetch`, `structuredClone`, `Intl`).
2. **Find the consumers.** Grep for imports, or ask dependency-cruiser which modules reach each package (`--reaches`). Note which features each consumer uses; a consumer of one axios interceptor is cheap to move.
3. **Choose against requirements:** runtime and browser support, maintenance and license, types, bundle size, what the framework expects, and which option already has most consumers. Record the decision and its reason in a sentence or two.
4. **Migrate consumers** module by module, behind a small wrapper or with a codemod.
5. **Remove** the obsolete package with its types, configuration and wrappers.
6. **Hold the line.** ESLint's `no-restricted-imports` can reject the banned package with a message naming the replacement; a dependency-cruiser rule can forbid `^node_modules/(axios|moment)/` (anchored, so `axios-retry` is not caught by accident); a code owner on the manifest turns every new dependency into a reviewed decision.

The last step is enforcement, not diagnosis: everything before it describes what exists and what to decide, and making the decision hold as new prompts arrive is a separate job that comes later in the series. It matters here because nobody decided to have three date libraries: an agent reaches for the library it knows best unless it sees what the project already uses.

## Declutter before restructuring

Deleting verified dead code, unused or replaced dependencies and finished feature flags is the cheapest improvement available and makes every later step smaller. Do it in its own commits, separate from behavior changes: the review stays small, a regression is easier to trace and the deletion is easy to revert.

How much evidence a deletion needs depends on what it can break. A raw detector result is a list of candidates. A verified reachability analysis is more: the tool understands the language and the framework, it was given the real entry points, the code is internal, and nothing dynamic or external can reach it. For a private helper that is enough, with no waiting period. For anything a partner, a scheduled job or a rare business event could reach, static evidence alone is not enough. There, instrument first: log a warning with a distinctive tag when the suspect path runs and ship it. A hit shows the path runs, though a health check or a crawler can trigger it too. A period without hits is evidence of non-use, not proof, and only within the window you observed, so combine it with the owner's answer and a read of the callers when the risk calls for it. Code that handles year-end billing, a disaster restore, an annual partner export or an error path may stay silent for months, so choose the window from the business calendar and the risk, and confirm with whoever owns the feature before deleting. Version control keeps the deleted code recoverable; data the code would have written is not.

Passing tests count as evidence only for what they cover and assert. A suite that never exercised the removed path cannot notice its removal, and an unchanged result does not show that behavior was preserved. Add a targeted check of the responsibility the deletion touches.

## Decide what to keep, refactor, replace or rebuild

The inventory is also the evidence for the larger decision, and it is rarely one decision for the whole application. Most of the projects described here are best served by a mix: keep the parts that are sound, refactor the ones whose behavior is right but whose structure is not, and replace the ones where neither is worth keeping.

| Strategy | Fits when | Main risk |
|---|---|---|
| Keep | The part meets the known needs, is understood, its residual risks are acceptable and nothing justifies intervening now | Leaving it unenforced, so the slop around it spreads into it |
| Remove | Dead code, unused features, layers without a responsibility | Hidden entry points (see above) |
| Refactor in place | Behavior is right, structure is wrong, tests can pin it | A long tail of half-moved callers |
| Reimplement a module | The module's design is unsalvageable but its contract with the rest is clear or can be made clear | Missing behavior nobody wrote down |
| Progressively replace the architecture | The foundations (framework, data model, deployment) cannot carry the product's next stage, but the product must keep running | Transitional architecture that never gets removed |
| Rebuild | Little of the code is worth keeping, the product is small or not yet in heavy use, and the data can be migrated | Underestimating what the old system does; a long period without delivering features |

I weigh the same criteria every time: how sound the existing architecture is; the business and operational requirements, including what may not break or stop; the security and data risks of keeping the current code even for a few months; how maintainable each part is; where the product is expected to go; how complex the data and integration migration would be; and the cost of retaining the current implementation against the cost and risk of replacing it. A rewrite is not a failure of discipline. For a small application with a broken data model and few users, rebuilding on a sound foundation can be the cheapest path. What makes rebuilding dangerous is doing it blind: without an inventory of what the current system actually does, a plan for its data, and a way to compare old and new behavior before switching. Those are the same prerequisites refactoring needs, which is why diagnosis comes first whichever way the decision goes.

```mermaid
flowchart TD
    accTitle: From a detected signal to a justified decision
    accDescr: A signal becomes a hypothesis and is investigated. If the evidence is insufficient, the hypothesis stays unresolved and the investigation continues. Otherwise the finding is classified as a false positive, a legitimate observation needing no action, or an actionable finding. An actionable finding gets a risk and impact assessment and a proposed strategy. The decision stays proposed while a blocking question remains, and can be approved once none does.
    A[Signal: tool report or suspicious observation] --> B[Hypothesis]
    B --> C[Investigate and gather evidence]
    C --> D{Evidence sufficient?}
    D -->|No| U[Hypothesis unresolved]
    U -->|Investigate further| C
    D -->|Yes| E{Classification}
    E --> F[False positive]
    E --> G[Legitimate observation, no action]
    E --> H[Actionable finding]
    H --> I[Assess risk and impact]
    I --> J[Propose a strategy]
    J --> K{Blocking question left?}
    K -->|Yes| L[Decision stays proposed]
    L -->|Question answered| C
    K -->|No| M[Decision can be approved]
```

*The finding's status says what is established and whether it calls for action; the decision's status says what will be done. Different parts of the same application may end up with different strategies.*

## Reference: the codebase assessment playbook

A codebase assessment does not run as a waterfall: steps overlap and repeat, and an urgent security, data-integrity or operational issue found along the way gets stabilized immediately rather than queued behind the rest of the diagnosis.

### The workflow

| Step | Inputs | Actions | Outputs | Required? | Done when |
|---|---|---|---|---|---|
| 1. Baseline | Repo, lockfile, stated runtime/toolchain versions | Install as declared; run build, type check, lint, tests | List of failures that predate this work | Required | Build, type check, lint and tests run; failures sorted into predate-this versus caused-by-this |
| 2. Entry-point roots | Framework docs, infra config, cron/queue definitions | Write down every way execution enters the system | Root list that scopes every later reachability check | Required | Every entry-point source listed: routes, jobs, CLI, framework conventions, triggers |
| 3. Tool scans | Entry-point roots, baseline | Run the detectors (table in What to look for), giving the reachability tools the entry-point roots | Per-tool findings, each a hypothesis until checked | Required | Each reachability tool run with the roots; each hit logged as a hypothesis |
| 4. Git-history hotspots and co-change | Commit history | Hotspot map (change frequency x size or complexity); co-change clusters | Restructuring candidates, module-boundary leads | Optional on young or small repos | Top files named, or skipped with the reason recorded |
| 5. Runtime evidence | Access logs, job history, a production-like run or an instrumented release; needs step 3's suspects | Correlate suspect paths against actual traffic and jobs | Confirmed-live status for paths with hits; for paths without, "no hits over window X", which is one indication of non-use and never proof on its own | Optional; one source of evidence among several, and not needed where a verified reachability analysis suffices | Every deletion candidate has evidence proportional to its risk and uncertainty: a verified reachability analysis for internal code, otherwise sources combined as the risk requires (hits over a window set from the business calendar, an owner's answer, confirmed callers) |
| 6. Responsibility inventory | Entry-point roots, codebase; can run alongside steps 3-5 | List what each part of the system is responsible for, with file:line; AI tools can produce the entries, manual review works too | Entries sorted into hypothesis, actionable finding, legitimate observation or false positive | Required; using AI to produce it is optional | Every entry has a status; every hypothesis names the evidence that would settle it |
| 7. Functional paths and guarantees | Responsibility inventory, requirements or documentation if any | For responsibilities that move money, touch personal data or change state irreversibly: trace UI, route, service and persistence; look for stubs, hardcoded data and swallowed errors; check which guarantees (access control, validation, transactions, idempotency, failure handling) each path enforces; run a representative scenario where possible | Gaps recorded with evidence and, where one exists, the expectation they were compared with; no requirement invented | Required for high-risk responsibilities, proportionate elsewhere | Each high-risk responsibility traced end to end; each gap is a finding with evidence, not an assumed defect |
| 8. Dependency assessment | Manifest, call sites | Group by capability; consolidate only where packages compete for the same responsibility and redundancy is confirmed | Deliberate, non-competing responsibilities per capability, legitimate variation justified, with a decision record where consolidated | Assessment required; consolidation conditional on confirmed redundancy and a justified engineering decision | Every capability has a stated responsibility; every consolidation lists the losing package's consumers and an owner who agreed |
| 9. Safe decluttering | Code, dependencies and flags with evidence that they are unused | Delete in isolated commits; where reachability is uncertain, instrument and observe for a window that fits the business calendar and the risk | Smaller codebase, verified behavior | Conditional: deletion only once the evidence is sufficient; no observation period where a verified reachability analysis or low risk makes it unnecessary | Build, type check and tests match the step-1 baseline, plus targeted verification of the affected responsibility: unchanged results only cover what the tests assert |
| 10. Strategy per part | Everything above | Weigh the strategy-table criteria per responsibility | Candidate strategy with the evidence behind it, pending approval | Required | Candidate strategy recorded with evidence, pending approval |

The rigor of investigation and verification rises with the specific risk of each responsibility, not a blanket rule that makes every optional step mandatory whenever money, personal data or an operational dependency is involved.

### Finding record

One entry per responsibility or suspect path, kept in a register rather than in someone's memory: one markdown or CSV file in the repo, one row per entry.

```
id:
location:        file:line or module
observation:      for a gap: what was observed, what was not found, where it was looked for
expectation:      requirement, document or person it was compared with, or "unknown" (never invented)
evidence:         file:line, plus tool+command or log window; required for anything but hypothesis
status:           hypothesis (not yet established as true) | actionable finding (true, worth acting on) | legitimate observation (true, no action) | false positive (contradicted)
risk:             money | personal data | availability | data integrity | none known
proposed treatment: keep | remove | refactor | reimplement | progressively replace | rebuild
decision status:  proposed | approved by <name/role>  (single-owner projects may leave this informal)
open question:     what would settle it; blocking | non-blocking
```

| Transition | Trigger |
|---|---|
| hypothesis -> actionable finding | Runtime evidence, an owner's answer, a read of the actual callers or an end-to-end run confirms it, and it warrants action |
| hypothesis -> legitimate observation | The same evidence confirms it is true and no action is needed |
| hypothesis -> false positive | The same check contradicts it |
| hypothesis -> hypothesis | The evidence is not enough; record what would settle it |

`proposed treatment` is a recommendation; `decision status` records who approved it. A decision stays `proposed` while a blocking question is open: one whose answer could invalidate the strategy or leave an unacceptable risk. A documented question that cannot change the strategy does not prevent approval. A finding whose treatment is still undecided keeps its status.

### Decision rule per strategy

Approve a part's treatment when:

- **Keep:** the existing behavior meets the known needs, the residual risks are acceptable, and nothing justifies intervening now.
- **Remove:** evidence is proportional to the uncertainty and risk of the path. For internal code, a verified reachability analysis can be enough. Otherwise combine sources until the remaining uncertainty is acceptable: an owner's confirmation, a read of the actual callers, runtime evidence over a window fitted to the business calendar (a hit shows the path runs; silence counts only within the window and never settles it alone), plus a targeted check of the affected behavior. A raw detector result and a passing test suite are never enough on their own.
- **Refactor in place:** characterizing tests exist or can be written before the structure changes.
- **Reimplement a module:** the contract with its callers is written down and confirmed, not inferred from reading the code.
- **Progressively replace the architecture:** a cutover and rollback condition is defined (Part 6, *Refactor, Replace or Rebuild: Modernizing a Working Product*, covers how).
- **Rebuild:** the business and data-migration cost has been estimated, not assumed.

### Completion checklist

- [ ] Baseline recorded; failures sorted into predate-this versus caused-by-this
- [ ] Entry-point roots written down and given to each reachability scan as its entries
- [ ] For each scan: languages, directories, exclusions and adapters recorded
- [ ] Hotspot and co-change step done, or skipped with the reason recorded (optional: young or small repos)
- [ ] Functional paths and guarantees traced for the high-risk responsibilities; gaps recorded as findings, without invented requirements
- [ ] Every finding carries a status: hypothesis, actionable finding, legitimate observation or false positive; none left unlabeled
- [ ] Evidence proportional to risk and uncertainty gathered for anything about to be deleted: a verified reachability analysis, or sources combined as the risk requires (runtime evidence over a stated window, an owner's answer, confirmed callers)
- [ ] Urgent security, data or operational issues raised and stabilized, not queued
- [ ] Deletions made in separate commits, with targeted verification of the affected responsibility; observation window set from the business calendar and the risk, or skipped with the reason (verified reachability, low risk)
- [ ] Dependency assessment done; consolidation only where redundancy is confirmed, decisions recorded with their reasons
- [ ] A candidate strategy proposed per responsibility, with the evidence behind it and its decision status marked
- [ ] Open questions listed explicitly and marked blocking or non-blocking, not silently dropped

Hand-off to Part 3, *Recover the Domain, Reorganize the Architecture*: the findings register (including gaps found and the expectations still to be established), the risks, the open questions and the candidate strategy per part.

---

*References: [Knip](https://knip.dev/) · [Vulture](https://github.com/jendrikseipp/vulture) · [deptry](https://deptry.com/) · [composer-unused](https://github.com/composer-unused/composer-unused) · [jscpd](https://github.com/kucherenko/jscpd) · [dependency-cruiser](https://github.com/sverweij/dependency-cruiser) · [Import Linter](https://import-linter.readthedocs.io/) · [Deptrac](https://deptrac.github.io/deptrac/) · Fowler, [Refactoring catalog](https://refactoring.com/catalog/).*
