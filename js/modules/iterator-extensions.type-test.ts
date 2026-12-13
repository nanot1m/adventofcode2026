import "./iterator-extensions.js"

const items = [{ value: "#", pos: [1, 2] }]
const grouped: Map<string, Set<number[]>> = items.values().groupBySet(x => x.value, x => x.pos)
const arrays: Map<string, number[][]> = items.values().groupBy(x => x.value, x => x.pos)
const positions = items.values().filter(item => item.value === "#").map(item => item.pos)
const coordinates: Iterable<number[]> = positions
// @ts-expect-error The projection returns coordinates.
const labels: Iterable<string> = positions
// @ts-expect-error Unknown property on the source item.
items.values().map(item => item.missing)

const results = items.values().for(item => item.pos).for(["x"])
	.if((item, n, label) => n > 0 && item.value !== label)
	.select((item, n, label) => label + n.toFixed() + item.value)
const strings: string[] = results.toArray()

const pairs = items.values().for(item => item.pos).select()
const tuples: [typeof items[number], number][] = pairs.toArray()
