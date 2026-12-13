# Upgrade [site] from [verified source] to [target]

Copy this template into the site's plan area. Follow its planning rules. For a standalone site, retain the sections required by `docs/PLANS.md` and `docs/exec-plans/template.md`. Replace all brackets, include exact commands from the owning workspace and update results as work proceeds. Keep credentials, content, raw logs, images and database evidence in private storage outside Git.

## Purpose and acceptance

[What may change, what must stay identical, explicit exclusions, owner, release authority, acceptance criteria and rollback triggers.]

## Progress

- [ ] [UTC time] Original, deployed and target sources verified. [Evidence, chosen route and blockers.]
- [ ] [UTC time] Local differences inventoried and old behavior recorded.
- [ ] [UTC time] Database and media restored in isolation and verified.
- [ ] [UTC time] Source reconciled and migration rehearsed where required.
- [ ] [UTC time] Automated, visual and manual acceptance passed. Differences explained.
- [ ] [UTC time] Previous build tested after new writes on a copy.
- [ ] [UTC time] Reviewed release promoted within scope and verified, or handoff recorded if release is out of scope.

## Context and orientation

[Original archive/revision and hashes, deployed commit and local changes, target artifact and hashes, route and evidence for eligibility, required intermediate checkpoints, app and repository roots, dependency owner, runtime, hosting, adapters, private evidence references.]

## Branch, worktree and review

[Branch, checkout, protected work, exact review base and head, reviewer, delivery route and cleanup.]

## Plan of work

[Map each customization from its original location to the new implementation. Include deleted features and dependencies outside the app. Assign each row a verification case.]

| Behavior | Original / local difference | Target and decision | Test and result |
| --- | --- | --- | --- |
| [feature or setting] | [path and behavior] | [preserve, adapt or retire with reason] | [case] |

## Canonical durable docs and workflow lock-in

[Name the lasting guides, owner and exact commands or operational changes to document. Keep site-specific decisions in the site.]

## Concrete steps and dependencies

[Commands, working directories, tool versions, fixtures and expected output. Identify authorized targets, isolation checks and blocked external effects. Describe restore proof, source merge order, migration dry run, promotion, worker ownership, write policy and abort point.]

## Validation and acceptance

Use separate rows by route, viewport, role, state and environment. Include negative tests. Mark unavailable cases explicitly. Record before/after hashes, release IDs and review decisions without private data.

| Case | Baseline | Candidate | Live if authorized | Evidence / disposition |
| --- | --- | --- | --- | --- |
| Data, types, indexes, media and permissions | [ ] | [ ] | [ ] | [ ] |
| Public, mobile, metadata, redirects, search | [ ] | [ ] | [ ] | [ ] |
| Editor, custom blocks, previews, draft history | [ ] | [ ] | [ ] | [ ] |
| Auth, tools, integrations, denied access | [ ] | [ ] | [ ] | [ ] |
| Scheduling, first response, cache recovery | [ ] | [ ] | [ ] | [ ] |
| Rollback after a new edit and upload | [ ] | [ ] | [ ] | [ ] |

## Idempotence and recovery

[Safe retry, receipts to retain, previous artifact and configuration, compatibility after writes, traffic switch, worker handling, restore authority and preservation of newer edits.]

## Surprises and discoveries

[UTC time, observation, reproducible evidence and impact.]

## Decision log

[UTC time, decision, reason and owner. Identify accepted differences and pre-existing issues.]

## Outcomes and retrospective

[Final revisions, verified results and exceptions, recovery location, durable docs, cleanup, remaining risks and next safe action. Record the last revision date and reason.]
