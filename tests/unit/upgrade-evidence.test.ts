import { test } from "node:test"
import assert from "node:assert/strict"
import { mkdtemp, rm, writeFile } from "node:fs/promises"
import os from "node:os"
import path from "node:path"
import sharp from "sharp"
import { digest } from "../../scripts/upgrades/4.0.0/common.mjs"
import { compare, screens, snapshot } from "../../scripts/upgrades/evidence.mjs"

test("Mongo evidence catches same-count edits, indexes, missing collections and wrong identities", async t => {
  const dir = await mkdtemp(path.join(os.tmpdir(), "upgrade-db-"))
  t.after(() => rm(dir, { recursive: true, force: true }))
  const left = path.join(dir, "before.json"),
    right = path.join(dir, "after.json")
  const pages = {
    name: "pages",
    count: 2,
    sha256: digest("one"),
    options: digest("{}"),
    indexes: [digest("index")],
  }
  const report = {
    kind: "mongo-v1",
    identity: digest("site"),
    collections: [pages, { ...pages, name: "media" }],
  }
  await writeFile(left, JSON.stringify(report))
  await writeFile(right, JSON.stringify(report))
  await assert.rejects(compare(left, left), /different captures/)
  assert.deepEqual(await compare(left, right), [])
  await writeFile(
    right,
    JSON.stringify({
      ...report,
      collections: [{ ...pages, sha256: digest("two"), indexes: [] }],
    })
  )
  assert.deepEqual(await compare(left, right), [
    { name: "pages", change: "indexes" },
    { name: "pages", change: "sha256" },
    { name: "media", change: "removed" },
  ])
  await writeFile(right, JSON.stringify({ ...report, identity: digest("another") }))
  await assert.rejects(compare(left, right), /identities/)
  await writeFile(right, JSON.stringify({ ...report, collections: [{}] }))
  await assert.rejects(compare(left, right), /Invalid collection/)
  await assert.rejects(snapshot("", "fixture", "id"), /explicit target/)
  await assert.rejects(
    snapshot("mongodb://127.0.0.1/other", "fixture", "id"),
    /Wrong database/
  )
})

test("Screenshot comparison detects one changed pixel, resizing and modified files", async t => {
  const make = async (width: number, red: number) => {
    const dir = await mkdtemp(path.join(os.tmpdir(), "upgrade-image-"))
    t.after(() => rm(dir, { recursive: true, force: true }))
    const png = await sharp({
      create: { width, height: 1, channels: 3, background: { r: red, g: 0, b: 0 } },
    })
      .png()
      .toBuffer()
    await writeFile(path.join(dir, "0.png"), png)
    const report = path.join(dir, "report.json")
    const shot = {
      route: "/",
      ready: "main",
      width: 390,
      height: 844,
      sha256: digest(png),
    }
    await writeFile(
      report,
      JSON.stringify({ kind: "screens-v1", browser: "fixture", shots: [shot] })
    )
    return report
  }
  const left = await make(1, 0)
  assert.deepEqual(await compare(left, await make(1, 0)), [])
  assert.deepEqual(await compare(left, await make(1, 1)), [
    { screenshot: 0, changedPixels: 1 },
  ])
  assert.deepEqual(await compare(left, await make(2, 0)), [
    { screenshot: 0, change: "dimensions" },
  ])
  await writeFile(path.join(path.dirname(left), "0.png"), "changed")
  await assert.rejects(compare(left, await make(1, 0)), /checksum/)
})

test("Screens require explicit loopback origins, local routes and readiness", async () => {
  await assert.rejects(screens("https://example.com", [], "."), /loopback/)
  for (const route of ["//example.com", "/?token=private", "https://example.com"])
    await assert.rejects(
      screens("http://127.0.0.1:3000", [{ path: route, ready: "main" }], "."),
      /local paths/
    )
})
