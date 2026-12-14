import "./env.js"
import { convert } from "html-to-text"
import { stripVTControlCharacters } from "node:util"

export async function fetchTaskPage(day, signal) {
	const session = process.env.SESSION
	const response = await fetch(`https://adventofcode.com/2026/day/${day}`, {
		headers: session ? { cookie: `session=${session}` } : {},
		redirect: "error",
		signal: AbortSignal.any([signal, AbortSignal.timeout(10_000)]),
	})
	if (!response.ok) throw new Error(`Advent of Code returned HTTP ${response.status}`)

	const html = await response.text()
	const description = convert(html, {
		baseElements: { selectors: ["article.day-desc"], returnDomByDefault: false },
		wordwrap: false,
		selectors: [
			{ selector: "a", options: { ignoreHref: true } },
			{ selector: "h2", options: { uppercase: false } },
		],
	})
	if (!description) throw new Error("No task description found")

	const availableParts = new Set()
	if (session) {
		for (const [, attributes, fields] of html.matchAll(/<form\b([^>]*)>([\s\S]*?)<\/form>/gi)) {
			const action = attributes.match(/\saction\s*=\s*["']([^"']+)["']/i)?.[1]
			if (!action || new URL(action, `https://adventofcode.com/2026/day/${day}`).href !==
				`https://adventofcode.com/2026/day/${day}/answer`) continue
			for (const [field] of fields.matchAll(/<input\b[^>]*>/gi)) {
				if (!/\sname\s*=\s*["']level["']/i.test(field)) continue
				const part = field.match(/\svalue\s*=\s*["']([12])["']/i)?.[1]
				if (part) availableParts.add(Number(part))
			}
		}
	}
	return {
		description: stripVTControlCharacters(description).replaceAll("\t", "    "),
		availableParts,
	}
}
