// @ts-check

import { V } from "../modules/index.js"
import { range } from "../modules/itertools.js"
import { parseMap2d } from "../modules/map2d.js"

export const useExample = false

export const exampleInput = `\
#..#..#
.......
.......
#..#..#
.......
.......
#..#..#`

/** @typedef {ReturnType<typeof parseInput>} InputType */

export const parseInput = parseMap2d

/**
 * @param {InputType} input
 */
export function part1(input) {
	const width = input.width

	return input
		.values()
		.filter(({ value }) => value === "#")
		.sum(({ pos }) => range(1, width - V.x(pos)).count((dist) => checkSquare(pos, dist)))

	/**
	 * @param {import("../modules/vec.js").Vec2} pos
	 * @param {number} dist
	 */
	function checkSquare([x, y], dist) {
		return (
			input.get(V.vec(x + dist, y)) === "#" &&
			input.get(V.vec(x + dist, y + dist)) === "#" &&
			input.get(V.vec(x, y + dist)) === "#"
		)
	}
}

/**
 * @param {InputType} input
 */
export function part2(input) {
	const trees = input
		.values()
		.filter((x) => x.value === "#")
		.map((x) => x.pos)
		.toArray()

	return trees.values().sum((cur) => trees.values().count((next) => checkSquare(cur, next)))

	/**
	 * @param {import("../modules/vec.js").Vec2} pos
	 * @param {import("../modules/vec.js").Vec2} next
	 */
	function checkSquare([x, y], [nx, ny]) {
		const dx = nx - x
		const dy = ny - y
		if (dx <= 0 || dy < 0) return false

		return input.get(V.vec(nx - dy, ny + dx)) === "#" && input.get(V.vec(x - dy, y + dx)) === "#"
	}
}
