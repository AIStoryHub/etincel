import { test } from "node:test"
import assert from "node:assert/strict"
import { auditText, type Register } from "./score.js"

const scoredTerms = (text: string, register?: Register) =>
  auditText(text, register ? { register } : {}).findings.filter((f) => f.scored).map((f) => f.term)

// Written for this test in the 2025-26 model house style: dense "rather
// than" pivots, interpretive hedges, a self-answered question, a fragment
// run, an announced plainness aside.
const MEMO_2026 = `The migration plan should be seen as a sequencing decision rather than a technical one. Moving the billing service first does not by itself reduce risk; it moves the risk to the week we have the fewest people on call.

It is worth stating plainly: the load-bearing assumption here is that the old queue drains in under a day. If it does not, everything downstream slips.

And honestly? That is fine. We would rather slip a week than run two queues in parallel for a month. Fewer handoffs. Fewer pages. Cleaner rollback.

So the recommendation is narrow. Move billing second, after search, rather than first. Treat the extra week as the price of a quiet on-call rotation, and revisit the order only if the drain test fails.`

test("a 2026-style memo no longer scores green", () => {
  const r = auditText(MEMO_2026, { register: "memo" })
  assert.ok(r.score >= 55, `expected red-or-orange score, got ${r.score}`)
  const terms = r.findings.filter((f) => f.scored).map((f) => f.term)
  assert.ok(terms.includes("Y rather than X (dense)"))
  assert.ok(terms.some((t) => t.startsWith("Interpretive hedge")))
  assert.ok(terms.some((t) => t.startsWith("Self-question beat")))
})

test("rather-than only scores when repeated and dense", () => {
  const filler = " The team met on Tuesday and agreed on the order of work for the quarter.".repeat(20)
  const once = "We chose Postgres rather than MySQL." + filler
  assert.ok(!scoredTerms(once).includes("Y rather than X (dense)"))
  const twiceSparse = "We chose Postgres rather than MySQL." + filler.repeat(5) + " We wrote it in Go rather than Rust."
  assert.ok(!scoredTerms(twiceSparse).includes("Y rather than X (dense)"))
  const twiceDense = "We chose Postgres rather than MySQL, and Go rather than Rust, for the same reason."
  assert.ok(scoredTerms(twiceDense).includes("Y rather than X (dense)"))
})

test("it-was-never-about and no-no-just fire on first use", () => {
  assert.ok(scoredTerms("It was never about the docs. It was about who answers the first question.").includes(
    "It was never about X. It was Y."
  ))
  assert.ok(scoredTerms("No new tooling. No new process. Just a person who owns it.").includes("No X. No Y. Just Z."))
})

test("self-question beat needs a one-word question answered at once", () => {
  assert.ok(scoredTerms("We tried it for a month. The result? Fewer pages and calmer weeks.").some((t) => t.startsWith("Self-question")))
  assert.ok(!scoredTerms("What was the result? We still don't know.").some((t) => t.startsWith("Self-question")))
})

test("interpretive hedge ignores literal 'should read as follows'", () => {
  const legal = "Exhibit A should read as follows: one. Exhibit B should read as follows: two."
  assert.ok(!scoredTerms(legal).some((t) => t.startsWith("Interpretive hedge")))
  const hedged = "This should be seen as a pause, not a stop. The data does not by itself prove the trend."
  assert.ok(scoredTerms(hedged).some((t) => t.startsWith("Interpretive hedge")))
})

test("fragment run needs three short sentences in a row and scores at two runs", () => {
  const one = "We shipped the change on Friday after review. Faster. Cheaper. Fewer handoffs. Then we went home."
  const all = auditText(one).findings
  assert.ok(all.some((f) => f.term.startsWith("Run of three")))
  assert.ok(!all.find((f) => f.term.startsWith("Run of three"))!.scored)
  const two = one + " The next week was quieter than any before it. Fewer pages. Fewer calls. More sleep."
  assert.ok(scoredTerms(two).some((t) => t.startsWith("Run of three")))
})

test("2026 riser words are soft flags that score on repeat", () => {
  assert.ok(!scoredTerms("The tool is genuinely useful for the team.").includes("genuinely"))
  assert.ok(scoredTerms("The tool is genuinely useful. It is genuinely fast too.").includes("genuinely"))
})
