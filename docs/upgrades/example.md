# Worked example — a training website in a workspace

This anonymized [custom site](custom-sites.md) example illustrates one set of decisions. Use the [blank plan](plan-template.md) for a new site.

## Assessment

A website shared an npm workspace with other applications. Its package and embedded starter pointed to different 2.x patches. The team traced the original files through Git and compared the site with verified release sources. A separate 3.0.1 compatibility checkpoint stayed offline. The team ported the site to the 4.0.2 layout in the existing workspace. It never passed the older site to the automatic 3.x migrator.

## Selected decisions

| Discovery | Change | Proof |
| --- | --- | --- |
| The workspace owned build scripts, runtime and dependency versions | Kept npm and the root lockfile. Moved native CMS modules without replacing the host application. | Built from the real workspace and compared every registered section with the editor and renderer. |
| A general preview rule intercepted training URLs | Preserved the training route and its query parameters. Used the exit endpoint for protected preview cookies. | Checked both CMS and training previews, exit, redirects and anonymous access. |
| Future publishing was enabled for selected content | Preserved those targets. Checked pending jobs and repaired cache delivery. | Scheduled and withdrew disposable content on a copy. Checked the very first public response after each change. |
| Hosted previews shared storage and data | Kept shared checks read-only. Used isolated copies for edits and recovery. | Compared original records and indexes. Verified private download restrictions and media reads. Live uploads remained untested. |

## Acceptance and rollback

The old build could read a copy containing new edits. The reviewed release involved no data conversion or pending jobs. The owner chose continuous availability for that release. This decision does not carry over to upgrades that require stopped writers.

All original records matched. Two screenshot differences required human review. A mobile overlap was also visible in the baseline, so the team recorded it separately. Missing outbound email configuration limited delivery testing. The final report separated what passed, what already existed and what remained untested.
