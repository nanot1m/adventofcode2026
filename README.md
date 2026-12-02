# Advent of Code

## Year 2026

### Prerequisites

- Create `.env` file in the root directory with the following variables:
  - `SESSION` - your advent of code session id. To get it login at https://adventofcode.com/2026/auth/login and get value from cookie `session`

### JavaScript

Requires Node.js 22 or later.

```sh
cd js
npm ci
npm run tpl 1
npm run solve 1
```

### Rust

From the repository root, copy the starter to a day-specific binary and set
`DAY` in that file to the matching day number.

```sh
cp rust/src/bin/day-tpl.rs rust/src/bin/day01.rs
make fetch-input DAY=1
make run DAY=1
```
