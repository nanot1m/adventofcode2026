// @ts-check

import { V } from "../modules/index.js"
import { t } from "../modules/parser.js"

export const useExample = false

export const exampleInput = `\
`

/** @type {Record<string, V.Vec2[]>} */
const charToVecs = {
	"#": [],
	".": V.DIRS_4,
	"|": [V.DIR_TO_VEC.U, V.DIR_TO_VEC.D],
	"-": [V.DIR_TO_VEC.L, V.DIR_TO_VEC.R],
	F: [V.DIR_TO_VEC.D, V.DIR_TO_VEC.R],
	7: [V.DIR_TO_VEC.D, V.DIR_TO_VEC.L],
	L: [V.DIR_TO_VEC.U, V.DIR_TO_VEC.R],
	J: [V.DIR_TO_VEC.U, V.DIR_TO_VEC.L],
}

/** @typedef {ReturnType<typeof parseInput>} InputType */

export const parseInput = t.str().parse

/**
 * @param {InputType} input
 */
export function part1(input) {
	return 0
}

/**
 * @param {InputType} input
 */
export function part2(input) {
	return 0
}
