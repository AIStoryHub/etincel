import { test } from "node:test"
import assert from "node:assert/strict"
import { normalizeTypography } from "./typography.js"
import { auditText } from "./score.js"

test("normalizeTypography folds curly quotes to ASCII and keeps the length", () => {
  const input = "It’s “fine”, isn‘t itʼ"
  const out = normalizeTypography(input)
  assert.equal(out, "It's \"fine\", isn't it'")
  assert.equal(out.length, input.length)
})

test("curly and straight apostrophes produce the same findings", () => {
  const body =
    "The roadmap is fine. It's not just a plan, it's a promise to the team. " +
    "That's where the budget comes in, and we will spend it carefully over the year."
  const straight = auditText(body)
  const curly = auditText(body.replace(/'/g, "’"))
  const terms = (r: ReturnType<typeof auditText>) => r.findings.map((f) => f.term).sort()
  assert.ok(terms(straight).includes("It's not just X, it's Y"))
  assert.deepEqual(terms(curly), terms(straight))
  assert.equal(curly.score, straight.score)
})

test("match offsets still index into the original curly text", () => {
  const text = "We shipped it. It’s not just a fix, it’s a rewrite of the whole path."
  const f = auditText(text).findings.find((x) => x.term === "It's not just X, it's Y")
  assert.ok(f?.matches?.length)
  const m = f!.matches![0]
  assert.ok(text.slice(m.start, m.end).startsWith("It’s not just"))
})

test("a custom banned word typed with a curly apostrophe still matches", () => {
  const r = auditText("Honestly, let’s circle back on this next week with the team.", {
    extraBannedWords: ["let’s circle back"],
  })
  assert.ok(r.findings.some((f) => f.category === "custom"))
})
