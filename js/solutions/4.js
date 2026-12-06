// @ts-check

import { t } from "../modules/parser.js"

export const useExample = false

export const exampleInput = `\
rgbrgbrgbr
?rv
o??v???y
??bg?v??
??b?????
???`

/** @typedef {ReturnType<typeof parseInput>} InputType */

export const parseInput = t.arr(t.str(), "\n").parse

/**
 * @param {InputType} input
 */
export function part1(input) {
	return input.values().sum(findPattern)
}

/**
 * @param {InputType} input
 */
export function part2(input) {
	return findPattern(input.join(""))
}

/**
 * @param {string} code
 */
function findPattern(code) {
	periods: for (let period = 1; period < code.length; period++) {
		const pattern = Array(period).fill("")

		for (let i = 0; i < code.length; i++) {
			const color = code[i]
			if (color === "?") continue

			const slot = i % period
			if (pattern[slot] !== "" && pattern[slot] !== color) continue periods
			pattern[slot] = color
		}

		return period
	}

	return code.length
}
