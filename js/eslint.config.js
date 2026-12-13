import parser from "@typescript-eslint/parser"
import typescript from "@typescript-eslint/eslint-plugin"
import aoc from "./solutions/node_modules/eslint-plugin-aoc/index.js"
import { dirname } from "node:path"
import { fileURLToPath } from "node:url"

export default [
	{
		files: ["**/*.{js,ts}"],
		languageOptions: { parser },
		plugins: { "@typescript-eslint": typescript },
	},
	{
		files: ["solutions/*.js"],
		languageOptions: {
			parserOptions: {
				project: "./jsconfig.json",
				tsconfigRootDir: dirname(fileURLToPath(import.meta.url)),
			},
		},
		plugins: { aoc },
		rules: { "aoc/solution-format": "error" },
	},
]
