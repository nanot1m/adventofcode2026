// @ts-check

import { range } from "../modules/itertools.js"
import { t } from "../modules/parser.js"

export const useExample = false

export const exampleInput = `\
Seed: abcde
Password start: 60
Password length: 8`

/** @typedef {ReturnType<typeof parseInput>} InputType */

export const parseInput = t.tpl2`\
Seed: ${t.named("seed", t.str())}
Password start: ${t.named("start", t.int())}
Password length: ${t.named("len", t.int())}`.parse

/**
 * @param {InputType} input
 */
export function part1(input) {
	return range(input.start - 1, input.start + input.len - 1)
		.map((i) => getChar(i, input.seed))
		.toArray()
		.join("")
}

/**
 * @param {InputType} input
 */
export function part2(input) {
	input.start += 100_000_000_000_000

	return range(input.start - 1, input.start + input.len - 1)
		.map((i) => getChar(i, input.seed))
		.toArray()
		.join("")
}

// len = input.seed.length
// gen = generation index
// blockStart = len + gen * (gen + 1) / 2
// f(blockStart + i) = f(2 * gen - i)
/**
 * @param {number} charPos
 * @param {string} seed
 */
function getChar(charPos, seed) {
	const len = seed.length

	if (charPos < len) return seed[charPos]

	const offset = charPos - len

	let gen = 0
	let curSize = 0
	while (curSize + gen + 1 <= offset) curSize += ++gen
	const i = offset - curSize

	return getChar(2 * gen - i, seed)
}
