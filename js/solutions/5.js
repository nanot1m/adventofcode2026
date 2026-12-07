// @ts-check

import { t } from "../modules/parser.js"
import { range } from "../modules/itertools.js"
import { identity } from "../modules/lib.js"

export const useExample = false

export const exampleInput = `\
[9] [*9] [/2] [1->9] [oct] [bksp]`

/** @typedef {ReturnType<typeof parseInput>} InputType */

export const parseInput = t.arr(t.str(), " ").map((x) => x.map(parseCmd)).parse

/**
 * @typedef {{ type: "oct", str: string }
 *   | { type: "bksp", str: string }
 *   | { type: "rpl", from: number, to: number, str: string }
 *   | { type: "inp" | "mul" | "div", val: number, str: string }} Cmd
 */

/**
 * @param {string} str
 * @returns {Cmd}
 */
function parseCmd(str) {
	if (str === "[oct]") return { type: "oct", str }
	if (str === "[bksp]") return { type: "bksp", str }
	if (str.length === 6) return { type: "rpl", from: +str.at(1), to: +str.at(-2), str }
	if (str.length === 3) return { type: "inp", val: +str.at(1), str }
	if (str.at(1) == "*") return { type: "mul", val: +str.at(2), str }
	if (str.at(1) == "/") return { type: "div", val: +str.at(2), str }
	throw new Error("Unexpected command: " + str)
}

/**
 * @param {string} str
 * @param {Cmd} cmd
 * @returns {string}
 */
function applyCmd(str, cmd) {
	switch (cmd.type) {
		case "inp":
			return str === "0" ? `${cmd.val}` : str + cmd.val
		case "mul":
			return `${+str * cmd.val}`
		case "div":
			return `${Math.floor(+str / cmd.val)}`
		case "rpl":
			return str.replaceAll(`${cmd.from}`, `${cmd.to}`)
		case "oct":
			return (+str).toString(8)
		case "bksp":
			return str.slice(0, -1) || "0"
	}
}

/**
 * @param {InputType} input
 */
export function part1(input) {
	return range(1, 4)
		.flatMap((len) => input.values().permutationsWithRepetition(len))
		.map((cmds) => cmds.reduce(applyCmd, "0"))
		.map(Number)
		.distinct()
		.sum()
}

/**
 * @param {InputType} input
 */
export function part2(input) {
	return Iterator.from("0")
		.bfs((val) => input.map((cmd) => applyCmd(val, cmd)).filter((x) => x.length < 5), identity)
		.sum((x) => +x.value)
}
