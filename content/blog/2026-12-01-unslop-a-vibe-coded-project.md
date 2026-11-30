---
layout: post.njk
title: "How to Unslop a Vibe-Coded Project"
description: "How I approach an AI-built application that has outgrown its foundations: noticing when the structure starts getting in the way, taking ownership of what exists, designing for the next changes and deciding what to keep, refactor, replace or rebuild."
date: 2026-12-01
tags: [ai, architecture, refactoring, software-modernization]
poster: /assets/content/unslop-a-vibe-coded-project.webp
ogImage: /assets/content/unslop-a-vibe-coded-project.jpg
series: from-vibe-coding-to-software-engineering
order: 1
---

> **TL;DR:** AI-assisted development can now produce working software quickly; owning it is a separate job. When an AI-built application starts carrying real business responsibilities, the work is to preserve its behavior, business knowledge and data, and to give it foundations that fit its future: one authoritative owner and contract per responsibility, guarantees that cannot be skipped, structure where it absorbs change and none where it does not. Some parts are kept, some refactored, some replaced or rebuilt, decided part by part on evidence. Tests, contracts and automated checks then keep the result from sliding back, for developers and coding agents alike.

The interesting problem with vibe coding starts when it works. A founder validates an idea in a few weeks. A business finally gets the internal tool it never had the budget for. People start using it.

Congratulations. You now have software to maintain. Soon it holds customer data, payments or a team's daily work, and someone has to secure, operate and extend it. Getting the code written has become cheaper. AI hasn't abolished technical debt. It's made credit easier to get. Keeping the resulting application secure, reliable and useful is another expense entirely. So taking over an application whose functionality has proven its value, but whose architecture, implementation and guarantees nobody deliberately established, is becoming an ordinary engineering job. The goal is not necessarily to save the code. It is to preserve what the product is worth and give it foundations suited to where it is going.

An agent extends a codebase by imitating what it finds nearby and solving the prompt in front of it. Each answer can be locally reasonable. After enough iterations, the result can become what we call slop: code that works, with an architecture nobody chose. Agents are remarkably efficient at implementing architectural decisions, including the ones nobody made. Slop takes several forms, often in the same module:

- **Competing answers to one question.** Four authorization checks, two HTTP clients, a half-finished migration to a new ORM.
- **Too little structure.** Route handlers that validate, authorize, query, charge and send email; components that know table names.
- **Too much structure.** Interfaces that mirror a single class and mark no boundary, services that only forward calls, a plugin system with one plugin.
- **Uncontrolled dependencies.** Packages added per prompt, modules importing each other's internals, import cycles.
- **Missing guarantees.** Uniqueness checked only in application code, tenant filters that each query has to remember, and external side effects that are not reliably coordinated with changes to application state.
- **Inconsistent mechanics.** Connections and subscriptions opened and never released; errors thrown in one place, returned in another, swallowed in a third.
- **Reinvented infrastructure.** A custom router, validator or job loop next to a framework that already provides one.

Two of those entries point in opposite directions, on purpose. Slop is not only the missing layer. Agents imitate what they find nearby, and a lot of what they find is layered code, so they can produce structure as readily as shortcuts. In a review it looks respectable. It changes no more easily than the mess, and it has more files to open. Put enough interfaces around a bad decision and somebody will eventually call it architecture. Too little and too much structure have the same origin: nobody asked what a change would need.

Unslopping turns such a product into an application a team can keep changing. What it has to preserve is the product's behavior, the business knowledge encoded in it and its data, not necessarily its code. Depending on what an assessment finds, some parts are kept, others restructured, replaced or rebuilt. In every case the work is the same at its core: deciding, responsibility by responsibility, which code owns it and what its contract is, and removing whatever competes with or obscures that decision. Clear ownership does not mean a single implementation: Strategy and Adapter exist precisely to have several. What matters is that the variation is intended, sits behind one authoritative contract, and is selected in one place.

```mermaid
flowchart TB
    accTitle: From accidental to intentional structure
    accDescr: Before, two handlers each carry their own authorization check and reach the database, SDK and utilities directly. After, entry points call billing and membership modules that share explicit contracts and shared capabilities.
    subgraph BEFORE["Before: accidental structure"]
        direction LR
        UI1[UI] --> H1[Handler A]
        UI2[UI] --> H2[Handler B]
        H1 --> A1[Auth check A]
        H2 --> A2[Auth check B]
        H1 --> D1[(Database)]
        H2 --> D1
        H1 --> S1[SDK]
        H2 --> S1
        H1 --> U1[Utilities]
        H2 --> U1
    end
    BEFORE --> T["Understand / simplify / restructure"]
    subgraph AFTER["After: intentional structure"]
        direction TB
        ENTRY[Entry points] --> BILLING[Billing module]
        ENTRY --> MEMBERSHIP[Membership module]
        BILLING --> CONTRACTS[Explicit contracts]
        MEMBERSHIP --> CONTRACTS
        BILLING --> CAPABILITIES[Shared capabilities]
        MEMBERSHIP --> CAPABILITIES
    end
    T --> AFTER
```

*Conceptual, not a graph of a real project: the aim is to keep the product's value while replacing accidental structure with explicit responsibilities and contracts.*

## From prototype to product

A prototype rarely becomes a product through some grand strategic decision. It usually starts with something like, "By the way, could we add another customer?"

A prototype demonstrates the value of an idea. A product has to deal with the consequences. Those consequences usually arrive disguised as perfectly ordinary requests. A few hypothetical situations, common to software of any origin:

- A feature built for one user becomes multi-tenant, and every query now has to be scoped to an organization.
- A simple operation becomes concurrent: two requests that check whether a subscription is active and then cancel it can both succeed, because the check and the write were never one step.
- A previously non-critical integration becomes essential: handling an API error is no longer just a technical concern. It is about preventing missed or duplicate customer charges.
- The product accumulates sensitive data, and who may read what stops being a detail of the user interface.
- Several developers, or several agents, start changing the same codebase, and conventions that lived in one person's head no longer hold.

Nothing particularly new to anyone who has inherited a codebase with a few years of development behind it. And to be fair, many AI-built applications are perfectly adequate for their current needs. What AI changes is the rate at which decisions accumulate, and with it how soon the engineering work is needed. Each decision may be perfectly reasonable in isolation without the whole being reasonable at all. We can now find ourselves with problems that used to take us years to create.

## When the foundations need attention

Every codebase contains imperfect code. A long function or a duplicated helper is a local cost, paid when someone reads it. The problem worth addressing is structure that has become an obstacle to the product's evolution, and it shows in what changes cost:

- A small business change, such as a new plan or a different discount rule, requires edits in unrelated parts of the system.
- Nobody is sure which implementation is authoritative, so a fix lands in one copy and the bug survives in another.
- Code that is probably obsolete stays, because removing it feels riskier than keeping it.
- The same responsibilities regress again and again: billing, permissions, notifications.
- Generating code faster is a curious achievement when every new feature takes longer to deliver.

This is why code quality is not primarily an aesthetic concern. Clean-looking code can still scatter one business rule across five files, an elaborate architecture can be pure ceremony, and plain code can be exactly right. What matters is whether the implementation supports the product's present requirements and the changes it is likely to need next. When it does not, generating more code makes the situation worse faster, because each addition copies the nearest example, and the nearest example is often the problem.

## Take ownership before restructuring

Restructuring an application you do not yet understand replaces one set of accidental decisions with another: a cleaner architecture may simply give your misunderstandings better names. Taking ownership means understanding the system well enough to answer for how it evolves. We should not confuse the architecture we inherit with the one we want to establish, or forget that we need a way to get from one to the other. Part 3, *Recover the Domain, Reorganize the Architecture*, explores this distinction between observed, intended and transitional architecture. In practice, taking ownership covers:

- the actual behavior, including the odd cases customers rely on;
- the business model the code serves, with its rules, invariants and the reasons behind them, not only how the code happens to be organized;
- the users and their operational needs;
- the data and the external systems the application talks to;
- the rules and guarantees that must hold;
- the responsibilities already present in the code, often more than once;
- the changes the product will need to support next.

The code is the most detailed evidence available, and often the only written record of how the business works. It records what was asked for, prompt by prompt, which is not always what the business means.

Before changing anything, establish what the existing build, tests and checks prove, what they do not, and which of them already fail. Part 2, *Diagnosing an AI-Built Codebase*, covers that baseline in depth. Identifying the application's entry points helps distinguish dead code from code we thought was dead until we discovered that a partner still uses it twice a year. Understanding the business model then helps establish whether we need to reorganize the code or reconsider how it represents the business. In the latter case, refactoring alone may not be enough. Tools and agents produce this kind of analysis quickly; it becomes a basis for decisions once checked against runtime evidence and the people who own each part.

## Design for the next changes

An architecture can look organized, with neat folders and an interface per service, and still require a business rule to be updated in four places. The test of a structure is what it makes easier to change. If changing a discount requires opening a controller, a service, a repository, a strategy and a utility file, I would at least like to know what all those layers are doing for me. A few examples of the decisions involved:

- **One home for a business operation.** When a plan change is implemented in an HTTP handler, a background job and an admin screen, each with slightly different rules, the operation moves into one application operation that all three call. The handlers keep only the translation between their protocol and that operation.
- **Explicit authorization decisions.** A role check copied into forty places becomes one named policy, called from the operations every entry point passes through. Changing who may manage billing becomes one change with its tests.
- **An isolated third-party SDK.** When a payment provider's types and identifiers have spread through components and database columns, every SDK upgrade becomes a project. A small contract in the application's own terms, implemented once for the provider, contains that.
- **Data with an owner.** A module whose tables are queried directly by other modules cannot change its storage without breaking them. Making one module responsible for each table, and having others go through it, is what makes the boundary real.
- **Fewer layers where they do nothing.** A service whose methods only forward to a repository, or an interface that mirrors a single class and marks no boundary, can be removed. The resulting code is smaller and easier to follow.
- **Several implementations, intentionally.** Exporting to CSV and XLSX, or supporting two payment providers, is legitimate variation. It belongs behind one contract, with the choice made in one place, instead of as the same conditional repeated wherever the variation matters.

Behind these decisions are a few straightforward principles: separating concerns, making it clear who owns each responsibility, composing small components rather than multiplying layers, and introducing abstractions only where they genuinely make future changes easier. Applied with judgment, they often make a system simpler and smaller than the one it replaces; a pattern applied to a problem the code does not have is just more code to change around.

## Keep, refactor, replace or rebuild

There is rarely one correct strategy for a whole application. Its parts differ in quality, in value and in risk, and most of these projects are best served by a mix, chosen part by part:

- **Keep** a part that works, is understood and rarely changes, and protect it so the slop around it does not spread into it.
- **Remove** dead code, unused features and layers without a responsibility.
- **Refactor in place** when the behavior is right, the structure is wrong, and tests can pin the behavior.
- **Reimplement a module** when its design cannot be saved but its contract with the rest of the application is clear or can be made clear.
- **Progressively replace the architecture** when the foundations (framework, data model, deployment) cannot carry the product's next stage, but the product must keep running.
- **Rebuild** when little of the code is worth keeping, the product is small or not yet in heavy use, and the data can be migrated.

The criteria stay the same: the business value of the part; how well its existing behavior is understood; how sound its architecture is and how maintainable its code; the security and data risks of keeping it even for a few months; what may not break or stop while the work happens; where the product is expected to go; how complex the data and integration migration would be; and the cost of retaining the current implementation against the cost and risk of replacing it.

A rewrite is not a failure of discipline. Neither is deleting an abstraction. We are allowed to stop paying for decisions that no longer make sense. When the central model is wrong, for example when billing is attached to users and the business bills organizations, every part depends on the mistake, and a controlled rebuild or a progressive replacement with a data migration is often cheaper than refactoring around it. For a small application with few users, rebuilding on a sound foundation can be the cheapest path of all. What makes rebuilding dangerous is doing it blind: without an inventory of what the current system actually does, a plan for its data, and a way to compare old and new behavior before switching. Refactoring needs the same three things. Whichever strategy a part receives, preserving the product's behavior, business knowledge and data takes deliberate work; none of it survives by default.

Knowing what needs to change is one thing. Knowing where to start is another. Leaked secrets, broken access control and data corruption are fixed first, minimally, before any structural work. Everything else moves in small, releasable steps, with tests that pin today's behavior and an explicit recovery strategy for every cutover.

## Make the improvements last

A cleanup that the next round of development can undo is a temporary improvement. If the codebase still offers three ways to call the payment provider, the next feature will pick one of them, and if nothing rejects an import that bypasses a module's public interface, the boundary will erode one convenient shortcut at a time.

Improvements last when they are encoded where development happens. Tests protect the behaviors that matter, including those discovered during the assessment. Explicit contracts tell every caller how to use a capability. Reusable capabilities, such as one way to authorize, one way to call an external service and one way to record a side effect, give new code something better to copy than the old patterns. Automated checks make the most important architectural rules fail the build; rules a machine cannot decide reliably belong in documented decisions and in review.

## Keep developing with AI

The idea is not to stop using AI, but to give it better foundations to work with. An agent works from what it can see.

Give an agent a codebase with four authorization mechanisms and ask it to add a feature. Don't be too surprised if you end up with five.

At least the new one will probably have tests.

Where each responsibility has one recognizable home, the same request can name the operation to follow, the policy to call, the state model to extend and the integration contract to use. The agent composes established capabilities instead of inventing new ones, and review can concentrate on what is actually new. The foundations take engineering effort, and they give developers and agents a more predictable place to implement, review and verify changes.

## Engineering after the prototype

Design patterns, separation of concerns, dependency management, refactoring and automated verification existed long before coding agents. What is changing is the context in which we apply them.

I expect more applications built with AI assistance to reach a stage where their functionality has proven valuable and their foundations need to evolve. Understanding them, recovering their business knowledge, improving their architecture and sometimes rebuilding them entirely could become a bigger part of our work as software engineers.

Knowing design patterns and engineering practices is one thing. Knowing when to use them, when to do without them and where not to compromise is another. That is where experience makes the difference. This article opens the series *From Vibe Coding to Software Engineering*, where I go through these practices in more depth.

If you have built an application with AI assistance and want to take it further, I would be interested in helping you assess, restructure, modernize or rebuild it, and establish the foundations for its continued development.

[Feel free to get in touch](/contact/).

---

*References: Fowler, [Refactoring catalog](https://refactoring.com/catalog/) · Cartwright, Horn and Lewis, [Patterns of Legacy Displacement](https://martinfowler.com/articles/patterns-legacy-displacement/) · Evans, "Domain-Driven Design: Tackling Complexity in the Heart of Software" (2003) · Feathers, "Working Effectively with Legacy Code" (2004) · Ford, Parsons and Kua, "Building Evolutionary Architectures" (2017).*
