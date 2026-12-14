import "./env.js"
import { convert } from "html-to-text"
import { stripVTControlCharacters } from "node:util"

export async function submitAnswer(day, part, answer) {
	const session = process.env.SESSION
	if (!session) throw new Error("Set SESSION before submitting an answer")

	const response = await fetch(`https://adventofcode.com/2026/day/${day}/answer`, {
		method: "POST",
		headers: { cookie: `session=${session}` },
		body: new URLSearchParams({ level: String(part), answer }),
		redirect: "error",
		signal: AbortSignal.timeout(10_000),
	})
	if (!response.ok) throw new Error(`Advent of Code returned HTTP ${response.status}`)

	const message = convert(await response.text(), {
		baseElements: { selectors: ["article"], returnDomByDefault: false },
		wordwrap: false,
		selectors: [{ selector: "a", options: { ignoreHref: true } }],
	})
	if (!message) throw new Error("No submission response found")
	return stripVTControlCharacters(message).trim()
}
