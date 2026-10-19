// Falha se houver cor literal (hex ou rgb/rgba) fora de app/globals.css.
import { readdirSync, readFileSync, statSync } from "node:fs"
import path from "node:path"

const ROOT = path.resolve(import.meta.dirname, "..")
const DIRS = ["app", "components"]
const EXTENSIONS = new Set([".ts", ".tsx", ".css"])
const ALLOWED = new Set([path.join("app", "globals.css")])
const PATTERNS = [/#[0-9a-fA-F]{3,8}\b/, /rgba?\(/]

function* walk(dir) {
  for (const entry of readdirSync(dir)) {
    const full = path.join(dir, entry)
    if (statSync(full).isDirectory()) yield* walk(full)
    else if (EXTENSIONS.has(path.extname(entry))) yield full
  }
}

const hits = []
for (const dir of DIRS) {
  for (const file of walk(path.join(ROOT, dir))) {
    const relative = path.relative(ROOT, file)
    if (ALLOWED.has(relative)) continue
    readFileSync(file, "utf8")
      .split("\n")
      .forEach((line, index) => {
        if (PATTERNS.some((pattern) => pattern.test(line))) {
          hits.push(`${relative}:${index + 1}: ${line.trim()}`)
        }
      })
  }
}

if (hits.length) {
  console.error(hits.join("\n"))
  console.error(`\n${hits.length} cor(es) literal(is) fora de app/globals.css`)
  process.exit(1)
}
console.log("Nenhuma cor literal fora de app/globals.css")
