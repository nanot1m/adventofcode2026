# Advent of Code

## Year 2026

### Prerequisites

- Create `.env` file in the root directory with the following variables:
  - `SESSION` - your advent of code session id. To get it login at https://adventofcode.com/2026/auth/login and get value from cookie `session`

### JavaScript

Use Node.js 24 on macOS, Windows, or Linux. Run these commands from the repository root.

```sh
npm --prefix js ci
npm start
npm --prefix js run solve -- 8 --watch
npm --prefix js run solve -- 8 --plain
```

In the dashboard, press N or choose **+ New solution** to pick an unused day.
Enter creates the file from the template. Press Enter again to run it.
Use arrows and Enter to open a day, Esc to return, and Q to quit.
Use the wheel or arrow keys to scroll logs. Press 1 or 2 to copy an
answer. Copy uses macOS pbcopy, Windows PowerShell, or Linux wl-copy (Wayland)
or xclip (X11). Use a UTF-8 terminal with mouse reporting for clickable controls.
The plain runner works without an interactive terminal.

### Rust

From the repository root, copy the starter to a day-specific binary and set
`DAY` in that file to the matching day number.

```sh
npm --prefix js run fetch-input -- 1
cargo run --manifest-path rust/Cargo.toml --bin day01
```
