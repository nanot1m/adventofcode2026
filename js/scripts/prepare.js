// @ts-check

import { mkdirSync, copyFileSync, constants } from "node:fs"
import { join } from "node:path"
import { config } from "../infra/config.js"

const day = process.argv[2]

if (!day || !/^\d+$/.test(day) || Number(day) < 1 || Number(day) > 25) {
	throw new Error("Please provide a day number from 1 to 25")
}
mkdirSync(config.solutionsDir, { recursive: true })
copyFileSync(config.templatePath, join(config.solutionsDir, `${day}.js`), constants.COPYFILE_EXCL)
