// @ts-check

import { id } from "../modules/lib.js"
import { t } from "../modules/parser.js"

export const useExample = false

export const exampleInput = `\
`

/** @typedef {ReturnType<typeof parseInput>} InputType */

export const parseInput = t.arr(t.int()).parse

/**
 * @param {InputType} input
 */
export function part1(input) {
	return input
		.values()
		.countFrequencies()
		.entries()
		.toArray()
		.sort(([, a], [, b]) => b - a)
		.values()
		.take(3)
		.map(([value]) => value)
		.product()
}

/**
 * @param {InputType} input
 */
export function part2(input) {
	return input
		.values()
		.countFrequencies()
		.entries()
		.toArray()
		.sort(([, a], [, b]) => a - b)
		.values()
		.take(3)
		.map(([value]) => value)
		.product()
}
