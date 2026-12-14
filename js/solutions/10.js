// @ts-check

import { astar, bfs } from "../modules/graph.js"
import { V } from "../modules/index.js"
import { Map2d, parseMap2d } from "../modules/map2d.js"
import { t } from "../modules/parser.js"

export const useExample = false

export const exampleInput = `\
###################
#@#...#@....#@....#
#.#.#.#.###.#.#####
#...#.#.#.#.#.#...#
#.#####.#.#.#.#.#.#
#....S#...#S#...#S#
###################

#########################
#@..#.#@....#@..#.#@....#
#.###.#.#####.#.#.#####.#
#.....#.#...#.#.#.#.#...#
#####.#.#.###.###.#.#.###
#....S#....S#....S#....S#
#########################

#########################
#@..#...#@....#.#@......#
#.#.#.#.#.#####.#.#.#####
#.#...#.#.#.....#.#.....#
#.#######.#.###.#.#####.#
#...#...#.#...#.#.#...#.#
#.#.#.###.###.#.#.###.#.#
#.#....S#.....#S#...#..S#
#########################
`

/** @typedef {ReturnType<typeof parseInput>} InputType */

export const parseInput = t.arr(t.str().map(parseMap2d), "\n\n").parse

/**
 * @param {InputType} input
 */
export function part1(input) {
	return input
		.values()
		.map((region) => {
			/** @param {import("../modules/vec.js").Vec2} pos */
			const getNext = (pos) =>
				region
					.around4(pos)
					.filter((v) => v.value === "." || v.value === "S")
					.map((v) => v.pos)

			return region
				.values()
				.filter((v) => v.value === "@")
				.map((v) => bfs(getNext, [v.pos], String).find((x) => region.get(x.value) === "S"))
				.sum((target) => target.distance)
		})
		.product()
}

/**
 * @param {InputType} input
 */
export function part2(input) {
	return input
		.values()
		.map((region) => {
			/** @param {string | undefined} value */
			const isWalkable = (value) => value === "." || value === "@" || value === "S"
			const paths = region
				.values()
				.filter((cell) => cell.value === "S")
				.map((cell) => cell.pos)
				.bfs(
					(pos) =>
						region
							.around4(pos)
							.filter((cell) => isWalkable(cell.value))
							.map((cell) => cell.pos),
					String,
				)

			/** @type {Map2d<number>} */
			const distances = new Map2d()
			for (const { value, distance } of paths) distances.set(value, distance)

			const robots = region
				.values()
				.filter((cell) => cell.value === "@")
				.map((cell) => cell.pos)
				.toArray()

			/** @param {V.Vec2[]} value */
			const getNexts = (value) => {
				return V.DIRS_4.map((dir) => ({
					value: value.map((robot) => {
						const next = V.add(robot, dir)
						return isWalkable(region.get(next)) ? next : robot
					}),
					distance: 1,
				}))
			}

			const result = astar(
				getNexts,
				[{ value: robots, distance: 0 }],
				(value) =>
					value
						.values()
						.map((x) => distances.get(x))
						.max(),
				String,
			).find((step) => step.value.every((robot) => region.get(robot) === "S"))

			return result.distance
		})
		.product()
}
