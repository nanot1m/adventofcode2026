// @ts-check
import "../modules/iterator-extensions.js"
import { spawn } from "node:child_process"
import { access } from "node:fs/promises"
import { join } from "node:path"
import { pathToFileURL } from "node:url"
import { config } from "../infra/config.js"
import { solution } from "../infra/solution.js"
import { cachedFetchFromAoC } from "../infra/input.js"
import { showDashboard, solutionDays } from "../infra/dashboard.js"

const args = process.argv.slice(2)
const arg = args.find((arg) => !arg.startsWith("--"))
const day = Number(arg)

if (arg && (!Number.isInteger(day) || day < 1)) {
	throw new Error("Please provide a day number as an argument")
}

/**
 * @param {unknown} err
 */
function handleError(err) {
	if (err instanceof Error) {
		if (err.stack) {
			console.error(err.stack)
		} else {
			console.error(err.message)
		}
		return
	}
	console.error(err)
}

const watch = args.includes("--watch")
const interactive = process.stdout.isTTY &&
	process.env.TERM !== "dumb" && !args.includes("--plain") && !process.env.AOC_DASHBOARD
if (interactive && process.stdin.isTTY) {
	showDashboard(arg ? day : undefined, watch || !arg)
} else if (!arg) {
	for (const id of solutionDays()) console.log("Day " + id)
} else if (watch) {
	const watcher = spawn(process.execPath, ["--watch", "--watch-preserve-output", process.argv[1], String(day)], {
		stdio: "inherit",
	})
	watcher.on("exit", (code) => {
		process.exitCode = code ?? 1
	})
} else {
	console.log(`Advent of Code 2026 | Day ${day}`)
	execDay(day).then(() => {
		if (process.env.AOC_DASHBOARD) process.stdout.write("[solve:done]\n", () => process.exit(0))
		else process.exit(0)
	}, (error) => {
		handleError(error)
		process.exitCode = 1
	})
}

/**
 * @param {number} day
 */
async function execDay(day) {
	const name = join(config.solutionsDir, `${day}.js`)

	try {
		await access(name)
	} catch (err) {
		const messages = [`Day ${day} is not implemented`, `Can not read ${name}`]

		throw new Error(messages.join("\n"), { cause: err })
	}

	const module = await import(pathToFileURL(name).href)
	if (!module.solve && !(module.part1 || module.part2)) {
		const messages = [
			`Day ${day} is not implemented`,
			`Expected a ${name} to export a function named "solve"`,
			`or a function named "part1" or/and a function named "part2"`,
		]

		throw new Error(messages.join("\n"))
	}

	if (module.useExample) {
		if (module.exampleInput === undefined) {
			const messages = [
				`Example input for day ${day} is not provided`,
				`Expected a ${name} to export a string named "exampleInput"`,
			]

			throw new Error(messages.join("\n"))
		}
	}

	/**
	 * @param {string} input
	 */
	const solver = (input) => {
		if (!module.disableInputTrim) {
			input = input.trimEnd()
		}
		const parse = () => (module.parseInput ? module.parseInput(input) : input)
		return module.solve
			? module.solve(parse())
			: // We don't want to share parsed input between parts
			  // because solution can possibly mutate it
			  [() => module.part1?.(parse()), () => module.part2?.(parse())]
	}

	await solution({
		solve: solver,
		day,
		input: module.useExample ? () => module.exampleInput : cachedFetchFromAoC,
	})
}
