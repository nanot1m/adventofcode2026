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
	const copied = []
	let frame = ""
	let output = ""
	screen.on("data", data => {
		output += data.toString()
		frame = stripVTControlCharacters(data.toString())
		if (frame.includes("Day 1 task heading")) resolve()
	})
	const fetch = t.mock.method(globalThis, "fetch", async () => new Response(
		'<article class="day-desc"><h2>Day 1 task heading</h2><p><code>a &lt; b</code></p><pre>' +
		Array.from({ length: 20 }, (_, i) => `Example row ${i + 1}`).join("\n") +
		'</pre></article><article class="day-desc"><h2>Part Two</h2></article><p>Outside task</p>',
	))

	const entry = process.argv[1]
	try {
		process.argv[1] = fileURLToPath(new URL("./dashboard.js", import.meta.url))
		showDashboard(1, true, screen, input, async text => {
			copied.push(text)
			return true
		})
	} finally {
		process.argv[1] = entry
	}
	t.after(() => input.write("q"))

	input.write("\t")
	await promise
	assert.equal(fetch.mock.calls[0].arguments[0], "https://adventofcode.com/2026/day/1")
	assert(!frame.includes("Outside task"))
	const lines = frame.split("\r\n")
	const buttons = lines.flatMap((line, index) => line.includes(" Copy ") ? [[line.indexOf("Copy"), index]] : [])
	assert.equal(buttons.length, 2)
	for (const [x, y] of buttons) input.write(`\x1b[<0;${x + 1};${y + 1}M`)
	await new Promise(resolve => setImmediate(resolve))
	assert.deepEqual(copied, ["a < b", Array.from({ length: 20 }, (_, i) => `Example row ${i + 1}`).join("\n")])
	assert(lines.findIndex(line => line.includes("█")) < lines.findIndex(line => line.includes("░")))
	const bottom = lines.findLastIndex(line => line.includes("░"))
	const track = lines[bottom].indexOf("░")
	input.write(`\x1b[<0;${track + 1};${bottom + 1}M`)
	assert(frame.includes("Part Two"))
	assert(frame.split("\r\n")[bottom].includes("█"))
	input.write("f")
	assert(frame.includes("Day 1 task heading"))
	input.write("s")
	assert(output.includes("\x1b[?1006l\x1b[?1000l"))
	assert(frame.startsWith("Day 1 task heading"))
	assert(frame.trimEnd().endsWith("Part Two"))
	assert(!/[│█░]/.test(frame))
	assert(!frame.includes("Copy"))
	const frozen = output
	input.write("\x1b[6~")
	await new Promise(resolve => setTimeout(resolve, 130))
	assert.equal(output, frozen)
	input.write("s")
	assert(output.slice(frozen.length).startsWith("\x1b[?1049h"))
	input.write("\x1b[6~")
	assert(frame.includes("Part Two"))
	input.write("t")
	assert(!frame.includes("Part Two"))
	input.write("t")
	assert(frame.includes("Part Two"))
	assert.equal(fetch.mock.callCount(), 1)
})

test("the Results tab copies answers without fetching the task page", { timeout: 5000 }, async (t) => {
	const dir = mkdtempSync(join(tmpdir(), "aoc-dashboard-"))
	const runner = join(dir, "runner.mjs")
	writeFileSync(runner, `console.log('[solve:result]["Part 1  ·  1 ms","42"]')
console.log('[solve:result]["Part 2  ·  1 ms","84"]')
console.log("[solve:done]")
`)
	const input = new PassThrough()
	input.setRawMode = () => {}
	const screen = new PassThrough()
	screen.columns = 80
	screen.rows = 24
	const ready = Promise.withResolvers()
	const copied = Promise.withResolvers()
	screen.on("data", data => {
		const frame = stripVTControlCharacters(data.toString())
		if (frame.includes("[1] Copy") && frame.includes("[2] Copy")) ready.resolve(frame)
	})
	const fetch = t.mock.method(globalThis, "fetch", async () => {
		throw new Error("Unexpected request")
	})
	t.after(() => {
		input.write("q")
		rmSync(dir, { recursive: true, force: true })
	})

	const entry = process.argv[1]
	try {
		process.argv[1] = runner
		showDashboard(1, true, screen, input, async text => {
			copied.resolve(text)
			return true
		})
	} finally {
		process.argv[1] = entry
	}
	const frame = await ready.promise
	assert(!frame.includes("Submit"))
	input.write("2")
	assert.equal(await copied.promise, "84")
	assert.equal(fetch.mock.callCount(), 0)
})
