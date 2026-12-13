// @ts-check

import { createSolution } from "../infra/create-solution.js"

const day = process.argv[2]

if (!day || !/^\d+$/.test(day) || Number(day) < 1 || Number(day) > 25) {
	throw new Error("Please provide a day number from 1 to 25")
}
createSolution(Number(day))
