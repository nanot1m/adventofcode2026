// @ts-check

import { V } from "../modules/index.js"
import { getOrUpdate, identity } from "../modules/lib.js"
import { Map2d } from "../modules/map2d.js"
import { t } from "../modules/parser.js"

export const useExample = false

export const exampleInput = `\
7-8
6-9,8
1-4,6
5-7,6,2
9-2,4
3-1
8-3`

/** @typedef {ReturnType<typeof parseInput>} InputType */

export const parseInput = t.arr(t.tuple([t.str(), t.arr(t.str(), ",")], "-")).parse

/**
 * @param {InputType} input
 */
function buildGrid(input) {
	/**
	 * @type {Map<string, Set<string>>}
	 */
	const map = input
		.values()
		.flatMap(([key, vals]) =>
			vals.values().flatMap((v) => [
				[key, v],
				[v, key],
			]),
		)
		.toMap(
			([from]) => from,
			([from, to], map) => getOrUpdate(map, from, () => new Set()).add(to),
		)

	const gridSize = Math.sqrt(map.size)
	const corners = map
		.keys()
		.filter((id) => map.get(id).size === 2)
		.toArray()

	/** @param {string} start */
	function distancesFrom(start) {
		return Iterator.from([start])
			.bfs((id) => map.get(id), identity)
			.toMap((step) => step.value, (step) => step.distance)
	}

	const cornerA = corners[0]

	const distanceA = distancesFrom(cornerA)
	const cornerB = corners.find((id) => distanceA.get(id) === gridSize - 1)

	const distanceB = distancesFrom(cornerB)

	/** @type {Map2d<string>} */
	const map2d = new Map2d()

	for (const id of map.keys()) {
		const a = distanceA.get(id)
		const b = distanceB.get(id)
		// With corners at (0, 0) and (size - 1, 0):
		// a = x + y, b = size - 1 - x + y.
		const y = (a + b - gridSize + 1) / 2
		const x = a - y

		map2d.set(V.vec(x, y), id)
	}

	return { map2d, gridSize }
}

/**
 * @param {InputType} input
 */
export function part1(input) {
	const { map2d, gridSize } = buildGrid(input)
	return map2d.get(V.vec(Math.floor(gridSize / 2), Math.floor(gridSize / 2)))
}

/**
 * @param {InputType} input
 */
export function part2(input) {
	const { map2d } = buildGrid(input)

	function align() {
		const light1 = map2d.values().find(({ value }) => value === "1")
		map2d.moveBy(V.sub(V.vec(47, 30), light1.pos))
	}

	function matchesKnownPositions() {
		return (
			map2d.get(V.vec(47, 30)) === "1" &&
			map2d.get(V.vec(29, 59)) === "2" &&
			map2d.get(V.vec(56, 35)) === "3"
		)
	}

	// Try four rotations, then flip and try the other four orientations.
	for (let orientation = 0; orientation < 8; orientation++) {
		align()

		if (matchesKnownPositions()) {
			return map2d.values().find(({ value }) => value === "2026").pos
		}

		map2d.rotate("cw")
		if (orientation === 3) map2d.flip("vertical")
	}

	throw new Error("Map is invalid")
}
