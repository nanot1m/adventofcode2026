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

export const parseInput = t.arr(t.enum("r", "o", "y", "g", "b", "v"), "").parse

/**
 * @param {InputType} input
 */
export function part1(input) {
	let dist = 0
	let cur = 0
	for (const ch of input) {
		dist += ((colors[ch] - cur + 5) % 6) + 1
		cur = colors[ch]
	}
	return dist
}

/**
 * @param {InputType} input
 */
export function part2(input) {
	const counts = input
		.values()
		.map((x) => colors[x])
		.countFrequencies()

	let dist = (counts.get(0) ?? 0) * 6
	let cur = 0

	for (let val = 5; val > 0; val--) {
		const count = counts.get(val) ?? 0
		if (count === 0) continue

		// first roundtrip
		dist += ((val - cur + 5) % 6) + 1

		// all the rest roundtrips
		dist += 6 * (count - 1)
		cur = val
	}

	return dist
}
