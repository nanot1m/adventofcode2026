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
		.groupBy(id)
		.values()
		.toArray()
		.sort((a, b) => b.length - a.length)
		.values()
		.map((x) => x[0])
		.take(3)
		.product()
}

/**
 * @param {InputType} input
 */
export function part2(input) {
	return input
		.values()
		.groupBy(id)
		.values()
		.toArray()
		.sort((a, b) => a.length - b.length)
		.values()
		.map((x) => x[0])
		.take(3)
		.product()
}
