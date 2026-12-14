import { createInterface } from "node:readline"
import { stripVTControlCharacters } from "node:util"
import { spawn, spawnSync } from "node:child_process"
import { readdirSync } from "node:fs"
import { config } from "./config.js"
import { createSolution } from "./create-solution.js"
import { fetchTaskPage } from "./task-description.js"
import { submitAnswer } from "./submit-answer.js"

export function solutionDays() {
	return readdirSync(config.solutionsDir)
		.filter(name => /^[1-9]\d*\.js$/.test(name))
		.map(name => parseInt(name, 10))
		.sort((a, b) => a - b)
}

const paint = (color, text) => `\x1b[${color}m${text}\x1b[0m`
const title = (day) => `Advent of Code 2026 | Day ${day}`
const resultsTab = " Results "
const taskTab = " Task "
const submitButton = " Submit "

function wrapDescription(text, width) {
	const lines = []
	for (let line of text.split(/\r?\n/)) {
		while (line.length > width) {
			const space = line.lastIndexOf(" ", width)
			const end = space > 0 ? space : width
			lines.push(line.slice(0, end))
			line = line.slice(end).trimStart()
		}
		lines.push(line)
	}
	return lines
}

function copyText(text) {
	const command = process.platform === "win32"
		? ["powershell.exe", "-NoProfile", "-NonInteractive", "-Command",
			"[Console]::InputEncoding = [Text.Encoding]::UTF8; Set-Clipboard -Value ([Console]::In.ReadToEnd()) -ErrorAction Stop"]
		: process.platform === "darwin" ? ["/usr/bin/pbcopy"]
		: process.env.WAYLAND_DISPLAY ? ["wl-copy"] : ["xclip", "-selection", "clipboard"]
	const [program, ...args] = command
	return new Promise(resolve => {
		const proc = spawn(program, args, {
			env: process.platform === "darwin" ? { ...process.env, LC_ALL: "en_US.UTF-8" } : process.env,
			stdio: ["pipe", "ignore", "ignore"], windowsHide: true, timeout: 3000,
		})
		proc.once("error", () => resolve(false))
		proc.stdin.once("error", () => resolve(false))
		proc.once("close", code => resolve(code === 0))
		proc.stdin.end(text)
	})
}

export function showDashboard(day, watch, screen = process.stdout, keyboard = process.stdin) {
	const answers = []
	const logs = []
	let offset = 0
	let page = 1
	let showTask = false
	let taskOffset = 0
	let taskError = ""
	let taskRequest
	let availableParts = new Set()
	const descriptions = new Map()
	let creating = false
	let message = ""
	let days = [...solutionDays(), null]
	let selected = Math.max(0, days.indexOf(day))
	let first = 0
	let child
	let hit = () => {}
	let status = "Running"
	let feedback
	let submitting = false
	let clipboard = Promise.resolve()

	function selectTab(task) {
		showTask = task
		if (task && !descriptions.has(day)) loadTaskPage()
	}

	function loadTaskPage() {
		if (taskRequest) return
		const id = day
		const request = taskRequest = new AbortController()
		taskError = ""
		fetchTaskPage(id, request.signal).then(({ description, availableParts: parts }) => {
			if (taskRequest !== request) return
			descriptions.set(id, description)
			availableParts = parts
		}, error => {
			if (taskRequest === request) taskError = `Task unavailable · ${error.message}`
		}).finally(() => {
			if (taskRequest !== request) return
			taskRequest = undefined
			draw()
		})
	}

	function copyAnswer(index) {
		if (!answers[index]) return
		const text = answers[index][1]
		const action = { index, label: "Copying…", color: "1;30;106", until: Infinity }
		feedback = action
		draw()
		clipboard = clipboard.then(async () => {
			const ok = await copyText(text).catch(() => false)
			if (closed || feedback !== action) return
			action.label = ok ? "✓ Copied" : "Copy failed"
			action.color = ok ? "1;30;102" : "1;97;41"
			action.until = Date.now() + 1800
			draw()
		})
	}

	async function sendAnswer(index) {
		const answer = answers[index]?.[1].trim()
		if (!availableParts.has(index + 1) || !answer || /[\r\n]/.test(answer) || submitting) return
		const id = day
		const action = { index, label: "Submitting…", color: "1;30;106", until: Infinity }
		submitting = true
		feedback = action
		draw()
		try {
			const message = await submitAnswer(id, index + 1, answer)
			if (closed || day !== id) return
			logs.push(...message.split(/\r?\n/))
			offset = 0
			action.label = "Response in logs"
		} catch (error) {
			if (closed || day !== id) return
			logs.push(`Submit failed · ${error.message}`)
			offset = 0
			action.label = "Submit failed"
			action.color = "1;97;41"
		} finally {
			submitting = false
			if (!closed && day === id) {
				availableParts.clear()
				taskRequest?.abort()
				taskRequest = undefined
				loadTaskPage()
			}
			if (feedback === action) action.until = Date.now() + 3000
			if (!closed) draw()
		}
	}
	let tick = 0
	const flakes = Array.from({ length: 180 }, () => ({
		x: Math.random(), y: Math.random(), speed: 0.12 + Math.random() * 0.32,
	}))

	function draw(final = false) {
		const width = Math.max(1, screen.columns - 1)
		const height = Math.max(1, screen.rows - 1)
		if (width < 31 || height < 9) {
			hit = () => {}
			if (final) screen.write([title(day), ...answers.flat(), ...logs].join("\n") + "\n")
			else screen.write("\x1b[H\x1b[J" + "Resize to 32 x 10 or larger".slice(0, width))
			return
		}
		const sky = Array.from({ length: height }, () => Array(width).fill(" "))
		for (const flake of flakes.slice(0, Math.ceil(width * height / 36))) {
			const x = Math.floor(flake.x * width + 1.5 * Math.sin(tick / 15 + flake.y * 20))
			const y = Math.floor((flake.y * height + tick * flake.speed) % height)
			if (x >= 0 && x < width) sky[y][x] = flake.speed > 0.32 ? "❄" : "·"
		}

		const size = Math.min(68, width)
		const left = Math.floor((width - size) / 2)
		const room = Math.max(1, size - 6)
		const border = (a, b) => paint(32, a + "─".repeat(Math.max(0, size - 2)) + b)
		const row = (text, color) => paint(32, "│  ") + paint(color, text.slice(0, room).padEnd(room)) + paint(32, "  │")
		const split = (label, detail, color, accent) =>
			paint(32, "│  ") + paint(color, label.padEnd(room - detail.length)) + paint(accent, detail) + paint(32, "  │")
		// Anchor the compact answer card and let the log area grow downwards.
		const viewingTask = day && showTask && !final
		const margin = day && !viewingTask ? Math.max(0, Math.floor((height - 13) / 2)) : 0
		const available = height - 6 - margin - (day && !final ? 1 : 0)
		const spacious = available >= 9 || final
		const rows = []
		if (feedback && Date.now() >= feedback.until) feedback = undefined
		const parts = answers.slice()
		if (!final && status === "Running") {
			while (parts.length < 2) parts.push(null)
		}
		for (const [i, part] of parts.entries()) {
			if (spacious) rows.push(["", 37])
			const [heading, result] = part ?? ["", i === answers.length ? "Calculating…" : "Waiting"]
			const elapsed = heading.split("  ·  ")[1] ?? ""
			const label = "Part " + (i + 1)
			if (available < 6 && !final && result.length + 9 <= room && !result.includes("\n")) {
				rows.push([label + "   " + result, part ? "1;97" : 37, "", i])
				continue
			}
			const hint = watch && part && room >= 32 ? "[" + (i + 1) + "] Copy" : ""
			const canSubmit = hint && availableParts.has(i + 1) && result.trim() && !/[\r\n]/.test(result.trim())
			rows.push([label, "1;33", elapsed, i, hint, canSubmit])
			for (const line of result.split(/\r?\n/)) {
				for (let j = 0; j < Math.max(line.length, 1); j += room) {
					rows.push([line.slice(j, j + room), part ? "1;97" : 37, "", i])
				}
			}
		}
		if (spacious && parts.length) rows.push(["", 37])
		const submitButtons = new Map()
		const content = rows.map(([text, color, time = "", index, hint, canSubmit], rowIndex) => {
			const active = feedback && feedback.index === index
			const button = " " + hint + " "
			const gap = room - text.length - button.length - time.length - 2
			if (!hint || gap < 0) return split(text, time, active ? feedback.color : color, 37)
			const showSubmit = canSubmit && gap >= submitButton.length + 1
			if (showSubmit) submitButtons.set(rowIndex, text.length + 2 + button.length + 1)
			return paint(32, "│  ") + paint(color, text) + "  " + paint("1;36", button) +
				(showSubmit ? " " + paint(submitting ? 37 : "1;36", submitButton) : "") +
				" ".repeat(gap - (showSubmit ? submitButton.length + 1 : 0)) + paint(37, time) + paint(32, "  │")
		})
		const logPanel = []
		if (!viewingTask && logs.length) {
			const wrapped = []
			for (const line of logs) {
				for (let i = 0; i < Math.max(line.length, 1); i += room) {
					wrapped.push(line.slice(i, i + room))
				}
			}
			page = Math.max(1, available - content.length - 1)
			offset = Math.min(offset, Math.max(0, wrapped.length - page))
			const end = wrapped.length - offset
			const visible = final ? wrapped : wrapped.slice(Math.max(0, end - page), end)
			const hint = wrapped.length > page ? "  Wheel / arrows   F follow" : ""
			logPanel.push(row("Logs " + (offset ? "↑" + offset : "") + hint, 96))
			for (const line of visible) logPanel.push(row(line, 37))
		}
		const controls = room >= 30 ? "Esc back    Q quit" : "Esc    Q"
		const state = viewingTask ? "T switch tab" : feedback?.label ?? (status + (watch && room >= 41 ? " · Watching" : ""))
		const footer = split(state, controls, status === "Error" ? 91 : 96, 37)
		const count = Math.min(days.length, available)
		first = Math.max(0, Math.min(first, selected, days.length - count))
		if (selected >= first + count) first = selected - count + 1
		const menu = days.slice(first, first + count).map((id, i) =>
			row((first + i === selected ? "▶  " : "   ") + (id ? "Day " + id : "+ New solution"), first + i === selected ? "1;30;103" : 97))
		if (!menu.length) menu.push(row("No solutions found", 37))
		const visibleAnswers = final ? content : content.slice(Math.max(0, content.length - available + logPanel.length))
		const body = day ? [...visibleAnswers, ...logPanel] : menu
		let taskScrollMax = 0
		if (viewingTask) {
			const description = descriptions.get(day) ?? (taskError || "Loading task…")
			let wrapped = wrapDescription(description, room)
			page = available
			if (wrapped.length > page) wrapped = wrapDescription(description, room - 2)
			taskScrollMax = Math.max(0, wrapped.length - page)
			taskOffset = Math.min(taskOffset, taskScrollMax)
			const thumbSize = Math.max(1, Math.floor(page * page / wrapped.length))
			const thumbStart = taskScrollMax ? Math.round(taskOffset * (page - thumbSize) / taskScrollMax) : 0
			const visible = wrapped.slice(taskOffset, taskOffset + page).map((line, i) => {
				if (!taskScrollMax) return row(line, 97)
				const onThumb = i >= thumbStart && i < thumbStart + thumbSize
				return paint(32, "│  ") + paint(97, line.padEnd(room - 2)) + " " +
					paint(onThumb ? 96 : 36, onThumb ? "█" : "░") + paint(32, "  │")
			})
			body.splice(0, body.length, ...visible)
		}
		if (day && !final) {
			body.unshift(paint(32, "│  ") + paint(viewingTask ? 37 : "1;30;103", resultsTab) + " " +
				paint(viewingTask ? "1;30;103" : 37, taskTab) +
				" ".repeat(room - resultsTab.length - taskTab.length - 1) + paint(32, "  │"))
		}
		const brand = room >= 38 ? "✦  Advent of Code 2026" : "AoC 2026"
		const section = day ? "Day " + String(day).padStart(2, "0") : creating ? "New solution" : "Solutions"
		const help = creating ? "Enter create   Esc back" : "N new   Enter open   Q quit"
		const panel = [
			border("╭", "╮"), split(brand, section, "1;92", "1;97"), border("├", "┤"),
			...body,
			border("├", "┤"), day ? footer : row(message || help, 96), border("╰", "╯"),
		]
		if (final) {
			screen.write(panel.join("\n") + "\n")
			return
		}
		const top = day ? margin : Math.max(0, Math.floor((height - panel.length) / 2))
		hit = (x, y) => {
			if (x <= left || x > left + size) return
			const index = y - top - 4
			if (!day && index >= 0 && index < count) {
				selected = first + index
				choose()
			} else if (day && index === 0) {
				const tab = x - left - 4
				if (tab >= 0 && tab < resultsTab.length) selectTab(false)
				if (tab > resultsTab.length && tab <= resultsTab.length + taskTab.length) selectTab(true)
			} else if (viewingTask && taskScrollMax && index >= 1 && index <= available &&
				x - left - 4 === room - 1) {
				taskOffset = Math.round((index - 1) * taskScrollMax / (available - 1))
			} else if (day && !viewingTask && index > 0 && index <= visibleAnswers.length) {
				const rowIndex = content.length - visibleAnswers.length + index - 1
				const start = submitButtons.get(rowIndex)
				const column = x - left - 4
				if (start !== undefined && column >= start && column < start + submitButton.length) {
					void sendAnswer(rows[rowIndex][3])
				} else copyAnswer(rows[rowIndex][3])
			} else if (day && y === top + panel.length - 1) {
				const button = x - left - 4 - (room - controls.length)
				if (button >= controls.indexOf("Q") && button < controls.length) restore()
				else if (button >= 0 && button < controls.trimEnd().split("    ")[0].length) back()
			}
		}
		const frame = sky.map((snow, y) => {
			const line = panel[y - top]
			if (!line) return paint(36, snow.join(""))
			return paint(36, snow.slice(0, left).join("")) + line + paint(36, snow.slice(left + size).join(""))
		})
		screen.write("\x1b[H" + frame.join("\x1b[K\r\n") + "\x1b[J")
		tick++
	}

	function showDays(id, note = "") {
		creating = false
		days = [...solutionDays(), null]
		selected = Math.max(0, days.indexOf(id))
		first = 0
		message = note
	}

	let previous
	function newSolution() {
		previous = days[selected]
		const existing = new Set(solutionDays())
		const missing = Array.from({ length: 25 }, (_, i) => i + 1).filter(id => !existing.has(id))
		if (!missing.length) return showDays(previous, "All 25 days exist")
		creating = true
		days = missing
		first = selected = 0
		message = ""
	}

	function choose() {
		const id = days[selected]
		if (!id) return newSolution()
		if (!creating) return open(id)
		try {
			createSolution(id)
			showDays(id, `Created ${id}.js · Enter opens`)
		} catch (error) {
			showDays(id, error.code === "EEXIST" ? "Day already exists" : `Create failed · ${error.code}`)
		}
	}

	function open(id) {
		if (!id || child) return
		day = id
		availableParts.clear()
		loadTaskPage()
		answers.length = logs.length = offset = 0
		status = "Running"
		const flags = watch ? ["--watch", "--watch-preserve-output"] : []
		const run = child = spawn(process.execPath, [...flags, process.argv[1], String(id)], {
			stdio: ["ignore", "pipe", "pipe"],
			detached: process.platform !== "win32",
			env: { ...process.env, AOC_DASHBOARD: "1" },
		})
		run.on("error", error => {
			if (child !== run) return
			status = "Error"
			logs.push(error.message)
		})
		run.on("close", code => {
			if (child !== run) return
			child = undefined
			if (code) status = "Error"
			if (!watch && !showTask) restore()
		})
		for (const stream of [run.stdout, run.stderr]) {
			createInterface({ input: stream }).on("line", (raw) => {
				if (child !== run) return
				const line = stripVTControlCharacters(raw).replaceAll("\t", "    ")
				if (line === title(day)) {
					feedback = undefined
					answers.length = logs.length = offset = 0
					status = "Running"
				} else if (line.startsWith("[solve:result]")) {
					try {
						const [heading, answer] = JSON.parse(line.slice("[solve:result]".length))
						answers.push([heading, stripVTControlCharacters(answer)])
					} catch {
						logs.push(line)
					}
				} else if (line === "[solve:done]") {
					status = "Complete"
				} else if (!/^(Completed running|Failed running|Restarting) '/.test(line)) {
					if (stream === child.stderr) status = "Error"
					if (offset) offset += Math.max(1, Math.ceil(line.length / Math.max(1, Math.min(68, screen.columns - 1) - 6)))
					logs.push(line)
					if (logs.length > 1000) logs.shift()
				}
			})
		}
	}

	function stop() {
		const run = child
		child = undefined
		if (!run?.pid || run.exitCode !== null) return
		if (process.platform === "win32") {
			spawnSync("taskkill", ["/PID", String(run.pid), "/T", "/F"], { windowsHide: true })
		} else {
			try { process.kill(-run.pid, "SIGKILL") } catch (error) {
				if (error.code !== "ESRCH") throw error
			}
		}
	}

	function back() {
		feedback = undefined
		taskRequest?.abort()
		taskRequest = undefined
		showTask = false
		taskOffset = 0
		taskError = ""
		stop()
		showDays(day)
		day = undefined
		watch = true
		answers.length = logs.length = offset = 0
	}

	function move(delta) {
		message = ""
		if (day && showTask) taskOffset = Math.max(0, taskOffset + delta)
		else if (day) offset = Math.max(0, offset - delta)
		else selected = Math.max(0, Math.min(days.length - 1, selected + delta))
	}

	let pending = ""
	let escapeTimer
	function input(data) {
		clearTimeout(escapeTimer)
		const text = pending + data.toString()
		// A terminal can deliver a single mouse or arrow sequence in several reads.
		pending = text.match(/\x1b(?:\[[0-9;<]*)?$/)?.[0] ?? ""
		if (pending) {
			escapeTimer = setTimeout(() => {
				if (pending === "\x1b") handleKeys(pending)
				pending = ""
			}, 80)
		}
		handleKeys(text.slice(0, text.length - pending.length))
	}

	function handleKeys(text) {
		for (const key of text.match(/\x1b\[[0-9;<]*[A-Za-z~]|[\s\S]/g) ?? []) {
			if (key === "q" || key === "\x03") return restore()
			if (day && (key === "1" || key === "2")) copyAnswer(Number(key) - 1)
			if (key === "\x1b" || key === "\x7f") {
				if (creating) {
					showDays(previous)
					continue
				}
				if (!day) return restore()
				back()
			} else if ((key === "\r" || key === "\n") && !day) choose()
			else if (!day && !creating && key.toLowerCase() === "n") newSolution()
			else if (key === "\x1b[A" || key === "k") move(-1)
			else if (key === "\x1b[B" || key === "j") move(1)
			else if (day && (key === "\t" || key.toLowerCase() === "t")) selectTab(!showTask)
			else if (key === "f") {
				if (showTask) taskOffset = 0
				else offset = 0
			}
			else if (key === "u" || key === "\x1b[5~") move(-page)
			else if (key === "d" || key === "\x1b[6~") move(page)
			else if (key.startsWith("\x1b[<") && key.endsWith("M")) {
				const [button, x, y] = key.slice(3, -1).split(";").map(Number)
				if (button === 0) hit(x, y)
				if (button === 64 || button === 65) move((button === 64 ? -1 : 1) * (day ? 3 : 1))
			}
		}
		if (!closed) draw()
	}

	keyboard.setRawMode(true)
	keyboard.on("data", input)
	screen.on("resize", draw)
	screen.write("\x1b[?1049h\x1b[?25l\x1b[?1000h\x1b[?1006h")
	if (day) open(day)
	draw()
	const timer = setInterval(draw, 100)
	let closed = false
	function restore() {
		if (closed) return
		closed = true
		taskRequest?.abort()
		taskRequest = undefined
		clearInterval(timer)
		clearTimeout(escapeTimer)
		screen.off("resize", draw)
		keyboard.off("data", input)
		keyboard.off("end", restore)
		keyboard.setRawMode(false)
		keyboard.pause()
		for (const event of ["exit", "SIGINT", "SIGTERM", "SIGHUP"]) process.off(event, restore)
		screen.write("\x1b[?1006l\x1b[?1000l\x1b[?25h\x1b[?1049l")
		stop()
		if (day && watch) console.log([title(day), ...answers.flat(), ...logs].join("\n"))
		else if (day) draw(true)
	}
	process.once("exit", restore)
	process.once("SIGINT", restore)
	process.once("SIGTERM", restore)
	process.once("SIGHUP", restore)
	keyboard.once("end", restore)
}
