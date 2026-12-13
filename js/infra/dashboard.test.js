import assert from "node:assert/strict"
import { PassThrough } from "node:stream"
import { test } from "node:test"
import { stripVTControlCharacters } from "node:util"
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
