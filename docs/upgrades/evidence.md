# Compare two upgrade rehearsals

Use these optional checks from the same verified release copy for both captures. Install its dependencies with `pnpm install --frozen-lockfile`. Keep the running sites and this tool separate. Run only on authorized targets. The commands create a new private directory per capture and refuse reuse. Keep artifacts outside both source trees. Screenshots can contain sensitive data.

    umask 077
    EVIDENCE=$(mktemp -d)
    TOOL=scripts/upgrades/evidence.mjs

## MongoDB

Use an isolated replica set supporting snapshot reads with a read-only account that can list all collections and indexes. Set `UPGRADE_MONGO_URL` securely in the process environment for each capture. Include the database in the URL. Check the actual host, provider project, database and site identity separately. No project environment file is loaded. Replace the sample database names and site ID below. Run the first command before the upgrade, then select the corresponding candidate copy for the second.

    node "$TOOL" mongo rehearsal_before expected-site-id "$EVIDENCE/db-old"
    node "$TOOL" mongo rehearsal_after expected-site-id "$EVIDENCE/db-new"
    unset UPGRADE_MONGO_URL
    node "$TOOL" compare "$EVIDENCE/db-old/report.json" "$EVIDENCE/db-new/report.json"

The database name must match the connection. The stored site ID must match the expected one. Only for a verified old database without a `smartsite-identities` collection, use `legacy-no-identity` in the ID position. This weakens identity evidence. Check the legacy site independently. The tool refuses to use that mode when the collection exists. For deliberately different site identities, review separately.

Each report records collection names, counts, hashes of raw BSON records in ID order, index hashes and collection options. Data reads share one snapshot. Metadata is checked before and after. Avoid schema changes during capture. System collections are excluded. Views and encrypted collections require a separate procedure. A full scan can be expensive. Use a private restore first. This cannot restore records or verify external objects. Keep real backups and compare stored media independently.

Any difference needs review, including field order, sessions, timestamps and expected job changes. For data conversions use the [kit's preservation and recovery checks](4.0.0/UPGRADE.md) as well. Never suppress unexpected changes to get a clean report.

## Desktop and mobile

Use isolated production builds with equivalent fixture content. Confirm server-side integrations and outgoing effects are disabled. Use only safe, anonymous routes. Select a unique visible element that proves the expected page loaded. Replace the example with the site's actual paths and selectors.

    pnpm exec playwright install chromium
    cat > "$EVIDENCE/routes.json" <<'JSON'
    [
      { "path": "/admin/login", "ready": "input[type=password]" },
      { "path": "/about", "ready": "main h1" }
    ]
    JSON
    node "$TOOL" screens http://127.0.0.1:3100 "$EVIDENCE/routes.json" "$EVIDENCE/old"
    node "$TOOL" screens http://127.0.0.1:3200 "$EVIDENCE/routes.json" "$EVIDENCE/new"
    node "$TOOL" compare "$EVIDENCE/old/report.json" "$EVIDENCE/new/report.json"

Each path gets a fresh Chromium context for 1440 × 900 and 390 × 844. The helper waits for a successful final URL, visible selector, fonts and image decoding. It captures full pages in light mode with reduced motion. Numbered PNGs start at zero, desktop first. The report binds their checksums, viewport, route, selector and browser version. Use the same machine, fonts and case order. Inspect both captures in every pair even when they match.

The helper accepts only a loopback HTTP origin without trailing slash and local paths without queries or fragments. Browser routing filters requests to same-origin GET and HEAD. This is **not network isolation**. Shared backends, redirects and server-side effects still need isolation. External assets may be blocked or missing. Check those separately in the real application. Use dedicated browser tests for redirects, authenticated states, menus, touch, dark mode, preview links and forms. A narrow viewport alone does not simulate a phone.

## Interpret the result

- Exit 0 means capture completed or the compared evidence matched exactly.
- Exit 1 lists changed collections or screenshot numbers and pixel counts or changed dimensions. Open the corresponding files, explain each difference and repeat after fixes.
- Exit 2 means no valid comparison or capture. Check command arguments, fresh absolute output directories, permissions, identity, browser installation, route readiness, assets and report integrity. Partial captures must be discarded from acceptance. Use new output paths to retry.

Never record a failed or unavailable check as a pass. Attach a redacted summary to the [plan](plan-template.md). Retain private evidence only according to the site's retention policy.
