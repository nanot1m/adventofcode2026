// @ts-check

import { range } from "../modules/itertools.js"
import { mod } from "../modules/lib.js"
import { t } from "../modules/parser.js"

export const useExample = false

export const exampleInput = `\
`

const colors = {
	r: 0,
	o: 1,
	y: 2,
	g: 3,
	b: 4,
	v: 5,
}

/** @typedef {ReturnType<typeof parseInput>} InputType */

export const parseInput = t
	.arr(t.enum("r", "o", "y", "g", "b", "v"), "")
	.map((x) => x.map((y) => colors[y])).parse

/** @param {Iterable<number>} positions */
function* fromRed(positions) {
	yield colors.r
	yield* positions
}

/**
 * @param {InputType} input
 */
export function part1(input) {
	return fromRed(input)
		.windowed(2)
		.sum(([cur, next]) => mod(next - cur - 1, 6) + 1)
}

/**
 * @param {InputType} input
 */
export function part2(input) {
	const counts = input.values().countFrequencies()

	const occupied = range(6, 0, -1)
		.map((val) => val % 6)
		.filter((val) => counts.has(val))

	return fromRed(occupied)
		.windowed(2)
		.sum(([cur, next]) => {
			const first = mod(next - cur - 1, 6) + 1
			const repeats = (counts.get(next) ?? 0) - 1
			return first + 6 * repeats
		})
}
