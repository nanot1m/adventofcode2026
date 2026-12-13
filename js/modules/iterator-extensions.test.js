import assert from "node:assert/strict"
import { test } from "node:test"
import "./iterator-extensions.js"

test("join preserves empty fields and accepts a custom separator", () => {
	assert.equal([].values().join(), "")
	assert.equal([null, 0, undefined, false].values().join(), ",0,,false")
	assert.equal(["", "a", "b"].values().join(" / "), " / a / b")
	assert.equal(Iterator.from("abc").join(""), "abc")
})

test("groupBySet deduplicates projected values within each group", () => {
	const edges = ["ab", "ab", "cb", "ac"]
	const from = edge => edge[0]
	const to = edge => edge[1]
	assert.deepEqual(edges.values().groupBy(from, to).get("a"), ["b", "b", "c"])
	assert.deepEqual(edges.values().groupBySet(from, to), new Map([["a", new Set(["b", "c"])], ["c", new Set(["b"])]]))
	assert.deepEqual(edges.values().groupBySet(from).get("a"), new Set(["ab", "ac"]))
})

test("filters before expanding dependent sources and stops on demand", () => {
	const visited = []
	const result = [0, 1, 2, 3].values()
		.filter(x => x > 0)
		.for(x => {
			visited.push(x)
			return [x, x + 1]
		})
		.if((x, y) => y > x)
		.select()
	assert.deepEqual(visited, [])
	assert.deepEqual(result.take(2).toArray(), [[1, 2], [2, 3]])
	assert.deepEqual(visited, [1, 2])
})

test("independent sources form a Cartesian product and consume the outer iterator", () => {
	const base = ["a", "b"].values()
	assert.deepEqual([...base.for([1, 2]).select((x, y) => x + y)], ["a1", "a2", "b1", "b2"])
	assert.deepEqual([...base], [])
})
