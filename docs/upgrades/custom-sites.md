# Upgrading a customized site or workspace

Use the [route table](../workflows/upgrading.md) first. This procedure guides a reviewed port. It does not extend the automatic migration's supported versions. Keep an [execution plan](plan-template.md) with recorded decisions and evidence. A handoff should tell the next agent exactly what is safe to resume.

## 1. Identify three sources

Keep three separate, immutable references outside the working tree.

- **Original** is the starter the site inherited. Read its export manifest, creation commit, release metadata, lockfile and any later partial upgrades. Match files against an official archive or a known original Git tree. Record both package and embedded core versions if they differ.
- **Site** is the current deployed revision plus an inventory of unpublished work. Check the workspace root as well as the app. Record the previous deploy, runtime, build root, package manager, shared imports, patches, environment variable names and which services each environment reaches.
- **Target** is the official release archive. Check its SHA-256 against the published release, match the separate manifest and verify each file. Record the revision and digest. Never trust a manifest supplied solely by an unknown checkout.

If the original is uncertain, list candidate releases and unmatched modules. Recover the missing provenance before a merge. A modified version number cannot establish compatibility.

For a pre-3.x site, separately rehearse the transition to a verified 3.x baseline in isolation. Map legacy configuration, identity, media, authentication, scheduling and data to their 3.x equivalents. Run the site and prove behavior and data preservation there. Record this checkpoint even if it never goes live. If the transition cannot be demonstrated, stop and scope the missing migration. Never point the 3.x kit at the older site. Only a real compatible standalone 3.0.0 or 3.0.1 site can enter the [kit](4.0.0/README.md).

## 2. Record what must survive

Compare the same app-relative paths in all three trees. In a clean directory containing source-only copies, run the following. Git returns 1 for differences. Investigate any other nonzero exit. Keep paths and reports private.

    git diff --no-index --name-status --find-renames original/ site/
    git diff --no-index --name-status --find-renames original/ target/

List added, edited, removed and moved files. Pair this with the [architecture map](4.0.0/CHANGE-MAP.md), [settings](4.0.0/settings-map.json) and [layout moves](4.0.2/file-map.json) at the corresponding transition. Never apply both maps blindly. Inspect runtime registrations and stored data too. A removed file can represent an intentional removal or a feature now provided elsewhere.

| Area | Evidence and preservation decision |
| --- | --- |
| Workspace | Keep root lockfile, runtime, dependency overrides, build scripts, aliases, CI and deploy root. Adapt commands to the host workspace. Avoid a second lockfile. |
| Native configuration | Trace every old setting, extension and plugin to its consumer. Compose server code in `src/payload.config.ts`, browser-safe settings in `src/site.config.ts`. Check for duplicate plugin fields, tabs and hooks. |
| Content and UI | Inventory every block slug, field, conditional control, localized value, rich text node and renderer in use. Preserve custom sections, theme, headers, navigation, routes and preview query parameters. |
| Data and files | Preserve collection names, IDs, defaults, relationships, versions, drafts, indexes, media keys, variants and private access. Check provider-specific storage, permissions and URL generation. |
| Access and integrations | Test each role and denial, real tool grants, authentication callbacks, private downloads, forms, email, webhooks and custom consumers. Preserve useful project context before retiring obsolete services. |
| Publication | Inventory future and unfinished jobs, queues, runner cadence, schedule targets, cache invalidation and recovery. Explicitly preserve enabled behavior even when new defaults disable it. |

For upstream-only changes adopt the target after review. Carry local-only changes to the matching destination. When both sides changed, merge intent by hand and test it. Preserve local deletions unless needed and reviewed. Stop on collisions, unowned settings or missing destinations. Record the resolution and a test for each row. Regenerate generated files using the site's own toolchain.

## 3. Rehearse on copies

Before making changes, capture the old app with the [evidence tools](evidence.md). Save source, dependencies, environment references, a consistent type-preserving database backup, indexes, storage objects and deployment configuration. Restore to isolated targets and verify the restored data, relationships, permissions and object bytes. Disable all outward effects including live messages, webhooks, payments and workers. Check actual bindings. A preview hostname can share production storage.

Run old and candidate builds against equivalent private copies. Separate fixtures that change data from unchanged comparisons. Use the site's package manager for generation, type checks, lint, unit and integration tests and a production build. Test the real app in an external browser. Follow the [acceptance checklist](4.0.0/ACCEPTANCE.md) for applicable checks and add site-specific cases. Check old and new URLs, status, redirects, metadata, search, sitemap, mobile menus and layout. Verify anonymous, editor and restricted access separately.

Create a disposable draft, edit, preview, exit, publish, schedule and withdraw it where supported. Check the **first** anonymous response after each operation, including cold and warm cache. Verify failures are visible and retriable. Exercise editor uploads, replacements, variant serving, denied downloads and deletion on isolated storage. Compare original records again. Investigate every unexpected delta, including pre-existing defects. Rehearse rollback against a copy containing a new edit and media. Verify the old release can read both.

## 4. Release and recover

Proceed only within the authorized scope. Confirm exact reviewed source, deployment destination, working restore, rollback owner, write policy and acceptable differences. A schema change, data conversion or incompatible writer requires a controlled cutover. The versioned kit requires stopped writers. For a source-only deployment with continuous writes, prove old/new compatibility, track concurrent edits separately and prevent duplicate workers. If this cannot be proved, stop and agree on a safe window.

Check the serving revision and aliases, read-only routes, real assets, access boundaries, queues, logs, database and screenshots immediately after promotion. Keep live writes separate and explicitly authorized. Record remaining gaps. Unexpected data loss, wider access, broken publishing or unexplained visual changes block acceptance.

For a compatible rollback, return traffic to the previous build with its lockfile and settings. Verify recent writes and cache behavior. If incompatible, stop writes and workers, preserve the current state, reconcile newer edits and use a separately authorized coordinated database and media recovery. Never restore an old database over newer edits as a routine code rollback.
