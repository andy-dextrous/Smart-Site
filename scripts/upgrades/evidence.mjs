// Run from a verified release. No site imports, automatic .env loading or migrations.
import { createHash } from "node:crypto"
import { mkdir, readFile, realpath, writeFile } from "node:fs/promises"
import path from "node:path"
import { pathToFileURL } from "node:url"
import { BSON, MongoClient } from "mongodb"
import sharp from "sharp"
import { digest, json } from "./4.0.0/common.mjs"

class EvidenceError extends Error {}

const privateFile = { mode: 0o600, flag: "wx" }

async function schema(db) {
  const entries = await db
    .listCollections({}, { promoteValues: false, promoteLongs: false, bsonRegExp: true })
    .toArray()
  const tables = []
  for (const { name, options, type } of entries) {
    if (name.startsWith("system.")) continue
    if (type !== "collection" || options?.encryptedFields)
      throw new EvidenceError("Unsupported collection")
    const indexes = await db.collection(name).listIndexes({ raw: true }).toArray()
    tables.push({
      name,
      options: digest(BSON.serialize(options ?? {})),
      indexes: indexes.map(digest).sort(),
    })
  }
  if (!tables.length) throw new EvidenceError("Empty database")
  return tables.sort((a, b) => a.name.localeCompare(b.name))
}

export async function snapshot(url, database, siteId) {
  if (
    !url ||
    !database ||
    !siteId ||
    !/^mongodb(?:\+srv)?:\/\/[^/]+\/[^/?]+(?:\?|$)/.test(url)
  )
    throw new EvidenceError("Missing explicit target")
  const client = new MongoClient(url, { serverSelectionTimeoutMS: 10000 })
  try {
    const db = client.db()
    if (db.databaseName !== database) throw new EvidenceError("Wrong database")
    await client.connect()
    const tables = await schema(db)
    const session = client.startSession({ snapshot: true })
    try {
      const hasIdentity = tables.some(item => item.name === "smartsite-identities")
      if (hasIdentity) {
        const ids = await db
          .collection("smartsite-identities")
          .find({}, { session })
          .limit(2)
          .toArray()
        if (
          ids.length !== 1 ||
          ids[0].siteId !== siteId ||
          siteId === "legacy-no-identity"
        )
          throw new EvidenceError("Wrong identity")
      } else if (siteId !== "legacy-no-identity")
        throw new EvidenceError("Missing identity")

      const collections = []
      for (const table of tables) {
        const hash = createHash("sha256")
        let count = 0
        for await (const raw of db
          .collection(table.name)
          .find({}, { session, raw: true })
          .sort({ _id: 1 })) {
          hash.update(raw)
          count++
        }
        collections.push({ ...table, count, sha256: hash.digest("hex") })
      }
      if (JSON.stringify(await schema(db)) !== JSON.stringify(tables))
        throw new EvidenceError("Schema changed during capture")
      return { kind: "mongo-v1", identity: digest(siteId), collections }
    } finally {
      await session.endSession()
    }
  } finally {
    await client.close()
  }
}

export async function screens(origin, cases, directory) {
  const base = new URL(origin)
  if (
    origin !== base.origin ||
    base.protocol !== "http:" ||
    base.hostname !== "127.0.0.1"
  )
    throw new EvidenceError("Use a loopback HTTP origin")
  if (!Array.isArray(cases) || !cases.length) throw new EvidenceError("Empty route list")
  for (const item of cases) {
    const url = new URL(item.path, base)
    if (
      !/^\/(?!\/)/.test(item.path) ||
      url.origin !== origin ||
      url.username ||
      url.password ||
      !item.ready?.trim() ||
      url.search ||
      url.hash
    )
      throw new EvidenceError("Use local paths and visible readiness selectors")
  }
  await mkdir(directory, { mode: 0o700 })
  const { chromium } = await import("@playwright/test")
  const browser = await chromium.launch()
  const shots = []
  try {
    for (const { path: route, ready } of cases) {
      for (const [width, height] of [
        [1440, 900],
        [390, 844],
      ]) {
        const page = await browser.newPage({
          viewport: { width, height },
          reducedMotion: "reduce",
          serviceWorkers: "block",
          locale: "en-US",
          timezoneId: "UTC",
          colorScheme: "light",
        })
        await page.route("**/*", request => {
          const req = request.request()
          return new URL(req.url()).origin === origin &&
            ["GET", "HEAD"].includes(req.method())
            ? request.continue()
            : request.abort()
        })
        const url = new URL(route, base).href
        const response = await page.goto(url, { waitUntil: "load" })
        if (response?.status() !== 200 || response.url() !== url)
          throw new EvidenceError("Unexpected response")
        await page.locator(ready).waitFor({ state: "visible" })
        await page.evaluate(async () => {
          await document.fonts.ready
          await Promise.all(
            Array.from(document.images, img => {
              img.loading = "eager"
              return img.decode()
            })
          )
        })
        const png = await page.screenshot({
          fullPage: true,
          animations: "disabled",
          caret: "hide",
        })
        if (page.url() !== url) throw new EvidenceError("Unexpected navigation")
        await writeFile(path.join(directory, shots.length + ".png"), png, privateFile)
        shots.push({ route, ready, width, height, sha256: digest(png) })
        await page.context().close()
      }
    }
    return { kind: "screens-v1", browser: browser.version(), shots }
  } finally {
    await browser.close()
  }
}

async function pixels(file, index, expected) {
  const png = await readFile(path.join(path.dirname(file), index + ".png"))
  if (digest(png) !== expected) throw new EvidenceError("Screenshot checksum mismatch")
  return sharp(png).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
}

export async function compare(left, right) {
  const [first, second] = await Promise.all([realpath(left), realpath(right)])
  if (first === second) throw new EvidenceError("Choose two different captures")
  const [a, b] = await Promise.all([json(first), json(second)])
  if (a.kind !== b.kind) throw new EvidenceError("Different evidence types")
  const changes = []
  if (a.kind === "mongo-v1") {
    if (!a.identity || a.identity !== b.identity)
      throw new EvidenceError("Different site identities")
    const index = report => {
      const validHash = value => typeof value === "string" && /^[a-f0-9]{64}$/.test(value)
      if (!validHash(report.identity)) throw new EvidenceError("Invalid identity")
      for (const row of report.collections) {
        if (
          !row.name ||
          !Number.isSafeInteger(row.count) ||
          row.count < 0 ||
          !validHash(row.sha256) ||
          !validHash(row.options) ||
          !Array.isArray(row.indexes) ||
          !row.indexes.every(validHash)
        )
          throw new EvidenceError("Invalid collection")
      }
      const map = new Map(report.collections.map(row => [row.name, row]))
      if (!map.size || map.size !== report.collections.length)
        throw new EvidenceError("Invalid inventory")
      return map
    }
    const before = index(a),
      after = index(b)
    for (const name of new Set([...before.keys(), ...after.keys()])) {
      const old = before.get(name),
        current = after.get(name)
      if (!old || !current) changes.push({ name, change: old ? "removed" : "added" })
      else
        for (const key of ["options", "indexes", "count", "sha256"]) {
          if (JSON.stringify(old[key]) !== JSON.stringify(current[key]))
            changes.push({ name, change: key })
        }
    }
  } else if (a.kind === "screens-v1") {
    if (
      !Array.isArray(a.shots) ||
      !Array.isArray(b.shots) ||
      !a.shots.length ||
      a.shots.length !== b.shots.length ||
      !a.browser ||
      a.browser !== b.browser
    )
      throw new EvidenceError("Different capture sets")
    for (const [i, shot] of a.shots.entries()) {
      const next = b.shots[i]
      if (
        !shot.route ||
        !shot.ready ||
        !Number.isInteger(shot.width) ||
        !Number.isInteger(shot.height)
      )
        throw new EvidenceError("Incomplete screenshot case")
      for (const key of ["route", "ready", "width", "height"])
        if (shot[key] !== next[key]) throw new EvidenceError("Different screenshot cases")
      const [old, current] = await Promise.all([
        pixels(first, i, shot.sha256),
        pixels(second, i, next.sha256),
      ])
      const { width, height } = old.info
      if (width !== current.info.width || height !== current.info.height) {
        changes.push({ screenshot: i, change: "dimensions" })
        continue
      }
      let changedPixels = 0
      for (let j = 0; j < old.data.length; j += 4)
        if (old.data.readUInt32LE(j) !== current.data.readUInt32LE(j)) changedPixels++
      if (changedPixels) changes.push({ screenshot: i, changedPixels })
    }
  } else throw new EvidenceError("Unknown evidence type")
  return changes
}

async function main([command, ...args]) {
  if (command === "compare" && args.length === 2) {
    const changes = await compare(...args)
    console.log(JSON.stringify({ match: changes.length === 0, changes }, null, 2))
    if (changes.length) process.exitCode = 1
    return
  }
  if (args.length !== 3 || !["mongo", "screens"].includes(command))
    throw new EvidenceError("Invalid arguments")
  const [first, second, directory] = args
  if (!path.isAbsolute(directory))
    throw new EvidenceError("Absolute output path required")
  if (command === "mongo") await mkdir(directory, { mode: 0o700 })
  const report =
    command === "mongo"
      ? await snapshot(process.env.UPGRADE_MONGO_URL, first, second)
      : await screens(first, await json(second), directory)
  await writeFile(
    path.join(directory, "report.json"),
    JSON.stringify(report, null, 2) + "\n",
    privateFile
  )
  console.log(
    JSON.stringify({
      captured: report.kind,
      entries: (report.collections ?? report.shots).length,
    })
  )
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main(process.argv.slice(2)).catch(error => {
    // Driver and browser errors can contain connection strings, selectors or private URLs.
    if (error instanceof EvidenceError) console.error(error.message)
    if (error.code === "EEXIST") console.error("Use a new output directory")
    console.error(
      "Capture or comparison failed. Check arguments, target identity, prerequisites and evidence files in docs/upgrades/evidence.md."
    )
    process.exitCode = 2
  })
}
