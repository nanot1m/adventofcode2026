import { cachedFetchFromAoC } from "../infra/input.js"

const day = Number(process.argv[2])
if (!Number.isInteger(day) || day < 1 || day > 25) throw new Error("Provide a day from 1 to 25")
await cachedFetchFromAoC(day)
console.log(`Input ready at input/day${day}.input.txt`)
