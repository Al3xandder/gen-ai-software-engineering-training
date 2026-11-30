# Memory plugin setup (claude-mem)

- **Plugin:** [claude-mem](https://github.com/thedotmack/claude-mem) for Claude Code (installed in the session environment).
- **Install:** `/plugin marketplace add thedotmack/claude-mem` then `/plugin install claude-mem` (or `npx claude-mem install`).
- **Storage:** local worker database under the user's home (`~/.claude-mem`), **not committed** — it is machine-local and may hold private data.

## Entries stored (project `gen-ai-software-engineering-training`)
| # | Title |
|---|---|
| 10 | HW2 stack and run commands |
| 11 | HW2 ticket model constraints |
| 12 | HW2 API endpoint map |
| 13 | HW2 classification heuristics |
| 14 | HW2 pitfalls and fixes |

Saved with the `save_memory` tool; the same facts are summarised in this repo's README/docs so a teammate can recreate them.

## Reproduce / recall in a new session
1. Install the plugin as above.
2. Start a new session and ask: "search memory for HW2 endpoints" (`search` → `get_observations`).
3. Re-save the table's facts using `save_memory` if the database is empty.

## Evidence still needed from the student
Screenshots of the active plugin, the entry list, and a follow-up session recalling the memory must be captured in the student's own Claude Code UI and placed in `docs/screenshots/` (e.g. `memory_active.png`, `memory_entries.png`, `memory_recall.png`). They were **not** generated here.
