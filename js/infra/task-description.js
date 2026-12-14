import "./env.js"
import { convert } from "html-to-text"
import { stripVTControlCharacters } from "node:util"

export async function fetchTaskPage(day, signal) {
	const session = process.env.SESSION
	const response = await fetch(`https://adventofcode.com/2026/day/${day}`, {
		headers: session ? { cookie: `session=${session}` } : {},
		cache: "no-store",
		redirect: "error",
		signal: AbortSignal.any([signal, AbortSignal.timeout(10_000)]),
	})
	if (!response.ok) throw new Error(`Advent of Code returned HTTP ${response.status}`)

	const html = await response.text()
	const blocks = []
	function formatCodeBlock(elem, walk, builder) {
		builder.openBlock({ isPre: true, leadingLineBreaks: 2 })
		walk(elem.children, builder)
		builder.closeBlock({
			trailingLineBreaks: 2,
			blockTransform(text) {
				if (!text.trim()) return text
				const index = blocks.push(stripVTControlCharacters(text)) - 1
				return `\uE000${index}\uE001\n${text}`
			},
		})
	}
	const formatted = convert(html, {
		baseElements: { selectors: ["article.day-desc"], returnDomByDefault: false },
		wordwrap: false,
		selectors: [
			{ selector: "a", options: { ignoreHref: true } },
			{ selector: "h2", options: { uppercase: false } },
			{ selector: "pre", format: "copyableCode" },
			{ selector: "p", format: "taskParagraph" },
		],
		formatters: {
			copyableCode: formatCodeBlock,
			taskParagraph(elem, walk, builder) {
				const children = elem.children.filter(child => child.type !== "text" || child.data.trim())
				if (children.length === 1 && children[0].name === "code") {
					formatCodeBlock(children[0], walk, builder)
					return
				}
				builder.openBlock({ leadingLineBreaks: 2 })
				walk(elem.children, builder)
				builder.closeBlock({ trailingLineBreaks: 2 })
			},
		},
	})
	if (!formatted) throw new Error("No task description found")

	const lines = []
	const codeBlocks = new Map()
	for (const line of stripVTControlCharacters(formatted).replaceAll("\t", "    ").split(/\r?\n/)) {
		const marker = line.match(/^\uE000(\d+)\uE001$/)
		if (marker) codeBlocks.set(lines.length, blocks[Number(marker[1])])
		else lines.push(line)
	}

	return {
		description: lines.join("\n"),
		codeBlocks,
	}
}
