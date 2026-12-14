// @ts-check

import { PriorityQueue } from "./priority-queue.js"

/**
 * @template T
 *
 * @typedef {Object} PathItem
 * @property {number} distance
 * @property {T} value
 * @property {PathItem<T>} [parent]
 * @property {PathItem<T>[]} predecessors
 */

/**
 * @template T
 *
 * @param {(value: T, step: PathItem<T>) => Iterable<T>} getNext
 * @param {T[]} starts
 * @param {(value: T) => unknown} [valToHash]
 *
 * @returns {IteratorObject<PathItem<T>>}
 */
export function* dfs(getNext, starts, valToHash) {
	/** @type {Map<unknown, PathItem<T>>} */
	const visited = new Map()

	const stack = starts.map(
		(start) =>
			/** @type {PathItem<T>} */ ({
				distance: 0,
				value: start,
				parent: null,
				predecessors: [],
			}),
	)

	while (stack.length) {
		const current = stack.pop()

		if (valToHash) {
			const hash = valToHash(current.value)
			if (visited.has(hash)) {
				const item = visited.get(hash)
				if (current.distance === item.distance) {
					item.predecessors.push(current.parent)
				}
				continue
			} else {
				visited.set(hash, current)
			}
		}

		yield current

		for (const next of getNext(current.value, current)) {
			stack.push({
				distance: current.distance + 1,
				value: next,
				parent: current,
				predecessors: [current],
			})
		}
	}
}

/**
 * @template T
 *
 * @param {(value: T, step: PathItem<T>) => Iterable<T>} getNext
 * @param {T[]} starts
 * @param {(value: T) => unknown} [valToHash]
 *
 * @returns {IteratorObject<PathItem<T>>}
 */
export function* bfs(getNext, starts, valToHash) {
	/** @type {Map<unknown, PathItem<T>>} */
	const visited = new Map()

	/** @type {(PathItem<T> | undefined)[]} */
	let queue = starts.map(
		(start) =>
			/** @type {PathItem<T>} */ ({
				distance: 0,
				value: start,
				parent: null,
				predecessors: [],
			}),
	)

	let head = 0
	while (head < queue.length) {
		const current = queue[head]
		queue[head] = undefined
		head++

		// Copy only when at least half the array has been consumed.
		if (head >= 1024 && head * 2 >= queue.length) {
			queue = queue.slice(head)
			head = 0
		}

		if (valToHash) {
			const hash = valToHash(current.value)
			if (visited.has(hash)) {
				const item = visited.get(hash)
				if (current.distance === item.distance) {
					item.predecessors.push(current.parent)
				}
				continue
			} else {
				visited.set(hash, current)
			}
		}

		yield current

		for (const next of getNext(current.value, current)) {
			queue.push({
				distance: current.distance + 1,
				value: next,
				parent: current,
				predecessors: [current],
			})
		}
	}
}

/**
 * @template T
 *
 * @param {(value: T, step: PathItem<T>) => Iterable<{value: T, distance: number}>} getNext
 * @param {{value: T, distance: number}[]} starts
 * @param {(value: T) => unknown} [valToHash]
 *
 * @returns {IteratorObject<PathItem<T>>}
 */
export function* dijkstra(getNext, starts, valToHash) {
	/** @type {Map<unknown, PathItem<T>>} */
	const visited = new Map()

	/** @type {PriorityQueue<PathItem<T>>} */
	const pq = new PriorityQueue((a, b) => a.distance - b.distance)

	for (const { value, distance } of starts) {
		pq.push({ distance, value, parent: null, predecessors: [] })
	}

	while (pq.length) {
		const current = pq.pop()

		if (valToHash) {
			const hash = valToHash(current.value)
			if (visited.has(hash)) {
				const item = visited.get(hash)
				if (current.distance === item.distance) {
					item.predecessors.push(current.parent)
				}
				continue
			} else {
				visited.set(hash, current)
			}
		}

		yield current

		for (const { value, distance } of getNext(current.value, current)) {
			pq.push({
				distance: current.distance + distance,
				value: value,
				parent: current,
				predecessors: [current],
			})
		}
	}
}

/**
 * Yields paths in A* expansion order. A state can be yielded again if a cheaper path is found.
 * With nonnegative edge costs and an admissible heuristic that is zero at each goal,
 * the first yielded goal has minimum cost. The yielded distance excludes the heuristic.
 *
 * @template T
 * @param {(value: T, step: PathItem<T>) => Iterable<{value: T, distance: number}>} getNext
 * @param {Iterable<{value: T, distance: number}>} starts
 * @param {(value: T) => number} heuristic
 * @param {(value: T) => unknown} [valToHash] Defaults to the value itself.
 * @returns {IteratorObject<PathItem<T>>}
 */
export function* astar(getNext, starts, heuristic, valToHash = (value) => value) {
	/** @type {Map<unknown, PathItem<T>>} */
	const best = new Map()
	/** @type {PriorityQueue<{item: PathItem<T>, hash: unknown, priority: number}>} */
	const queue = new PriorityQueue((a, b) => a.priority - b.priority)

	/**
	 * @param {T} value
	 * @param {number} distance
	 * @param {PathItem<T>} [parent]
	 */
	function enqueue(value, distance, parent) {
		const hash = valToHash(value)
		const previous = best.get(hash)
		if (previous && previous.distance <= distance) {
			if (previous.distance === distance && parent) previous.predecessors.push(parent)
			return
		}

		const item = { value, distance, parent, predecessors: parent ? [parent] : [] }
		best.set(hash, item)
		queue.push({ item, hash, priority: distance + heuristic(value) })
	}

	for (const { value, distance } of starts) enqueue(value, distance)

	while (queue.length) {
		const { item, hash } = queue.pop()
		if (best.get(hash) !== item) continue

		yield item

		for (const { value, distance } of getNext(item.value, item)) {
			enqueue(value, item.distance + distance, item)
		}
	}
}

/**
 * @param {PathItem<T>} step
 *
 * @template T
 */
export function* iteratePathBackwards(step) {
	while (step) {
		yield step
		step = step.parent
	}
}
