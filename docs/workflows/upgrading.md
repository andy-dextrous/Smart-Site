# Upgrade an existing SmartSite

Start in the **target release**. Use the existing site as the reference for behavior. A new starter can have different defaults. Do not run first launch, bootstrap, seed, content transfer or identity adoption on a populated site.

## Choose the path to 4.0.3

Verify the original export against Git history and release artifacts. A site's current package version alone cannot prove its origin. First identify the site root, workspace owner, package manager, hosting and data adapter. Read down the table and use the first matching row.

| Evidence | Next step |
| --- | --- |
| Unknown origin or conflicting evidence | [Recover the baseline](../upgrades/custom-sites.md#1-identify-three-sources). Report what is missing. Stop before applying changes. |
| Older than 3.x, embedded in a workspace, mixed releases or different identity/storage assumptions | [Custom site procedure](../upgrades/custom-sites.md). Older sites need a verified 3.x transition. No automated 2.x upgrade. |
| Verified 3.0.0 or 3.0.1 standalone, including local edits | [Versioned upgrade kit](../upgrades/4.0.0/README.md). Rehearse from restore. Automatic data migration requires MongoDB replica sets and the kit's exact prerequisites. PostgreSQL needs a separately reviewed migration. |
| 4.0.1 or verified private 4.0.0 source | [Apply the 4.0.2 layout](#apply-the-402-layout), then include the patch below. No database conversion. |
| 4.0.2 | [Apply the patch](#apply-the-403-patch). No file moves or data migration. |
| 4.0.3 | Confirm local changes and evidence. No version upgrade required. |
| Other or newer version | Stop. Obtain the matching release procedure. Avoid downgrades. |

For substantial changes, copy the [plan template](../upgrades/plan-template.md) into the site's own plan area. Use the [worked example](../upgrades/example.md) and [evidence tools](../upgrades/evidence.md) alongside the applicable procedure. Read the [native MCP transition notes](../releases/native-mcp-transition.md) if the retired chat runtime remains.

## Apply the 4.0.3 patch

Compare the verified 4.0.2 and 4.0.3 exports with the local site. Merge the agent routers, docs, skills, evidence helper and tests, package version, release metadata and version-bound upgrade scripts and fixtures together. Keep the existing 4.0.0 migration marker and 4.0.2 move map. Preserve local scripts, instructions, private state and dependencies. No app source, schema, lockfile, data or hosting changes are required. A site can also just consult the published guide.

In a clean standalone copy with dependencies installed, run `pnpm test:unit` and `node tests/upgrades/request-contract.mjs`. Review the resulting diff. Revert only the patch if needed. Never run the 3.x migration kit on 4.x or resume an in-flight upgrade with a different kit.

## Apply the 4.0.2 layout

This release moves source files without changing the content schema, collection slugs, fields, URLs, settings, credentials or dependencies. Use the exact [source move map](../upgrades/4.0.2/file-map.json). The same layout mapping applies to a privately retained 4.0.0 source tree; 4.0.0 was not published as a public starter release.

1. Save the existing source and lockfile in Git. Download the official old and new release archives, verify their published checksums and manifests, and compare them with the customized site. Rehearse in a disposable standalone copy with an isolated database before updating the original site.
2. Move customized files to the map’s destinations. Merge the old baseline, customized file and new release at each destination; preserve client additions and resolve collisions explicitly. The map is an inventory, not a command to overwrite a customized directory. Remove the two listed placeholder text files only if they still contain the original placeholder text. The unused `staging-sync.config.json` is also retired; preserve any site-specific external automation that still reads a customized copy before removing it.
3. Update imports, stylesheet paths, scripts and Payload component-path strings, including strings with `#ExportName`. Shared React hooks stay in `src/hooks`; Payload lifecycle hooks move into `src/payload/hooks`. Use `lib/routing/fields` for settings-field factories and `lib/routing` for the URI engine. Keep `payload.config.ts` at its existing location.
4. Merge the new docs, skills, tests and release metadata too. Release metadata now lives in `config/smartsite-release.json`; the optional deployment example lives in `docker/smartsite-deployment.example.json`. The site-specific `smartsite-deployment.json` stays at its existing path. Retain custom dependencies/scripts and the existing environment/runtime state. Install the frozen lockfile, generate types and the import map in the intended isolated environment, and run type-check, lint, units, build and browser acceptance. Verify schema equivalence and existing CMS content, uploads, draft/publish, MCP, URI routing, cache invalidation and the admin bar.
5. Deploy the reviewed source through the site's existing process. No data migration, legacy-job conversion, bootstrap, seeding, account/key rotation or identity change is needed. Do not run the 3.x migration kit for a 4.x layout update; its supported source versions remain 3.0.0 and 3.0.1. If acceptance fails, restore the previous source/lockfile; do not restore or reset the database for a folder move.

Keep a short record of the exact old/new revisions, customized resolutions and standalone checks. Existing sites can retain their old layout until their owner chooses this source update.
