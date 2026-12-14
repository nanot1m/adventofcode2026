import assert from "node:assert/strict"
import { PassThrough } from "node:stream"
import { test } from "node:test"
import { stripVTControlCharacters } from "node:util"
import { fileURLToPath } from "node:url"
import { mkdtempSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { showDashboard, solutionDays } from "./dashboard.js"

test("split mouse and arrow events navigate without closing the dashboard", (t) => {
	const input = new PassThrough()
	input.setRawMode = (enabled) => { input.raw = enabled }
	const screen = new PassThrough()
	screen.columns = 80
	screen.rows = 24
	let frame = ""
	screen.on("data", data => { frame = stripVTControlCharacters(data.toString()) })
	const days = solutionDays()
	showDashboard(undefined, true, screen, input)
	t.after(() => input.write("q"))
	input.write("\x1b[<65;")
	input.write("12;10M")
	assert(frame.includes("▶  Day " + days[1]))
	input.write("\x1b")
	input.write("[A")
	assert(frame.includes("▶  Day " + days[0]))
	input.write("q")
	assert.equal(input.raw, false)
	assert.equal(screen.listenerCount("resize"), 0)
})

test("the Task tab shows the selected day's description and scrolls independently", { timeout: 5000 }, async (t) => {
	const input = new PassThrough()
	input.setRawMode = () => {}
	const screen = new PassThrough()
	screen.columns = 80
	screen.rows = 24
	const { promise, resolve } = Promise.withResolvers()
	let frame = ""
	screen.on("data", data => {
		frame = stripVTControlCharacters(data.toString())
		if (frame.includes("Day 1 task heading")) resolve()
	})
	const fetch = t.mock.method(globalThis, "fetch", async () => new Response(
		'<article class="day-desc"><h2>Day 1 task heading</h2><pre>' +
		Array.from({ length: 20 }, (_, i) => `Example row ${i + 1}`).join("\n") +
		'</pre></article><article class="day-desc"><h2>Part Two</h2></article><p>Outside task</p>',
	))

	const entry = process.argv[1]
	try {
		process.argv[1] = fileURLToPath(new URL("./dashboard.js", import.meta.url))
		showDashboard(1, true, screen, input)
	} finally {
		process.argv[1] = entry
	}
	t.after(() => input.write("q"))

	input.write("\t")
	await promise
	assert.equal(fetch.mock.calls[0].arguments[0], "https://adventofcode.com/2026/day/1")
	assert(!frame.includes("Outside task"))
	const lines = frame.split("\r\n")
	assert(lines.findIndex(line => line.includes("█")) < lines.findIndex(line => line.includes("░")))
	const bottom = lines.findLastIndex(line => line.includes("░"))
	const track = lines[bottom].indexOf("░")
	input.write(`\x1b[<0;${track + 1};${bottom + 1}M`)
	assert(frame.includes("Part Two"))
	assert(frame.split("\r\n")[bottom].includes("█"))
	input.write("f")
	assert(frame.includes("Day 1 task heading"))
	input.write("\x1b[6~")
	assert(frame.includes("Part Two"))
	input.write("t")
	assert(!frame.includes("Part Two"))
	input.write("t")
	assert(frame.includes("Part Two"))
	assert.equal(fetch.mock.callCount(), 1)
})

test("Submit follows the available part on Advent of Code", { timeout: 5000 }, async (t) => {
	const dir = mkdtempSync(join(tmpdir(), "aoc-dashboard-"))
	const runner = join(dir, "runner.mjs")
	writeFileSync(runner, `console.log('[solve:result]["Part 1  ·  1 ms","42"]')
console.log('[solve:result]["Part 2  ·  1 ms","84"]')
console.log("[solve:done]")
`)
	const session = process.env.SESSION
	process.env.SESSION = "test-session"
	const input = new PassThrough()
	input.setRawMode = () => {}
	const screen = new PassThrough()
	screen.columns = 80
	screen.rows = 24
	const ready = Promise.withResolvers()
	const done = Promise.withResolvers()
	screen.on("data", data => {
		const frame = stripVTControlCharacters(data.toString())
		if (frame.includes("[1] Copy") && frame.includes("[2] Copy") && /Part 1[^\r\n]* Submit /.test(frame)) ready.resolve(frame)
		if (frame.includes("Answer accepted") && /Part 2[^\r\n]* Submit /.test(frame)) done.resolve(frame)
	})
	let part = 1
	const fetch = t.mock.method(globalThis, "fetch", async (url, request) => {
		if (request.method === "POST") {
			part = 2
			return new Response("<main><article><p>Answer accepted</p></article></main>")
		}
		return new Response('<article class="day-desc"><p>Task</p></article>' +
			`<form action="1/answer"><input name="level" value="${part}"></form>`)
	})
	t.after(() => {
		input.write("q")
		if (session === undefined) delete process.env.SESSION
		else process.env.SESSION = session
		rmSync(dir, { recursive: true, force: true })
	})

	const entry = process.argv[1]
	try {
		process.argv[1] = runner
		showDashboard(1, true, screen, input)
	} finally {
		process.argv[1] = entry
	}
	const before = await ready.promise
	assert(!/Part 2[^\r\n]* Submit /.test(before))
	const lines = before.split("\r\n")
	const y = lines.findIndex(line => line.includes(" Submit "))
	const x = lines[y].indexOf("Submit")
	input.write(`\x1b[<0;${x + 1};${y + 1}M`)
	const after = await done.promise
	assert(!/Part 1[^\r\n]* Submit /.test(after))
	const submissions = fetch.mock.calls.filter(call => call.arguments[1].method === "POST")
	assert.equal(submissions.length, 1)
	const [url, request] = submissions[0].arguments
	assert.equal(url, "https://adventofcode.com/2026/day/1/answer")
	assert.equal(request.method, "POST")
	assert.equal(request.headers.cookie, "session=test-session")
	assert.equal(request.body.toString(), "level=1&answer=42")
})
