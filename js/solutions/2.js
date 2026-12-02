// @ts-check

import { range } from "../modules/itertools.js"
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
		const val = colors[ch]
		if (val > cur) {
			dist += val - cur
		} else {
			dist += val + 6 - cur
		}
		cur = val
	}
	return dist
}

/**
 * @param {InputType} input
 */
export function part2(input) {
	/** @type {Array<number>} */
	const programMap = Array(6).fill(0)

	for (const ch of input) {
		programMap[colors[ch]]++
	}

	let dist = programMap[0] * 6
	let cur = 0

	for (let val = 5; val > 0; val--) {
		if (programMap[val] < 1) continue

		// first roundtrip
		if (val > cur) {
			dist += val - cur
		} else {
			dist += val + 6 - cur
		}

		// all the rest roundtrips
		dist += 6 * (programMap[val] - 1)
		cur = val
	}

	return dist
}
