// @ts-check

import { V } from "../modules/index.js"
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
	const map = new Map()

	for (const [key, vals] of input) {
		const s = map.get(key) ?? new Set()
		vals.forEach((v) => {
			s.add(v)
			const s2 = map.get(v) ?? new Set()
			s2.add(key)
			map.set(v, s2)
		})
		map.set(key, s)
	}

	const angles = map
		.keys()
		.filter((key) => map.get(key).size === 2)
		.toArray()
	const perimiters = map
		.keys()
		.filter((key) => map.get(key).size === 3)
		.toArray()

	const gridSize = Math.sqrt(map.size)

	const used = new Set()

	const angle = angles.at(0)
	used.add(angle)
	if (!angle) throw new Error("Angle node not found")

	/** @type {Map2d<string>} */
	const map2d = new Map2d()

	map2d.set(V.vec(0, 0), angle)

	// build top
	let cur = angle
	let y = 0
	for (let x = 1; x < gridSize - 1; x++) {
		const next = perimiters.find((key) => map.get(cur).has(key) && !used.has(key))
		if (next) {
			map2d.set(V.vec(x, y), next)
			used.add(next)
			cur = next
		}
	}

	let next = angles.find((x) => map.get(x).has(cur) && !used.has(x))
	map2d.set(V.vec(gridSize - 1, y), next)
	used.add(next)

	// build left

	cur = angle
	let x = 0
	for (let y = 1; y < gridSize - 1; y++) {
		const next = perimiters.find((key) => map.get(cur).has(key) && !used.has(key))
		if (next) {
			map2d.set(V.vec(x, y), next)
			used.add(next)
			cur = next
		}
	}

	next = angles.find((x) => map.get(x).has(cur) && !used.has(x))
	map2d.set(V.vec(x, gridSize - 1), next)
	used.add(next)

	// build others
	for (y = 1; y < gridSize; y++)
		for (x = 1; x < gridSize; x++) {
			const onTop = map2d.get(V.vec(x, y - 1))
			const onLeft = map2d.get(V.vec(x - 1, y))
			const next = map
				.keys()
				.find((key) => map.get(key).has(onTop) && map.get(key).has(onLeft) && !used.has(key))
			if (next) {
				map2d.set(V.vec(x, y), next)
				used.add(next)
			}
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

	/*
	The light with ID 1 goes at coordinates 47,30.
	The light with ID 2 goes at coordinates 29,59.
	The light with ID 3 goes at coordinates 56,35.
	*/
	const isValid = () => {
		return (
			map2d.get(V.vec(47, 30)) === "1" &&
			map2d.get(V.vec(29, 59)) === "2" &&
			map2d.get(V.vec(56, 35)) === "3"
		)
	}

	const align = () => {
		const curPos1 = map2d.values().find((x) => x.value === "1").pos
		map2d.moveBy(V.sub(V.vec(47, 30), curPos1))
	}

	const rotateUntilValid = () => {
		align()
		for (let count = 0; count < 3 && !isValid(); count++) {
			map2d.rotate("cw")
			align()
		}
	}

	rotateUntilValid()
	if (!isValid()) {
		map2d.flip("vertical")
		rotateUntilValid()
	}

	if (!isValid()) {
		throw new Error("Map is invalid")
	}

	return map2d.values().find((val) => val.value === "2026").pos
}
