import { mkdirSync, copyFileSync, constants } from "node:fs"
import { join } from "node:path"
import { config } from "./config.js"

export function createSolution(day) {
	if (!Number.isInteger(day) || day < 1 || day > 25) throw new Error("Choose a day from 1 to 25")
	mkdirSync(config.solutionsDir, { recursive: true })
	copyFileSync(config.templatePath, join(config.solutionsDir, `${day}.js`), constants.COPYFILE_EXCL)
}
