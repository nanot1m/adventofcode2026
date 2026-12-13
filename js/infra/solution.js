// @ts-check
import { HttpError } from "./input.js"

/**
 * @param {{day: number, input: (day: number) => string | Promise<string>, solve: (input: string) => Array<() => any>}} config
 */
export async function solution({ input, solve, day }) {
	try {
		const parts = solve(await input(Number(day)))
		for (const [index, run] of parts.entries()) {
			const start = performance.now()
			const result = await run()
			const elapsed = performance.now() - start
			const heading = `Part ${index + 1}  ·  ${elapsed.toFixed(2)} ms`
			const answer = String(result ?? "")
			if (process.env.AOC_DASHBOARD) console.log("[solve:result]" + JSON.stringify([heading, answer]))
			else console.log(heading + "\n" + answer)
		}
	} catch (error) {
		if (error instanceof HttpError && error.statusCode === 404) {
			throw new Error(`Day ${day} is not available yet`)
		}
		throw error
	}
}
