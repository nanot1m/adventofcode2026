// @ts-check

import { init as z3init } from "z3-solver"
import { V } from "../modules/index.js"
import { t } from "../modules/parser.js"
import { getOrUpdate } from "../modules/lib.js"

export const useExample = false

export const exampleInput = `\
`

/** @typedef {ReturnType<typeof parseInput>} InputType */

export const parseInput = t.arr(t.tuple([t.str(), t.str()], " is "), "\n").parse

/**
 * @param {InputType} input
 */
export function part1(input) {
	/** @type {Map<string, () => V.Vec2>} */
	const map = new Map()

	/**
	 * @param {string} str
	 */
	function parseCmd(str) {
		if (str.startsWith("at")) {
			const pos = V.fromString(str.slice(3))
			return () => pos
		}

		if (str.startsWith("between")) {
			const [left, right] = str.slice("between ".length).split(" and ")
			return () => {
				const leftPos = map.get(left)()
				const delta = V.sub(map.get(right)(), leftPos)
				const halfDelta = V.scale(delta, 0.5)
				return V.add(leftPos, halfDelta)
			}
		}

		const [dStr, right] = str.split(" from ")
		const delta = V.fromString(dStr)
		return () => V.add(map.get(right)(), delta)
	}

	for (const [name, cmd] of input) {
		map.set(name, parseCmd(cmd))
	}

	return map.get("SHOVEL")()
}

/**
 * @param {InputType} input
 */
export async function part2(input) {
	const { Context } = await z3init()
	const { Solver, Real, isRealVal } = new Context("day7")
	const solver = new Solver()

	/** @type {Map<string, [ReturnType<typeof Real.const>, ReturnType<typeof Real.const>]>} */
	const map = new Map()

	/** @param {string} name */
	function getPos(name) {
		return getOrUpdate(map, name, () => [Real.const(`${name}_x`), Real.const(`${name}_y`)])
	}

	for (const [name, cmd] of input) {
		const [x, y] = getPos(name)

		if (cmd.startsWith("at ")) {
			const [px, py] = V.fromString(cmd.slice(3))
			solver.add(x.eq(px), y.eq(py))
		} else if (cmd.startsWith("between ")) {
			const [left, right] = cmd.slice("between ".length).split(" and ")
			const [leftX, leftY] = getPos(left)
			const [rightX, rightY] = getPos(right)
			solver.add(x.mul(2).eq(leftX.add(rightX)), y.mul(2).eq(leftY.add(rightY)))
		} else {
			const [dStr, right] = cmd.split(" from ")
			const [dx, dy] = V.fromString(dStr)
			const [rightX, rightY] = getPos(right)
			solver.add(x.eq(rightX.add(dx)), y.eq(rightY.add(dy)))
		}
	}

	await solver.check()

	const [x, y] = getPos("X")
	const model = solver.model()
	const px = model.eval(x, true)
	const py = model.eval(y, true)

	if (!isRealVal(px) || !isRealVal(py)) {
		throw new Error("Expected rational coordinates for X")
	}

	return V.vec(px.asNumber(), py.asNumber())
}
