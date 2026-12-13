// @ts-check

import { Array2d, V } from "../modules/index.js"

export const useExample = false

export const exampleInput = `\
..........
.|.F..|...
..|....-..
...L.F-..J
L...#...-.
.....-...|
..7#L..|..
|.........
..||..-.-.
..........`

/** @type {Record<string, V.Dir[]>} */
const connections = {
	"|": ["U", "D"],
	"-": ["L", "R"],
	F: ["R", "D"],
	7: ["L", "D"],
	L: ["U", "R"],
	J: ["U", "L"],
}

/** @type {Record<V.Dir, V.Dir>} */
const opposite = { U: "D", D: "U", L: "R", R: "L" }

/** @type {Record<string, number>} */
const times = { "|": 2, "-": 3, F: 5, 7: 7, L: 11, J: 13 }

const wires = Object.keys(connections)
const dirs = Object.keys(opposite).map(V.asDir)

/** @typedef {ReturnType<typeof parseInput>} InputType */

export const parseInput = Array2d.parse

/**
 * @param {InputType} input
 */
export function part1(input) {
	const grid = Array2d.clone(input)

	function placeForced() {
		const updated = Array2d.traverse(grid)
			.filter((x) => x.value === ".")
			.filter((x) => getWires(grid, x.pos).length === 1)
			.tap((x) => Array2d.set(grid, x.pos, getWires(grid, x.pos)[0]))
			.count()
		return updated > 0
	}

	while (placeForced()) {}

	return Array2d.traverse(grid)
		.map((x) => (times[x.value] ?? 0) * (V.x(x.pos) * 1000 + (V.y(x.pos) + 1)))
		.sum()
}

/**
 * @param {InputType} input
 */
export function part2(input) {
	const grid = Array2d.clone(input)

	function placeForced() {
		const updated = Array2d.traverse(grid)
			.filter((x) => x.value === ".")
			.filter((x) => getWires(grid, x.pos).length === 1)
			.tap((x) => Array2d.set(grid, x.pos, getWires(grid, x.pos)[0]))
			.count()
		return updated > 0
	}

	while (placeForced()) {}

	const traceCount = Array2d.traverse(grid)
		.filter((cell) => cell.value !== "#")
		.count()

	/** @param {V.Vec2} start */
	function closesShortLoop(start) {
		let pos = start
		let dir = connections[Array2d.get(grid, start)][0]

		for (let length = 1; length < traceCount; length++) {
			pos = V.add(pos, V.DIR_TO_VEC[dir])
			if (V.eq(pos, start)) return true

			const wire = Array2d.get(grid, pos)
			if (wire === ".") return false

			const [a, b] = connections[wire]
			dir = a === opposite[dir] ? b : a
		}
		return false
	}

	const dots = Array2d.traverse(grid)
		.filter((x) => x.value === ".")
		.map((x) => x.pos)
		.toArray()

	function getCandidate() {
		let best
		let min = Infinity

		for (const pos of dots) {
			if (Array2d.get(grid, pos) !== ".") continue

			const count = getWires(grid, pos).length
			if (count <= 1) return pos

			if (count < min) {
				min = count
				best = pos
			}
		}

		return best
	}

	/**
	 * @param {V.Vec2} [pos]
	 * @returns {boolean}
	 */
	function tryPlace(pos = getCandidate()) {
		if (pos == null) return true

		for (const fit of getWires(grid, pos)) {
			Array2d.set(grid, pos, fit)

			const next = connections[fit]
				.map((dir) => V.add(pos, V.DIR_TO_VEC[dir]))
				.find((p) => Array2d.get(grid, p) === ".")
			// if no next wire, we either filled the grid or face a short loop
			if (!next && closesShortLoop(pos)) continue
			if (tryPlace(next)) return true
		}

		Array2d.set(grid, pos, ".")
		return false
	}

	if (!tryPlace()) throw new Error("No single loop found")

	return Array2d.traverse(grid)
		.map((x) => (times[x.value] ?? 0) * (V.x(x.pos) * 1000 + (V.y(x.pos) + 1)))
		.sum()
}

/**
 * @param {string[][]} grid
 * @param {V.Vec2} pos
 */
function getWires(grid, pos) {
	return wires.filter((wire) =>
		dirs.every((dir) => {
			const neighbor = Array2d.get(grid, V.add(pos, V.DIR_TO_VEC[dir]))
			if (neighbor === ".") return true

			const outgoing = connections[wire].includes(dir)
			const incoming = connections[neighbor]?.includes(opposite[dir]) ?? false
			return outgoing === incoming
		}),
	)
}
